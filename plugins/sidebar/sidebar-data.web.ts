import { type Context, MyMarks, type SelectionRow, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { type PagedHold, useAction, useHeld, useSelection } from "@earendil-works/pi-roam/v1/web";
import { useLayoutEffect, useMemo, useRef } from "react";
import { sidebarPlugin } from "./plugin.ts";
import { type SidebarRailRow, withSidebarMenuAction } from "./sidebar-actions.web.ts";
import { SidebarAttentionSessions, SidebarIdleSessions, SidebarSettledAt } from "./sidebar-contract.ts";
import { useSidebarRequestRows, useSidebarRequestSessions } from "./sidebar-requests.web.ts";
import {
	classifySidebarSession,
	compareSidebarActivity,
	type SidebarSessionStatus,
	sidebarSettleAction,
} from "./sidebar-status.ts";

/** One classified session, retaining the native link, row display and menu inputs. */
export type SidebarSessionRow = {
	readonly row: SidebarRailRow;
	readonly status: SidebarSessionStatus;
};

type SessionFeed = PagedHold<SelectionRow<WorkspaceId>>;
type SidebarSessionData = {
	readonly kind: SessionFeed["kind"];
	readonly why?: string;
	readonly inbox: readonly SidebarSessionRow[];
	readonly working: readonly SidebarSessionRow[];
	readonly settled: readonly SidebarSessionRow[];
	readonly hasMore: boolean;
	readonly loadingMore: boolean;
	readonly loadMore: () => void;
	readonly error: string | undefined;
	readonly retryRequests: (() => void) | undefined;
};

const SCREEN = sidebarPlugin.id("status-rail");
const EMPTY_FEED: readonly SelectionRow<WorkspaceId>[] = [];
const NO_MORE = () => {};

function pendingSessionFeed(feed: Exclude<SessionFeed, { kind: "ready" }>): SidebarSessionData {
	return {
		...feed,
		inbox: [],
		working: [],
		settled: [],
		hasMore: false,
		loadingMore: false,
		loadMore: NO_MORE,
		error: feed.kind === "failed" ? feed.error : undefined,
		retryRequests: undefined,
	};
}

function sessionRailRow(row: SelectionRow<WorkspaceId>): SidebarRailRow {
	const { row: workspace, parent, name, kind, attention, touchedAt, summary, marks } = row;
	return {
		kind: "workspace",
		workspace,
		workspaceKind: kind,
		name,
		path: [parent, workspace], // Pi's native selection row identifies its parent, not the full path.
		presence: { kind: "present", attention, touchedAt, summary, marks },
		access: undefined,
	};
}

/** Hold root-scoped paging windows across navigation; private marks and request IDs belong only to the caller. */
export function useSidebarSessions({ rootId }: { readonly rootId: WorkspaceId }): SidebarSessionData {
	const idle = useSelection(SidebarIdleSessions, { workspace: rootId, screen: SCREEN });
	const attention = useSelection(SidebarAttentionSessions, { workspace: rootId, screen: SCREEN });
	const idleRows = idle.kind === "ready" ? idle.rows : EMPTY_FEED;
	const attentionRows = attention.kind === "ready" ? attention.rows : EMPTY_FEED;
	const selectedRows = useMemo(() => {
		const rows = new Map<WorkspaceId, SidebarRailRow>();
		for (const session of [...idleRows, ...attentionRows]) rows.set(session.row, sessionRailRow(session));
		return rows;
	}, [idleRows, attentionRows]);
	const requests = useSidebarRequestSessions();
	const unlistedRequests = useMemo(
		() => [...requests.sessions].filter((workspace) => !selectedRows.has(workspace)),
		[requests.sessions, selectedRows],
	);
	const requestRows = useSidebarRequestRows(rootId, unlistedRequests);
	const markHold = useHeld(MyMarks, {}, []);
	const marks = markHold.kind === "ready" ? markHold.held.plain : undefined;
	const paging = useAction();

	const groups = useMemo(() => {
		const acts = new Map<WorkspaceId, { kind: "settle" | "unsettle"; value: number }>();
		const sessions = [...selectedRows.values(), ...requestRows.rows].flatMap((row) => {
			if (row.presence.kind !== "present") return [];
			const facts = row.presence;
			const status = classifySidebarSession(facts, requests.sessions.has(row.workspace));
			const kind = sidebarSettleAction(status, facts);
			if (marks !== undefined && kind !== undefined && (kind === "unsettle" || requests.current)) {
				acts.set(row.workspace, { kind, value: kind === "settle" ? facts.touchedAt : SidebarSettledAt.fallback });
			}
			return [{ row, status, workspace: row.workspace, touchedAt: facts.touchedAt }];
		});
		sessions.sort(compareSidebarActivity);
		return { sessions, acts };
	}, [marks, requestRows.rows, requests.current, requests.sessions, selectedRows]);

	// The native menus may stay open while session facts change. A callback from an older row must not settle new
	// activity, a running session, or a request which arrived after that menu opened.
	const current = useRef<{
		readonly acts: typeof groups.acts;
		readonly marks: typeof marks;
		readonly root: WorkspaceId;
	}>(null);
	useLayoutEffect(() => {
		current.current = { acts: groups.acts, marks, root: rootId };
		return () => {
			current.current = null;
		};
	}, [groups.acts, marks, rootId]);
	const classified = useMemo(() => {
		const inbox: SidebarSessionRow[] = [];
		const working: SidebarSessionRow[] = [];
		const settled: SidebarSessionRow[] = [];
		for (const { row, status } of groups.sessions) {
			const act = groups.acts.get(row.workspace);
			const withMenu = withSidebarMenuAction(
				row,
				act && {
					kind: act.kind,
					run: async (workspace: WorkspaceId, context: Context) => {
						const live = current.current;
						const next = live?.acts.get(workspace);
						if (
							marks === undefined ||
							live?.marks !== marks ||
							live.root !== rootId ||
							next?.kind !== act.kind ||
							next.value !== act.value
						) {
							throw new Error("Studio Sidebar: The session changed. Reopen its menu and try again.");
						}
						await marks.set(
							{ workspace, row: workspace, mark: SidebarSettledAt.name, value: act.value },
							context,
						);
					},
				},
			);
			const group = status === "working" ? working : status === "settled" ? settled : inbox;
			group.push({ row: withMenu, status });
		}
		return { inbox, working, settled };
	}, [groups, marks, rootId]);

	if (idle.kind !== "ready") return pendingSessionFeed(idle);
	if (attention.kind !== "ready") return pendingSessionFeed(attention);
	const hasMore = idle.moreAfter || attention.moreAfter;
	return {
		kind: "ready",
		...classified,
		hasMore,
		loadingMore: paging.pending,
		loadMore: () => {
			if (hasMore)
				void paging.run((context) =>
					Promise.all([
						idle.moreAfter ? idle.more(context) : null,
						attention.moreAfter ? attention.more(context) : null,
					]),
				);
		},
		error:
			paging.error ??
			requests.error ??
			requestRows.error ??
			(requests.unavailable ? "Studio Sidebar: Open requests are unavailable." : undefined),
		retryRequests: requests.error !== undefined ? requests.retry : undefined,
	};
}
