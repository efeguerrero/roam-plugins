import type { SelectionRow, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { SidebarSettledAt } from "./sidebar-contract.ts";

/** Status groups of unarchived sessions; Archive is a separate Pi list. */
export type SidebarSessionStatus = "idle" | "working" | "failed" | "waiting" | "settled";

/** The status facts both a Selection and a targeted Workspace read can supply. */
export type SidebarSessionFacts = Pick<SelectionRow<WorkspaceId>, "touchedAt" | "attention" | "summary" | "marks">;

/** Whether the manual settle still covers the host's newest input or final answer. */
export function hasCurrentSettle(facts: SidebarSessionFacts): boolean {
	const mark = facts.marks[SidebarSettledAt.name];
	return typeof mark === "number" && mark >= facts.touchedAt;
}

/** A request for the viewer or native failed/working attention takes precedence over a settle mark. */
export function classifySidebarSession(facts: SidebarSessionFacts, hasOpenRequest: boolean): SidebarSessionStatus {
	if (hasOpenRequest || facts.attention === "needs-you") return "waiting";
	switch (facts.attention) {
		case "failed":
			return "failed";
		case "working":
			return "working";
		case "none":
			return hasCurrentSettle(facts) ? "settled" : "idle";
	}
}

/** Native menu action a status row can offer; an active mark may still be cleared while attention overrides it. */
export function sidebarSettleAction(
	status: SidebarSessionStatus,
	facts: SidebarSessionFacts,
): "settle" | "unsettle" | undefined {
	if (hasCurrentSettle(facts)) return "unsettle";
	return status === "idle" ? "settle" : undefined;
}

/** Newest host activity first, with session id as the stable tie-break across live feeds. */
export function compareSidebarActivity(
	a: { readonly workspace: WorkspaceId; readonly touchedAt: SidebarSessionFacts["touchedAt"] },
	b: { readonly workspace: WorkspaceId; readonly touchedAt: SidebarSessionFacts["touchedAt"] },
): number {
	return b.touchedAt - a.touchedAt || (a.workspace < b.workspace ? -1 : a.workspace > b.workspace ? 1 : 0);
}
