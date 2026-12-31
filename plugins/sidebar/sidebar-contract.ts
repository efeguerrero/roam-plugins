import { attention, int } from "@earendil-works/pi-roam/v1";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { sidebarPlugin } from "./plugin.ts";

/** A person's last manual settle, at the session's activity timestamp; `-1` means no mark. */
export const SidebarSettledAt = sidebarPlugin.mark("settled-at", int({ min: -1 }), -1);

const sessionScope = {
	kinds: [SessionWorkspace],
	depth: "below" as const,
	sort: [{ by: "touchedAt" as const, dir: "desc" as const }],
};

/** Quiet sessions below the rail's root, including both Inbox and Settled candidates, newest first. */
export const SidebarIdleSessions = sidebarPlugin.selection("idle-sessions", {
	...sessionScope,
	where: attention("none"),
});

/** Sessions with host attention get their own live window, independent of idle history. */
export const SidebarAttentionSessions = sidebarPlugin.selection("attention-sessions", {
	...sessionScope,
	where: attention("working", "needs-you", "failed"),
});
