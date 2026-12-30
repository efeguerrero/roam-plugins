import { defineFacet } from "@earendil-works/pi-roam/v1";
import { Components, componentOf, plugin } from "@earendil-works/pi-roam/v1/web";
import type { ComposerFooterViewProps } from "@earendil-works/pi-roam/v1/web/transcript";
import { PrimitiveScope, Separator } from "../../shared/primitives.web.ts";
import "./composer.css";
import "./composer-layout.css";

// Pi 1.12's loader rejects the published runtime import when Pi itself is installed under
// this plugin source's node_modules (the local test setup). The registry resolves tokens by name.
const sessionComposerFooter = plugin("pi.transcript").component<ComposerFooterViewProps>("composer-footer-view");

/** Lay out Pi's wired composer footer pieces without taking ownership of their behavior or data. */
function StudioComposerFooter({ pickers, location, figures }: ComposerFooterViewProps) {
	return (
		<div data-studio-composer-utility="">
			<div className="studio-composer-pickers">{pickers}</div>
			<div className="studio-composer-status">
				{location}
				{figures == null ? null : (
					<>
						<PrimitiveScope withPortal={false}>
							<Separator aria-hidden className="studio-composer-divider" orientation="vertical" />
						</PrimitiveScope>
						{figures}
					</>
				)}
			</div>
		</div>
	);
}

export default defineFacet((_host, self) => {
	self.contribute(Components, [componentOf(sessionComposerFooter, StudioComposerFooter, { replaces: true })]);
});
