import { defineFacet, plugin, Translations } from "@earendil-works/pi-roam/v1";
import {
	appView,
	CheckRow,
	ConfirmSheet,
	ErrorLine,
	InputRow,
	PickRow,
	RowHeading,
	RowList,
	SearchField,
	SettingsIcon,
	SwitchRow,
} from "@earendil-works/pi-roam/v1/web";
import { useState } from "react";

const fixturePlugin = plugin("test.controls-fixture");
const fixtureMessages = fixturePlugin.messages({ en: { title: "Controls specimen" } });

const choices = [
	{ value: "", label: "Default" },
	{ value: "quiet", label: "Quiet" },
	{ value: "loud", label: "Loud" },
];

function ControlsFixture() {
	const [on, setOn] = useState(false);
	const [linked, setLinked] = useState(false);
	const [checked, setChecked] = useState(false);
	const [secret, setSecret] = useState(true);
	const [input, setInput] = useState("");
	const [saved, setSaved] = useState("");
	const [filter, setFilter] = useState("");
	const [choice, setChoice] = useState("missing");
	const [dropdown, setDropdown] = useState("");
	const [pending, setPending] = useState(false);
	const [more, setMore] = useState(0);
	const [confirm, setConfirm] = useState(false);
	const [confirmKind, setConfirmKind] = useState("idle");
	const [refuse, setRefuse] = useState(true);
	const [release, setRelease] = useState<(() => void) | undefined>();
	return (
		<main
			data-controls-fixture=""
			style={{ maxWidth: "40rem", width: "100%", marginInline: "auto", overflow: "auto", padding: "12px" }}
		>
			<h1>Controls test fixture</h1>
			<SearchField
				placeholder="Filter options"
				value={filter}
				onChange={setFilter}
				clearLabel="Clear filter"
				data={{ "data-fixture-search": "" }}
			/>
			<RowHeading>General</RowHeading>
			<RowList>
				<SwitchRow
					label="Enable previews"
					description="Show a preview for this workspace"
					checked={on}
					onChange={setOn}
					more={{ label: "Preview actions", onChoose: () => setMore(more + 1), data: { "data-fixture-more": "" } }}
					data={{ "data-fixture-switch": "" }}
				/>
				<SwitchRow
					label="Linked row"
					checked={linked}
					onChange={setLinked}
					href="/?app=pi.home.app"
					Icon={SettingsIcon}
					data={{ "data-fixture-linked": "" }}
				/>
				<CheckRow
					label="Include files"
					description="Attach files to the preview"
					checked={checked}
					onChange={setChecked}
					data={{ "data-fixture-check": "" }}
				/>
				<CheckRow label="Read-only check" checked data={{ "data-fixture-locked": "" }} />
				<InputRow
					label="Token"
					description="Only used for this preview"
					placeholder="Enter a token"
					secret={secret}
					value={input}
					onChange={setInput}
					onSubmit={() => setSaved(input)}
					end={
						<button type="button" data-fixture-show="" onClick={() => setSecret(!secret)}>
							{secret ? "Show" : "Hide"}
						</button>
					}
					data={{ "data-fixture-input": "" }}
				/>
				<PickRow
					label="Preview mode"
					description="Choose the preview volume"
					placeholder="Choose a mode"
					options={choices}
					value={choice}
					onPick={setChoice}
					data={{ "data-fixture-pick": "" }}
				/>
				<PickRow
					label="Short list"
					options={choices}
					value={dropdown}
					onPick={setDropdown}
					presentation="dropdown"
					pending={pending}
					data={{ "data-fixture-dropdown": "" }}
				/>
				<PickRow label="Fixed mode" options={choices} value="quiet" data={{ "data-fixture-fixed": "" }} />
			</RowList>
			<ErrorLine text={saved === "" ? undefined : "The preview couldn't be saved."} />
			<button type="button" data-fixture-pending="" onClick={() => setPending(!pending)}>
				Toggle pending
			</button>
			<button type="button" data-fixture-confirm="" onClick={() => setConfirm(true)}>
				Ask before deleting
			</button>
			<output data-fixture-more-count="">{more}</output>
			<output data-fixture-result="">{confirmKind}</output>
			{confirm ? (
				<ConfirmSheet
					title="Delete preview?"
					text="This removes only the preview."
					act="Delete preview"
					onClose={() => setConfirm(false)}
					data={{ "data-fixture-confirm-sheet": "" }}
					onConfirm={async ({ abortSignal }) => {
						if (refuse) throw new Error("Preview is in use.");
						setConfirmKind("running");
						await new Promise<void>((done) => {
							abortSignal?.addEventListener(
								"abort",
								() => {
									setConfirmKind("aborted");
									done();
								},
								{ once: true },
							);
							setRelease(() => done);
						});
						if (!abortSignal?.aborted) setConfirmKind("done");
						setRelease(undefined);
					}}
				>
					<RowList>
						<CheckRow
							label="Simulate a refusal"
							checked={refuse}
							onChange={setRefuse}
							data={{ "data-fixture-refuse": "" }}
						/>
						<PickRow
							label="Nested dropdown"
							options={choices}
							value={dropdown}
							onPick={setDropdown}
							presentation="dropdown"
							data={{ "data-fixture-nested": "" }}
						/>
					</RowList>
					{release === undefined ? null : (
						<button type="button" data-fixture-release="" onClick={release}>
							Finish action
						</button>
					)}
				</ConfirmSheet>
			) : null}
		</main>
	);
}

export default defineFacet((_host, self) => {
	self.contribute(Translations, fixtureMessages.translations);

	appView(self, {
		id: fixturePlugin.app("specimen"),
		title: fixtureMessages.message("title"),
		icon: SettingsIcon,
		component: ControlsFixture,
	});
});
