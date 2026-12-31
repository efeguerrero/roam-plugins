import type { KindName } from "@earendil-works/pi-roam/v1";
import { CodingApp, messages as codingMessages, Project } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	AddThing,
	MakeElsewhere,
	Menu,
	Recommended,
	useKindIcon,
	useMessages,
	useNames,
	useNarrowViewport,
	useRegistry,
} from "@earendil-works/pi-roam/v1/web";
import type { RailModel } from "@earendil-works/pi-roam/v1/web/coding";
import { Ellipsis, Plus } from "lucide-react";
import { useState } from "react";
import { Button, PrimitiveScope } from "../../shared/primitives.web.ts";

/** The rail's New row, opening Pi's registered start screen or add sheet at the permitted root. */
export function StudioSidebarNew({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(codingMessages);
	const names = useNames();
	const kindIcon = useKindIcon();
	const narrow = useNarrowViewport();
	const suggested = useRegistry(Recommended);
	const elsewhere = useRegistry(MakeElsewhere);
	const facts = model.source.useFacts(model.root);
	const [sheet, setSheet] = useState<{ readonly kind?: KindName }>();
	const root = facts.kind === "ready" ? facts.value : undefined;
	if (!model.offersAny(root)) return null;
	const kinds = new Set<KindName>();
	if (root !== undefined) {
		for (const group of suggested?.get(root.kind) ?? []) {
			if (group.app !== undefined && group.app !== CodingApp) continue;
			for (const kind of group.kinds) if (root.makes.includes(kind.name)) kinds.add(kind.name);
		}
	}
	const startSession = root?.makes.includes(SessionWorkspace.name) === true && elsewhere?.get(SessionWorkspace.name);
	const openSession = () => (startSession ? startSession.open(model.root) : setSheet({}));
	const choose = (kind?: KindName) => {
		if (kind === SessionWorkspace.name && startSession) startSession.open(model.root);
		else setSheet(kind === undefined ? {} : { kind });
	};
	const labelFor = (kind: KindName) =>
		kind === SessionWorkspace.name
			? t("newSession")
			: kind === Project.name
				? t("newProject")
				: t("newKind", names.kind(kind));
	const closeSheet = () => setSheet(undefined);
	return (
		<div className="studio-sidebar-new">
			<PrimitiveScope withPortal={false}>
				<Button className="studio-sidebar-new-action" data-coding-new="" onPress={openSession} variant="ghost">
					<Plus aria-hidden="true" />
					<span data-coding-new-label="">{t("new")}</span>
				</Button>
				{narrow ? (
					<Button
						aria-label={t("newMore")}
						data-coding-new-more=""
						onPress={() => choose()}
						size="icon"
						variant="ghost"
					>
						<Ellipsis aria-hidden="true" />
					</Button>
				) : (
					<Menu.Root>
						<Menu.Trigger
							render={<Button aria-label={t("newMore")} data-coding-new-more="" size="icon" variant="ghost" />}
						>
							<Ellipsis aria-hidden="true" />
						</Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner align="end" sideOffset={4}>
								<Menu.Popup data-coding-new-menu="">
									{[...kinds].map((kind) => {
										const Icon = kindIcon(kind);
										return (
											<Menu.Item
												closeOnClick
												data-coding-new-entry={kind}
												icon={<Icon />}
												key={kind}
												onClick={() => choose(kind)}
											>
												{labelFor(kind)}
											</Menu.Item>
										);
									})}
									<Menu.Item closeOnClick data-coding-new-entry="any" icon={<Plus />} onClick={() => choose()}>
										{t("newAny")}
									</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				)}
			</PrimitiveScope>
			{sheet === undefined ? null : (
				<AddThing
					onAdded={closeSheet}
					onClose={closeSheet}
					opens
					start={sheet.kind === undefined ? undefined : { kind: sheet.kind }}
					workspace={model.root}
				/>
			)}
		</div>
	);
}
