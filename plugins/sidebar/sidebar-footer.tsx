import { Sidebar } from "@earendil-works/elanor-react";
import { messages as codingMessages } from "@earendil-works/pi-roam/v1/coding";
import {
	DockToRightIcon,
	homePath,
	InboxIcon,
	PiMark,
	SettingsIcon,
	useLinkHref,
	useMe,
	useMessages,
} from "@earendil-works/pi-roam/v1/web";
import { messages as chromeMessages, MeModalRoute, PersonInitial } from "@earendil-works/pi-roam/v1/web/chrome";
import type { RailFootModel } from "@earendil-works/pi-roam/v1/web/coding";
import { useModalRouteHref } from "@earendil-works/pi-roam/v1/web/kit";
import { Layers } from "lucide-react";
import type { ReactNode } from "react";
import { Button, LinkButton, PrimitiveScope, Tooltip, TooltipTrigger } from "../../shared/primitives.web.ts";
import { useSidebarBrowsePlaces } from "./sidebar-browse.web.ts";

/** A compact account and Pi's utilities, over the same desktop and drawer actions Pi supplied. */
export function StudioSidebarFooter({ model }: { readonly model: RailFootModel }) {
	const { t } = useMessages(codingMessages);
	const [browsePlaces, setBrowsePlaces] = useSidebarBrowsePlaces();
	const linkHref = useLinkHref();
	const { frame, inbox, settings } = model;
	const compact = frame.kind === "sidebar" && frame.collapsed;
	const accountInFooter = frame.kind === "sidebar" && !compact;
	const collapseLabel = t(compact ? "expandRail" : "collapseRail");
	const home = compact ? (
		<SidebarUtilityTip compact label={t("home")}>
			<LinkButton
				aria-label={t("home")}
				data-coding-pi-mark=""
				href={linkHref(homePath([]))}
				size="icon"
				variant="ghost"
			>
				<PiMark size={20} />
			</LinkButton>
		</SidebarUtilityTip>
	) : null;
	const requests =
		inbox === undefined ? null : (
			<SidebarUtilityTip compact={compact} label={inbox.tip}>
				<Button
					aria-current={inbox.pressed ? "page" : undefined}
					aria-label={inbox.label}
					aria-pressed={inbox.pressed}
					data-coding-inbox-entry=""
					onPress={inbox.toggle}
					size="icon"
					variant="ghost"
				>
					<InboxIcon />
					{inbox.waiting ? (
						<span aria-hidden="true" className="studio-sidebar-request-badge" data-coding-inbox-badge="" />
					) : null}
				</Button>
			</SidebarUtilityTip>
		);
	const gear =
		settings === undefined ? null : (
			<SidebarUtilityTip compact={compact} label={t("settings")}>
				<Button
					aria-label={t("settings")}
					aria-pressed={settings.pressed}
					data-coding-pi-settings={settings.pressed ? "on" : "off"}
					onPress={settings.toggle}
					size="icon"
					variant="ghost"
				>
					<SettingsIcon />
				</Button>
			</SidebarUtilityTip>
		);
	return (
		<PrimitiveScope>
			<div data-coding-rail-foot="" data-studio-sidebar-footer={compact ? "compact" : frame.kind}>
				{accountInFooter ? <SidebarAccountLink /> : null}
				<div className="studio-sidebar-utilities">
					{compact ? requests : null}
					{compact ? gear : null}
					{frame.kind === "sidebar" ? (
						<Sidebar.Trigger
							aria-expanded={!compact}
							aria-label={collapseLabel}
							// biome-ignore lint/a11y/useValidAriaValues: The native trigger discloses the rail, not a pressed state.
							aria-pressed={undefined}
							className="studio-sidebar-collapse"
							data-coding-rail-collapse=""
							title={collapseLabel}
						>
							<DockToRightIcon aria-hidden="true" />
						</Sidebar.Trigger>
					) : null}
					{home}
					{compact ? null : requests}
					{compact ? null : (
						<SidebarUtilityTip compact={false} label="Browse projects and things">
							<Button
								aria-label="Browse projects and things"
								aria-pressed={browsePlaces}
								data-studio-sidebar-browse=""
								onPress={() => setBrowsePlaces(!browsePlaces)}
								size="icon"
								variant="ghost"
							>
								<Layers aria-hidden="true" />
							</Button>
						</SidebarUtilityTip>
					)}
					{compact ? null : gear}
				</div>
			</div>
		</PrimitiveScope>
	);
}

function SidebarUtilityTip({
	children,
	compact,
	label,
}: {
	readonly children: ReactNode;
	readonly compact: boolean;
	readonly label: string;
}) {
	return (
		<TooltipTrigger delay={450}>
			{children}
			<Tooltip placement={compact ? "right" : "top"}>{label}</Tooltip>
		</TooltipTrigger>
	);
}

function SidebarAccountLink() {
	const actor = useMe();
	const { t } = useMessages(chromeMessages);
	const modalHref = useModalRouteHref();
	if (actor?.kind !== "person") return null;
	return (
		<LinkButton
			aria-label={t("account", actor.name)}
			className="studio-sidebar-account"
			data-studio-sidebar-account=""
			href={modalHref(MeModalRoute)}
			variant="ghost"
		>
			<span className="studio-sidebar-avatar">
				<PersonInitial name={actor.name} size="small" />
			</span>
			<span className="studio-sidebar-account-name">{actor.name}</span>
		</LinkButton>
	);
}
