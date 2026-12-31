import { plugin, usePageSlot } from "@earendil-works/pi-roam/v1/web";

const studioSidebarWeb = plugin("studio.sidebar");
const BrowsePlaces = studioSidebarWeb.pageSlot<boolean>("browse-places", { initial: false });
const WorkingOpen = studioSidebarWeb.pageSlot<boolean>("working-open", { initial: true });
const SettledOpen = studioSidebarWeb.pageSlot<boolean>("settled-open", { initial: false });

/** The Layers button toggles Pi's normal places and things without adding a permanent tab. */
export function useSidebarBrowsePlaces() {
	return usePageSlot(BrowsePlaces);
}

/** Keep section folds while navigating between sessions, not across devices. */
export function useSidebarThreadFolds() {
	return { working: usePageSlot(WorkingOpen), settled: usePageSlot(SettledOpen) } as const;
}
