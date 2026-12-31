import assert from "node:assert/strict";
import { test } from "node:test";
import { epochOf, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { SidebarSettledAt } from "../plugins/sidebar/sidebar-contract.ts";
import {
	classifySidebarSession,
	compareSidebarActivity,
	type SidebarSessionFacts,
	sidebarSettleAction,
} from "../plugins/sidebar/sidebar-status.ts";

function sessionFacts(overrides: Partial<SidebarSessionFacts> = {}): SidebarSessionFacts {
	return { attention: "none", summary: null, touchedAt: epochOf(20), marks: {}, ...overrides };
}

const manualSettle = { [SidebarSettledAt.name]: 20 };

test("quiet sessions go to Inbox unless this person manually settled the current activity", () => {
	assert.equal(classifySidebarSession(sessionFacts(), false), "idle");
	assert.equal(classifySidebarSession(sessionFacts({ marks: manualSettle }), false), "settled");
	assert.equal(classifySidebarSession(sessionFacts({ marks: { "pi.coding.pinned": true } }), false), "idle");
	assert.equal(classifySidebarSession(sessionFacts({ marks: { "pi.sessions.read-at": 20 } }), false), "idle");
});

test("only newer conversation activity invalidates a settle, including input before a new answer", () => {
	const facts = sessionFacts({ marks: manualSettle, summary: { answeredAt: 18 } });
	assert.equal(classifySidebarSession(facts, false), "settled");
	const sent = { ...facts, touchedAt: epochOf(21), attention: "working" } as const;
	assert.equal(classifySidebarSession(sent, false), "working");
	const stopped = { ...sent, attention: "none" } as const;
	assert.equal(classifySidebarSession(stopped, false), "idle");
	assert.equal(sidebarSettleAction("idle", stopped), "settle");
});

test("failed and open requests override settles and waiting overrides foreground work", () => {
	const facts = sessionFacts({ marks: manualSettle });
	assert.equal(classifySidebarSession(facts, true), "waiting");
	assert.equal(classifySidebarSession({ ...facts, attention: "needs-you" }, false), "waiting");
	assert.equal(classifySidebarSession({ ...facts, attention: "failed" }, false), "failed");
	assert.equal(classifySidebarSession({ ...facts, attention: "working" }, true), "waiting");
	assert.equal(classifySidebarSession({ ...facts, attention: "working" }, false), "working");
});

test("Settle is offered only for idle unsettled work; an active mark can be cleared", () => {
	const idle = sessionFacts();
	assert.equal(sidebarSettleAction("idle", idle), "settle");
	assert.equal(sidebarSettleAction("working", idle), undefined);
	assert.equal(sidebarSettleAction("waiting", idle), undefined);
	assert.equal(sidebarSettleAction("failed", idle), undefined);
	assert.equal(sidebarSettleAction("settled", sessionFacts({ marks: manualSettle })), "unsettle");
	assert.equal(sidebarSettleAction("waiting", sessionFacts({ marks: manualSettle })), "unsettle");
});

test("merged feed rows sort by host activity, then id rather than presentation title", () => {
	const activity = (workspace: string, touchedAt: number) => ({
		workspace: workspace as WorkspaceId,
		touchedAt: epochOf(touchedAt),
	});
	const idle = [activity("z", 30), activity("b", 30), activity("q", 1)];
	const attention = [activity("x", 50), activity("a", 30)];
	assert.deepEqual(
		[...idle, ...attention].sort(compareSidebarActivity).map((row) => row.workspace),
		["x", "a", "b", "z", "q"],
	);
});
