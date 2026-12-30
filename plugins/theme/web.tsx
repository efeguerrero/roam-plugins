import { defineFacet } from "@earendil-works/pi-roam/v1";
import { pageHold } from "@earendil-works/pi-roam/v1/web";
import { StudioWindowTint } from "./window-tint.tsx";
import "./theme.generated.css";

// Pi owns the stylesheet link, including removal on a live plugin switch.
export default defineFacet((_host, self) => {
	pageHold(self, StudioWindowTint);
});
