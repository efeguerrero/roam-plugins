import { defineFacet } from "@earendil-works/pi-roam/v1";
import { Components, componentOf } from "@earendil-works/pi-roam/v1/web";
import { RailFootView, RailView } from "@earendil-works/pi-roam/v1/web/coding";
import { registerSidebarRailActions } from "./sidebar-actions.web.ts";
import { StudioSidebarFooter } from "./sidebar-footer.tsx";
import { StudioSidebarView } from "./sidebar-view.tsx";
import "./sidebar.css";

export default defineFacet((_host, self) => {
	self.contribute(Components, [
		componentOf(RailView, StudioSidebarView, { replaces: true }),
		componentOf(RailFootView, StudioSidebarFooter, { replaces: true }),
	]);
	registerSidebarRailActions(self);
});
