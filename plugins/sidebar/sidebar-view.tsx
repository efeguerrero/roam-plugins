import { SideNavigation } from "@earendil-works/elanor-react";
import { messages as codingMessages } from "@earendil-works/pi-roam/v1/coding";
import { ErrorLine, homePath, PiMark, useLinkHref, useMessages, useMessageText } from "@earendil-works/pi-roam/v1/web";
import { type CodingRailSection, type RailModel, RailRowView } from "@earendil-works/pi-roam/v1/web/coding";
import { ChevronDown, ChevronRight, CircleCheck, CircleDot, Inbox } from "lucide-react";
import { type ComponentType, type ReactNode, useId, useMemo } from "react";
import { Button, LinkButton, PrimitiveScope } from "../../shared/primitives.web.ts";
import { useSidebarBrowsePlaces, useSidebarThreadFolds } from "./sidebar-browse.web.ts";
import { useSidebarSessions } from "./sidebar-data.web.ts";
import { StudioSidebarNew } from "./sidebar-new.tsx";

const ARCHIVE_SECTION = "pi.coding.archive-section";
const PLACES_SECTION = "pi.coding.places";
const PINNED_SECTION = "pi.coding.pinned-section";

type SidebarSessions = ReturnType<typeof useSidebarSessions>;
type SidebarThread = SidebarSessions["inbox"][number];

