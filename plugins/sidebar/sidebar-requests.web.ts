import { Locate, NOT_ASKED, RequestInbox, Workspace, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { PageConnection, useAction, useHeld, useHeldEach, useMe, useRegistry } from "@earendil-works/pi-roam/v1/web";
import { useEffect, useMemo, useState } from "react";
import type { SidebarRailRow } from "./sidebar-actions.web.ts";

const NO_REQUEST_SESSIONS: ReadonlySet<WorkspaceId> = new Set();

/** Follow the signed-in person's actionable requests through all pages, independently of session age. */
export function useSidebarRequestSessions() {
	const me = useMe();
	const person = me?.kind === "person" ? me.person : undefined;
	const hold = useHeld(RequestInbox, person === undefined ? undefined : {}, ["revision"]);
	const held = hold.kind === "ready" ? hold.held : undefined;
	const revision = held?.data.revision;
	const connection = useRegistry(PageConnection);
	const connected = connection === undefined || connection === "connected";
	const { overlap } = useAction(held);
	const [retry, setRetry] = useState(0);
	const generation = useMemo(
		() => ({ person, held, connected, retry, revision }),
		[person, held, connected, retry, revision],
	);
	const [read, setRead] = useState<{
		generation: typeof generation;
		sessions: ReadonlySet<WorkspaceId>;
		error?: string;
	}>();
	useEffect(() => {
		const inbox = generation.held;
		if (!generation.connected || inbox === undefined) return;
		let active = true;
		queueMicrotask(async () => {
			if (!active) return;
			const result = await overlap(async (context) => {
				const sessions = new Set<WorkspaceId>();
				let after: undefined | Awaited<ReturnType<typeof inbox.plain.actionablePage>>["next"];
				do {
					const page = await inbox.plain.actionablePage({ limit: 100, after }, context);
					for (const row of page.rows) sessions.add(row.conversation?.session ?? row.workspace);
					after = page.next;
				} while (active && after !== undefined);
				return sessions;
			});
			if (!active) return;
			if (result.kind === "done") setRead({ generation, sessions: result.value });
			else {
				setRead((last) => ({
					generation,
					sessions:
						last !== undefined && last.generation.person === generation.person
							? last.sessions
							: NO_REQUEST_SESSIONS,
					error: result.error,
				}));
			}
		});
		return () => {
			active = false;
		};
	}, [generation, overlap]);
	return {
		sessions: person !== undefined && read?.generation.person === person ? read.sessions : NO_REQUEST_SESSIONS,
		// A known snapshot can still be drawn while refreshing, but must not authorize a new settle.
		current: read?.generation === generation && read.error === undefined,
		error: hold.kind === "failed" ? hold.error : read?.generation === generation ? read.error : undefined,
		unavailable: hold.kind === "unavailable",
		retry: () => setRetry((count) => count + 1),
	};
}

/** Resolve pending request sessions outside the loaded windows without paging through unrelated session history. */
export function useSidebarRequestRows(root: WorkspaceId, sessions: readonly WorkspaceId[]) {
	const locations = useHeldEach(
		Locate,
		sessions.map((workspace) => ({ ...NOT_ASKED, under: root, workspace })),
		["located"],
	);
	const locatedSessions = useMemo(
		() =>
			locations.flatMap((location) => {
				if (location.kind !== "ready") return [];
				const answer = location.held.data.located;
				if (answer.kind !== "ready" || answer.placement !== "workspace") return [];
				const row = answer.row;
				return row.kind === SessionWorkspace.name && row.present
					? [{ workspace: row.workspace, name: row.name, path: answer.path.map((part) => part.workspace) }]
					: [];
			}),
		[locations],
	);
	const activities = useHeldEach(
		Workspace,
		locatedSessions.map(({ workspace }) => ({ workspace })),
		["activity"],
	);
	const rows = useMemo<readonly SidebarRailRow[]>(
		() =>
			locatedSessions.flatMap(({ workspace, name, path }, index) => {
				const activity = activities[index];
				if (activity?.kind !== "ready") return [];
				return [
					{
						kind: "workspace",
						workspace,
						workspaceKind: SessionWorkspace.name,
						name,
						path,
						// The point lookup has no private marks. This row is waiting, so does not offer Settle.
						presence: { kind: "present", ...activity.held.data.activity, marks: {} },
						access: undefined,
					},
				];
			}),
		[activities, locatedSessions],
	);
	return {
		rows,
		error:
			locations.find((row) => row.kind === "failed")?.error ??
			activities.find((row) => row.kind === "failed")?.error,
	};
}
