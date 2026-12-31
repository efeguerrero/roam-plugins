import { Drawer, Modal } from "@earendil-works/elanor-react";
import { defineFacet, type SessionId, sessionOf, Translations } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	type Command,
	command,
	type Held,
	pageHold,
	useAction,
	useCommand,
	useHeld,
	useMessages,
	useNarrowViewport,
	usePageView,
} from "@earendil-works/pi-roam/v1/web";
import { CodingRailActions, type RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { CommandScopeProvider, useDialog, useOverlayCommandScope } from "@earendil-works/pi-roam/v1/web/kit";
import { Clock, X } from "lucide-react";
import { Fragment, type ReactNode, useId, useLayoutEffect, useState } from "react";
import { Button, Input, PrimitiveScope, Textarea } from "../../shared/primitives.web.ts";
import { schedulePlugin } from "./plugin.ts";
import { SCHEDULE_TEXT_MAX, SessionSchedule } from "./schedule-contract.ts";
import "./schedule.css";

const messages = schedulePlugin.messages({
	en: {
		open: "Schedule message…",
		create: "Schedule message",
		edit: "Edit scheduled message",
		close: "Close",
		loading: "Loading schedule…",
		denied: "You need permission to send messages in this session.",
		conflict: "The schedule changed. Reopen it to see the latest message.",
		invalid: "Enter a message and choose a time in the future.",
		failed: "Delivery couldn’t be confirmed. Check the chat before rescheduling.",
		sending: "Sending this message…",
		message: "Message",
		defaultText: "Continue where you left off.",
		sendAt: "Send at",
		localTime: "Local time",
		oneHour: "In 1 hour",
		threeHours: "In 3 hours",
		fiveHours: "In 5 hours",
		schedule: "Schedule",
		save: "Save changes",
		cancel: "Cancel schedule",
	},
});

type ScheduleTarget = { readonly session: SessionId; readonly name: string };

function ScheduleIcon() {
	return <Clock aria-hidden="true" className="studio-schedule-icon" />;
}

const scheduleCommand: Command = {
	id: schedulePlugin.id("schedule-message"),
	title: messages.message("open"),
	icon: ScheduleIcon,
};

function railTarget(row: RailRow): ScheduleTarget | undefined {
	return row.kind === "workspace" && row.workspaceKind === SessionWorkspace.name && row.presence.kind === "present"
		? { session: sessionOf(row.workspace), name: row.name }
		: undefined;
}

export default defineFacet((_host, self) => {
	let openFromRail: ((target: ScheduleTarget) => void) | undefined;
	self.contribute(Translations, messages.translations);
	command(self, scheduleCommand);
	pageHold(self, function SchedulePage() {
		const [target, setTarget] = useState<ScheduleTarget>();
		useLayoutEffect(() => {
			openFromRail = setTarget;
			return () => {
				openFromRail = undefined;
			};
		}, []);
		const page = usePageView();
		const row = page.kind === "app" && page.focus?.kind === "workspace" ? page.path.at(-1) : undefined;
		useCommand(
			scheduleCommand,
			!target && row?.present && row.kind === SessionWorkspace.name
				? () => setTarget({ session: sessionOf(row.workspace), name: row.name })
				: undefined,
		);
		return target ? (
			<ScheduleDialog key={target.session} target={target} onClose={() => setTarget(undefined)} />
		) : null;
	});
	self.contribute(CodingRailActions, [
		{
			...scheduleCommand,
			order: 75,
			appliesTo: (row) => railTarget(row) !== undefined,
			run: async (row) => {
				const target = railTarget(row);
				// Pi closes a phone row’s sheet after run resolves. Open above the rail, not inside that sheet.
				if (target) requestAnimationFrame(() => openFromRail?.(target));
			},
		},
	]);
});

function ScheduleDialog({ target, onClose }: { target: ScheduleTarget; onClose: () => void }) {
	const { sheet, open } = useDialog(onClose);
	return open ? <ScheduleSheet target={target} close={sheet.close} /> : null;
}

const readSchedule = ["current"] as const;

function ScheduleSheet({ target, close }: { target: ScheduleTarget; close: () => void }) {
	const { t } = useMessages(messages);
	const hold = useHeld(SessionSchedule, { session: target.session }, readSchedule);
	if (hold.kind === "ready") return <ScheduleForm held={hold.held} target={target} close={close} />;
	return (
		<ScheduleFrame target={target} close={close} editing={false}>
			{hold.kind === "loading" ? (
				<output>{t("loading")}</output>
			) : (
				<p role="alert">{hold.kind === "failed" ? hold.error : t("denied")}</p>
			)}
		</ScheduleFrame>
	);
}

// Keep the form state above the portal when a phone rotation switches the drawer to a modal.
function ScheduleFrame({
	target,
	close,
	editing,
	children,
}: {
	target: ScheduleTarget;
	close: () => void;
	editing: boolean;
	children: ReactNode;
}) {
	const { t } = useMessages(messages);
	const scope = useOverlayCommandScope();
	const narrow = useNarrowViewport();
	const Frame = narrow ? Drawer : Modal;
	const Keyboard = narrow && !/Android/.test(navigator.userAgent) ? Drawer.VirtualKeyboardProvider : Fragment;
	return (
		<Frame.Root
			open
			onOpenChange={(open) => {
				if (!open) close();
			}}
		>
			<Keyboard>
				<Frame.Portal>
					<Frame.Backdrop />
					<PrimitiveScope withPortal={false}>
						<Frame.Viewport
							className={
								narrow
									? "bottom-(--drawer-keyboard-inset) top-[max(var(--safe-area-inset-top,0px),calc(var(--titlebar-area-y,0px)+var(--titlebar-area-height,0px)))]"
									: undefined
							}
						>
							<Frame.Popup
								ref={scope.ref}
								data-studio-schedule=""
								className={`grid min-w-0 gap-5 border-border bg-popover p-4 font-sans text-base text-foreground shadow-none sm:p-5 sm:text-sm ${narrow ? "rounded-t-xl pb-[max(1rem,env(safe-area-inset-bottom))]" : "max-w-md rounded-xl"}`}
							>
								<CommandScopeProvider scope={scope}>
									<div className="flex min-w-0 items-start justify-between gap-3">
										<div className="grid min-w-0 gap-1">
											<Frame.Title className="text-balance font-sans text-lg font-semibold text-foreground sm:text-base">
												{editing ? t("edit") : t("create")}
											</Frame.Title>
											<p className="truncate text-muted-foreground" title={target.name}>
												{target.name}
											</p>
										</div>
										<Button type="button" variant="ghost" size="icon" aria-label={t("close")} onPress={close}>
											<X aria-hidden="true" />
										</Button>
									</div>
									{children}
								</CommandScopeProvider>
							</Frame.Popup>
						</Frame.Viewport>
					</PrimitiveScope>
				</Frame.Portal>
			</Keyboard>
		</Frame.Root>
	);
}

function localMinute(at: number) {
	const date = new Date(at);
	return new Date(at - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

function presetTime(hours: number) {
	const at = Math.ceil(Date.now() / 60_000) * 60_000 + hours * 3_600_000;
	return { value: localMinute(at), at, hours };
}

const presets = [
	[1, "oneHour"],
	[3, "threeHours"],
	[5, "fiveHours"],
] as const;

function ScheduleForm({
	held,
	close,
	target,
}: {
	target: ScheduleTarget;
	held: Held<typeof SessionSchedule, typeof readSchedule>;
	close: () => void;
}) {
	const { t } = useMessages(messages);
	const action = useAction(held);
	const messageId = useId();
	const timeId = useId();
	const current = held.data.current;
	// Keep the original id and draft together: another tab must not silently replace the message we are editing.
	const [initial] = useState(current);
	const [text, setText] = useState(initial?.text ?? t("defaultText"));
	const [time, setTime] = useState(() =>
		initial ? { value: localMinute(initial.at), at: initial.at, hours: 0 } : presetTime(1),
	);
	const [error, setError] = useState<string>();
	const changed = initial?.id !== current?.id;
	const disabled = action.pending || changed || current?.status === "sending";
	async function submit(cancel: boolean) {
		if (disabled) return;
		const { at, value } = time;
		// A time in a daylight-saving gap normalizes to a different local minute. Do not silently move it.
		if (!cancel && (!text.trim() || !Number.isFinite(at) || at <= Date.now() || localMinute(at) !== value)) {
			setError(t("invalid"));
			return;
		}
		setError(undefined);
		const result = await action.run((ctx) =>
			cancel && initial
				? held.plain.cancel({ expected: initial.id }, ctx)
				: held.plain.save({ expected: initial?.id ?? null, text, at }, ctx),
		);
		if (result.kind !== "done") return;
		if (result.value === "ok") close();
		else setError(t(result.value));
	}
	const problem = action.error ?? error ?? (!action.pending && changed ? t("conflict") : undefined);
	const zone = new Intl.DateTimeFormat(undefined, { timeZoneName: "shortOffset" })
		.formatToParts(Number.isFinite(time.at) ? time.at : Date.now())
		.find((part) => part.type === "timeZoneName")?.value;
	return (
		<ScheduleFrame target={target} close={close} editing={initial !== null}>
			<form
				className="grid min-w-0 gap-4"
				noValidate
				onSubmit={(event) => {
					event.preventDefault();
					void submit(false);
				}}
			>
				<div className="grid min-w-0 gap-2">
					<label className="font-medium" htmlFor={messageId}>
						{t("message")}
					</label>
					<Textarea
						className="max-h-40 min-h-22 text-base md:text-sm"
						id={messageId}
						name="message"
						value={text}
						disabled={disabled}
						maxLength={SCHEDULE_TEXT_MAX}
						onChange={(event) => {
							setText(event.currentTarget.value);
							setError(undefined);
						}}
					/>
				</div>
				<div className="grid min-w-0 gap-2">
					<div className="flex min-w-0 items-baseline justify-between gap-3">
						<label className="shrink-0 font-medium" htmlFor={timeId}>
							{t("sendAt")}
						</label>
						<div className="truncate text-sm text-muted-foreground">
							{t("localTime")} · {zone}
						</div>
					</div>
					<Input
						className="h-9 text-base tabular-nums md:text-sm"
						id={timeId}
						type="datetime-local"
						name="at"
						disabled={disabled}
						value={time.value}
						onChange={(event) => {
							const value = event.currentTarget.value;
							setTime({ value, at: new Date(value).getTime(), hours: 0 });
							setError(undefined);
						}}
					/>
					<div className="grid grid-cols-3 gap-2">
						{presets.map(([hours, label]) => (
							<Button
								key={hours}
								type="button"
								variant="outline"
								className="h-7 px-1 text-sm tabular-nums aria-pressed:border-primary/50 aria-pressed:text-primary dark:aria-pressed:bg-primary/10"
								isDisabled={disabled}
								aria-pressed={time.hours === hours}
								onPress={() => {
									setTime(presetTime(hours));
									setError(undefined);
								}}
							>
								{t(label)}
							</Button>
						))}
					</div>
				</div>
				{problem ? (
					<p role="alert" className="text-pretty text-destructive">
						{problem}
					</p>
				) : current && current.status !== "pending" ? (
					<output className="text-pretty text-muted-foreground">{t(current.status)}</output>
				) : null}
				<div className="flex flex-wrap items-center justify-end gap-3 pt-1">
					{initial && (
						<div className="grow">
							<Button
								type="button"
								variant="ghost"
								className="text-sm text-destructive"
								isDisabled={disabled}
								onPress={() => void submit(true)}
							>
								{t("cancel")}
							</Button>
						</div>
					)}
					<Button type="submit" className="h-9 px-3 text-sm" isDisabled={disabled}>
						{initial ? t("save") : t("schedule")}
					</Button>
				</div>
			</form>
		</ScheduleFrame>
	);
}
