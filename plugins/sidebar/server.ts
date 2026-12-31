import { defineFacet } from "@earendil-works/pi-roam/v1";
import { serveMarks, serveSelections } from "@earendil-works/pi-roam/v1/server";
import { SidebarAttentionSessions, SidebarIdleSessions, SidebarSettledAt } from "./sidebar-contract.ts";

/** Pi owns mark admission and persistence and attaches only the viewer's marks to live session rows. */
export default defineFacet((host) => {
	serveMarks(host, [SidebarSettledAt]);
	serveSelections(host, [SidebarIdleSessions, SidebarAttentionSessions]);
});
