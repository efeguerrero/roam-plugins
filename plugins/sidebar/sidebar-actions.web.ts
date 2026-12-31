import { type Context, type FacetSelf, Translations, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { CodingRailActions, type RailAction, type RailRow } from "@earendil-works/pi-roam/v1/web/coding";
import { CircleCheck, RotateCcw } from "lucide-react";
import { createElement } from "react";
import { sidebarPlugin } from "./plugin.ts";

const sidebarMenu = Symbol("studio.sidebar.settle-action");
const messages = sidebarPlugin.messages({ en: { settle: "Settle", unsettle: "Unsettle" } });

type SidebarMenuAction = {
	readonly kind: "settle" | "unsettle";
	run(workspace: WorkspaceId, context: Context): Promise<void>;
};

/** The workspace row passed through Pi's native RailRowView and its menu. */
export type SidebarRailRow = Extract<RailRow, { kind: "workspace" }> & {
	readonly [sidebarMenu]?: SidebarMenuAction;
};

/** Attach only this viewer's menu action to the new row; the registry owns no shared row or actor state. */
export function withSidebarMenuAction(row: SidebarRailRow, action: SidebarMenuAction | undefined): SidebarRailRow {
	return action === undefined ? row : { ...row, [sidebarMenu]: action };
}

function rowAction(row: RailRow, kind: SidebarMenuAction["kind"]): SidebarMenuAction | undefined {
	if (row.kind !== "workspace" || !(sidebarMenu in row)) return undefined;
	const action = (row as SidebarRailRow)[sidebarMenu];
	return action?.kind === kind ? action : undefined;
}

/** Add the Studio actions to Pi's native row menu, never to its hover or archive controls. */
export function registerSidebarRailActions(self: FacetSelf): void {
	const makeAction = (kind: SidebarMenuAction["kind"], id: string): RailAction => ({
		id,
		title: messages.message(kind),
		order: 76,
		icon: () =>
			createElement(kind === "settle" ? CircleCheck : RotateCcw, {
				"aria-hidden": true,
				className: "studio-sidebar-menu-icon",
			}),
		appliesTo: (row) => rowAction(row, kind) !== undefined,
		run: async (row, context) => {
			if (row.kind === "workspace") await rowAction(row, kind)?.run(row.workspace, context);
		},
	});
	self.contribute(Translations, messages.translations);
	self.contribute(CodingRailActions, [
		makeAction("settle", sidebarPlugin.id("settle-session")),
		makeAction("unsettle", sidebarPlugin.id("unsettle-session")),
	]);
}
