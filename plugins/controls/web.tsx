import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";

import {
	CheckRow,
	Components,
	ConfirmSheet,
	componentOf,
	ErrorLine,
	InputRow,
	PickRow,
	SearchField,
	SwitchRow,
} from "@earendil-works/pi-roam/v1/web";
import { controlsMessages, StudioConfirmSheet } from "./confirm-sheet.tsx";
import { StudioErrorLine, StudioInputRow, StudioSearchField } from "./field-controls.tsx";
import { StudioPickRow } from "./pick-row.tsx";
import { StudioCheckRow, StudioSwitchRow } from "./toggle-rows.tsx";

export default defineFacet((_host, self) => {
	self.contribute(Translations, controlsMessages.translations);

	self.contribute(Components, [
		componentOf(SwitchRow, StudioSwitchRow, { replaces: true }),
		componentOf(CheckRow, StudioCheckRow, { replaces: true }),
		componentOf(InputRow, StudioInputRow, { replaces: true }),
		componentOf(PickRow, StudioPickRow, { replaces: true }),
		componentOf(SearchField, StudioSearchField, { replaces: true }),
		componentOf(ConfirmSheet, StudioConfirmSheet, { replaces: true }),
		componentOf(ErrorLine, StudioErrorLine, { replaces: true }),
	]);
});
