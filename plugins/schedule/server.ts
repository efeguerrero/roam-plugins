import {
	allow,
	and,
	type Context,
	callerKeyOf,
	constant,
	defineFacet,
	deny,
	eq,
	gt,
	inArray,
	int,
	json,
	method,
	obj,
	PersonId,
	queries,
	query,
	SessionId,
	type Static,
	sleep,
	str,
	until,
	uuidv7,
	withAbortSignal,
	withCancel,
} from "@earendil-works/pi-roam/v1";
import { PersonsRemoved, ServerRuntime, SessionAccess } from "@earendil-works/pi-roam/v1/server";
import { SessionRemoved } from "@earendil-works/pi-roam/v1/server/sessions";
import { SessionControl } from "@earendil-works/pi-roam/v1/sessions";
import { schedulePlugin } from "./plugin.ts";
import { ScheduledMessage, ScheduleInput, ScheduleResult, SessionSchedule } from "./schedule-contract.ts";

const keyFields = { session: SessionId, person: PersonId };
const ScheduleKey = obj(keyFields);
type ScheduleKey = Static<typeof ScheduleKey>;

// A zero due time keeps failed messages editable but out of the delivery index's active range.
const Outbox = schedulePlugin.table("outbox", {
	version: 1,
	columns: { ...keyFields, name: str(), due: int(), message: json(ScheduledMessage, { version: 1 }) },
	key: ["session", "person"],
	indexes: { by_due: ["due", "session", "person"], by_person: ["person", "session"] },
});
const ScheduleStore = schedulePlugin.local("store", {
	version: 1,
	params: {},
	members: {
		messages: queries(ScheduledMessage, { one: ScheduleKey }),
		save: method(obj({ ...keyFields, name: str(), input: ScheduleInput }), ScheduleResult),
		cancel: method(obj({ ...keyFields, expected: str() }), ScheduleResult),
	},
});

// Catch up after a night asleep, but don't kick off an old task days later.
const CATCH_UP_MS = 12 * 60 * 60_000;

export default defineFacet((host) => {
	host.serve(
		SessionSchedule,
		({ session }, _principal, { person, name }, self) => {
			const store = self.get(ScheduleStore, {});
			const key = { session, person };
			const current = self.liveQuery(store.messages.one, key, { first: 1 });
			return {
				current: self.derive([current], ([{ rows }]) => rows[0] ?? null),
				save: (input, ctx) => store.save({ ...key, name, input }, ctx),
				cancel: ({ expected }, ctx) => store.cancel({ ...key, expected }, ctx),
			};
		},
		{
			admit: ({ session }, principal, self) => {
				if (principal.kind !== "person")
					return constant(deny("studio.schedule: only people can schedule messages"));
				const { person, name } = principal;
				const access = self.get(SessionAccess, { session, callerKey: callerKeyOf({ kind: "person", person }) });
				return self.derive([access.answer], ([given]) =>
					given?.ticks.includes("send")
						? allow({ person, name })
						: deny("studio.schedule: session Send permission required"),
				);
			},
		},
	);

	// An empty-params local lives for the server's lifetime, not the lifetime of a browser or session worker.
	host.serve(ScheduleStore, (_params, self) => {
		const table = self.table(Outbox);
		const runtime = self.registry(ServerRuntime);
		const first = self.query(
			table,
			query(Outbox)
				.where((r) => gt(r.due, 0))
				.orderBy((r) => r.due)
				.orderBy((r) => r.session)
				.orderBy((r) => r.person),
			1,
		);
		self.contribute(SessionRemoved, async (session, ctx) => {
			await self.tx(async (tx) => {
				tx.deleteWhere(table, (r) => eq(r.session, session));
			}, ctx);
		});
		self.contribute(PersonsRemoved, async (persons, ctx) => {
			await self.tx(async (tx) => {
				tx.deleteWhere(table, (r) => inArray(r.person, [...persons]));
			}, ctx);
		});

		async function deliver(key: ScheduleKey, id: string, ctx: Context) {
			// Serialize claiming with edits and cancellation. On restart resume a claim with the same request id.
			const claimed = await self.tx(async (tx) => {
				const row = await tx.get(table, key);
				if (!row || row.message.id !== id || !row.due || row.due > Date.now()) return;
				if (row.message.status === "pending")
					tx.put(table, { ...row, message: { ...row.message, status: "sending" } });
				return row;
			}, ctx);
			if (!claimed) return;
			const { session, person } = key;
			let sent = false;
			try {
				sent = await runtime.value.host.root(
					async (root) => {
						const access = await root.get(SessionAccess, {
							session,
							callerKey: callerKeyOf({ kind: "person", person }),
						});
						const maySend = () =>
							access.state.value.kind === "live" &&
							access.answer.value?.ticks.includes("send") &&
							Date.now() - claimed.due <= CATCH_UP_MS;
						if (!maySend()) return false;
						const control = await root.get(SessionControl, { session });
						if (!maySend()) return false;
						await control.send(
							{
								text: claimed.message.text,
								author: { kind: "person", person, name: claimed.name },
								requestId: `studio.schedule:${id}`,
								whenBusy: "followUp",
							},
							root,
						);
						return true;
					},
					withAbortSignal(AbortSignal.timeout(60_000), ctx),
				);
			} catch {
				// Shutdown/reload leaves the claim durable. Other failures require explicit rescheduling.
				ctx.abortSignal?.throwIfAborted();
			}
			await self.tx(async (tx) => {
				const row = await tx.get(table, key);
				if (row?.message.id !== id) return;
				if (sent) tx.delete(table, key);
				else tx.put(table, { ...row, due: 0, message: { ...row.message, status: "failed" } });
			}, ctx);
		}

		self.onLive(async (ctx) => {
			for (;;) {
				const [next] = await until(first, (rows) => rows.length > 0, ctx);
				if (!next) continue;
				const delay = next.due - Date.now();
				if (delay > 0) {
					// Wake early on edit, cancellation, or a new earliest message. Recheck wall time after sleep.
					const { context, cancel } = withCancel(ctx);
					try {
						await Promise.race([
							sleep(Math.min(delay, 60_000), context),
							until(first, (rows) => rows[0]?.message.id !== next.message.id, context),
						]);
					} finally {
						cancel();
					}
				} else await deliver({ person: next.person, session: next.session }, next.message.id, ctx);
			}
		});
		return {
			messages: self.queries(
				table,
				{ map: (row) => row.message },
				{
					one: ({ person, session }: ScheduleKey) =>
						query(Outbox).where((r) => and(eq(r.session, session), eq(r.person, person))),
				},
			),
			save: ({ person, session, name, input }, ctx) =>
				self.tx(async (tx) => {
					const key = { person, session };
					const row = await tx.get(table, key);
					if (row?.message.status === "sending" || (row?.message.id ?? null) !== input.expected)
						return "conflict" as const;
					const { text, at } = input;
					if (!text.trim() || at <= Date.now()) return "invalid" as const;
					tx.put(table, { ...key, name, due: at, message: { id: uuidv7(), text, at, status: "pending" } });
					return "ok" as const;
				}, ctx),
			cancel: ({ person, session, expected }, ctx) =>
				self.tx(async (tx) => {
					const key = { person, session };
					const row = await tx.get(table, key);
					if (!row || row.message.id !== expected || row.message.status === "sending") return "conflict" as const;
					tx.delete(table, key);
					return "ok" as const;
				}, ctx),
		};
	});
});