/** Replace the Coding rail's presentation, keeping Pi's row renderer, menu actions and contributed sections. */
export function StudioSidebarView({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(codingMessages);
	const linkHref = useLinkHref();
	const [browsePlaces] = useSidebarBrowsePlaces();
	const headers = model.sections.filter(({ slot }) => slot === "header");
	const archive = model.sections.find(({ part }) => part === ARCHIVE_SECTION);
	const browse = model.sections.filter(({ part }) => part === PLACES_SECTION || part === PINNED_SECTION);
	const contributed = model.sections.filter(
		({ part, slot }) =>
			slot === "body" && part !== ARCHIVE_SECTION && part !== PLACES_SECTION && part !== PINNED_SECTION,
	);
	return (
		<nav aria-label={t("rail")} data-coding-rail={model.root} data-studio-sidebar="">
			<div className="studio-sidebar-home">
				<PrimitiveScope withPortal={false}>
					<LinkButton aria-label={t("home")} data-coding-pi-mark="" href={linkHref(homePath([]))} variant="ghost">
						<PiMark size={26} />
					</LinkButton>
				</PrimitiveScope>
			</div>
			<div className="studio-sidebar-start" data-coding-rail-actions="">
				<StudioSidebarNew model={model} />
				{headers.map((section) => (
					<SidebarNativeSection key={section.part} model={model} section={section} />
				))}
			</div>
			{browsePlaces ? (
				<div className="studio-sidebar-body" data-coding-browse="" data-studio-sidebar-places="">
					<div className="studio-sidebar-places-header">
						<h2>Projects and things</h2>
						<SidebarThingsFilter model={model} />
					</div>
					{browse.map((section) => (
						<SidebarNativeSection key={section.part} model={model} section={section} />
					))}
					{contributed.map((section) => (
						<SidebarNativeSection key={section.part} model={model} section={section} />
					))}
					{archive === undefined ? null : <SidebarNativeSection model={model} section={archive} />}
				</div>
			) : (
				<SidebarStatusGroups archive={archive} contributed={contributed} model={model} />
			)}
		</nav>
	);
}

/** Keep the original Pi Things filter available inside the optional Places browser. */
function SidebarThingsFilter({ model }: { readonly model: RailModel }) {
	const { t } = useMessages(codingMessages);
	const next = {
		none: ["content", t("showContent")],
		content: ["all", t("showAllThings")],
		all: ["none", t("hideThings")],
	} as const;
	const [value, label] = next[model.thingsShown];
	return (
		<PrimitiveScope withPortal={false}>
			<Button data-studio-sidebar-things-filter="" onPress={() => model.showThings(value)} variant="ghost">
				{label}
			</Button>
		</PrimitiveScope>
	);
}

function SidebarNativeSection({ section, model }: { readonly section: CodingRailSection; readonly model: RailModel }) {
	const text = useMessageText();
	const Section = section.component;
	if (section.slot === "header") return <Section model={model} root={model.root} />;
	return (
		<div data-coding-section={section.part}>
			{section.title === undefined ? null : (
				<h2 className="studio-sidebar-contributed-title">{text(section.title)}</h2>
			)}
			<Section model={model} root={model.root} />
		</div>
	);
}

function SidebarStatusGroups({
	archive,
	contributed,
	model,
}: {
	readonly archive: CodingRailSection | undefined;
	readonly contributed: readonly CodingRailSection[];
	readonly model: RailModel;
}) {
	const status = useSidebarSessions({ rootId: model.root });
	const {
		working: [workingOpen, setWorkingOpen],
		settled: [settledOpen, setSettledOpen],
	} = useSidebarThreadFolds();
	const inboxLabel = useId();
	// Status rows have no nested Things. Pi's own Places and Archive still use the unchanged model.
	const threadModel = useMemo(
		(): RailModel => ({
			...model,
			look: (row) => ({ ...model.look(row), lead: "none", line: undefined }),
		}),
		[model],
	);
	const count = (rows: readonly SidebarThread[]) =>
		status.kind === "ready" && (rows.length > 0 || !status.hasMore)
			? `${rows.length}${status.hasMore ? "+" : ""}`
			: undefined;
	return (
		<div className="studio-sidebar-body" data-coding-browse="" data-coding-places={model.root}>
			<section aria-labelledby={inboxLabel} data-studio-sidebar-group="inbox">
				<h2 className="studio-sidebar-heading" id={inboxLabel}>
					<Inbox aria-hidden="true" />
					<span>Inbox</span>
					{count(status.inbox) === undefined ? null : (
						<span className="studio-sidebar-count">{count(status.inbox)}</span>
					)}
				</h2>
				{status.kind === "loading" ? <output className="studio-sidebar-note">Loading threads…</output> : null}
				{status.kind === "unavailable" ? (
					<p className="studio-sidebar-note">{status.why ?? "Threads unavailable."}</p>
				) : null}
				{status.error === undefined ? null : <ErrorLine text={status.error} />}
				{status.retryRequests === undefined ? null : (
					<PrimitiveScope withPortal={false}>
						<Button className="studio-sidebar-more" onPress={status.retryRequests} variant="ghost">
							Retry loading requests
						</Button>
					</PrimitiveScope>
				)}
				<SidebarThreadRows
					empty={status.kind === "ready" && !status.hasMore ? "Inbox is clear." : undefined}
					model={threadModel}
					rows={status.inbox}
				/>
				{status.hasMore ? (
					<PrimitiveScope withPortal={false}>
						<Button
							className="studio-sidebar-more"
							isDisabled={status.loadingMore}
							onPress={() => status.loadMore()}
							variant="ghost"
						>
							{status.loadingMore ? "Loading…" : "Load more threads"}
						</Button>
					</PrimitiveScope>
				) : null}
			</section>
			{contributed.map((section) => (
				<SidebarNativeSection key={section.part} model={model} section={section} />
			))}
			<div className="studio-sidebar-lower">
				<SidebarThreadFold
					count={count(status.working)}
					group="working"
					Icon={CircleDot}
					name="Working"
					onOpenChange={setWorkingOpen}
					open={workingOpen}
				>
					<SidebarThreadRows empty={undefined} model={threadModel} rows={status.working} />
				</SidebarThreadFold>
				<SidebarThreadFold
					count={count(status.settled)}
					group="settled"
					Icon={CircleCheck}
					name="Settled"
					onOpenChange={setSettledOpen}
					open={settledOpen}
				>
					<SidebarThreadRows
						empty={status.kind === "ready" && !status.hasMore ? "No settled threads." : undefined}
						model={threadModel}
						rows={status.settled}
					/>
				</SidebarThreadFold>
				{archive === undefined ? null : <SidebarNativeSection model={model} section={archive} />}
			</div>
		</div>
	);
}

function SidebarThreadFold({
	count,
	group,
	Icon,
	name,
	open,
	onOpenChange,
	children,
}: {
	readonly count: string | undefined;
	readonly group: "working" | "settled";
	readonly Icon: ComponentType<{ readonly "aria-hidden": true }>;
	readonly name: string;
	readonly open: boolean;
	readonly onOpenChange: (open: boolean) => void;
	readonly children: ReactNode;
}) {
	const panel = useId();
	const label = useId();
	const Chevron = open ? ChevronDown : ChevronRight;
	return (
		<section aria-labelledby={label} data-studio-sidebar-group={group}>
			<PrimitiveScope withPortal={false}>
				<Button
					aria-controls={panel}
					aria-expanded={open}
					className="studio-sidebar-heading"
					data-studio-sidebar-fold={group}
					id={label}
					onPress={() => onOpenChange(!open)}
					variant="ghost"
				>
					<Icon aria-hidden />
					<span>{name}</span>
					<span className="studio-sidebar-count">{count === "0" ? undefined : count}</span>
					<Chevron aria-hidden="true" className="studio-sidebar-chevron" />
				</Button>
			</PrimitiveScope>
			<div data-studio-sidebar-fold-content="" hidden={!open} id={panel}>
				{open ? children : null}
			</div>
		</section>
	);
}

function SidebarThreadRows({
	empty,
	model,
	rows,
}: {
	readonly empty: string | undefined;
	readonly model: RailModel;
	readonly rows: readonly SidebarThread[];
}) {
	if (rows.length === 0) return empty === undefined ? null : <p className="studio-sidebar-note">{empty}</p>;
	return (
		<SideNavigation.Root>
			<SideNavigation.List data-studio-sidebar-thread-list="" role="list">
				{rows.map(({ row, status }) => (
					<SideNavigation.Item
						data-coding-item={row.workspace}
						data-coding-item-of="session"
						data-studio-thread-status={status}
						key={row.workspace}
					>
						<RailRowView model={model} row={row} />
					</SideNavigation.Item>
				))}
			</SideNavigation.List>
		</SideNavigation.Root>
	);
}
