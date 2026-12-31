import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it } from "node:test";
import { BACKGROUND_CONTEXT, sessionOf, sleep, until, withAbortSignal, withTicks } from "@earendil-works/pi-roam/v1";
import { AgentConversation, ROOT_MAIN, SessionControl, SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	openPage,
	owner,
	PHONE,
	person,
	refused,
	TEST_MODEL_PROVIDER,
	type TestServer,
	testModelProvider,
	testServer,
	thingsStore,
} from "@earendil-works/pi-roam/v1/testing";
import { SessionSchedule } from "../plugins/schedule/schedule-contract.ts";
import { copyPiBuiltInsForStudioTest } from "./isolated-pi-plugins.ts";

const ctx = BACKGROUND_CONTEXT;
async function scheduleFixture(server: TestServer) {
	const by = await owner(server, ctx);
	const store = await thingsStore(server.host, ctx);
	const provider = await testModelProvider(server, { workspace: store.pi, by, script: ["Back to work."] }, ctx);
	const makeSession = async (name: string) =>
		sessionOf(
			await store.makeWorkspace(
				{
					kind: SessionWorkspace.name,
					workspace: store.pi,
					name,
					input: { model: { provider, model: "faux-1", thinking: "off" } },
					by: { kind: "person", person: by.person },
				},
				ctx,
			),
		);
	return { by, store, makeSession };
}

it("schedules once after a restart without a client; enforces ownership, revisions, cancellation and archive", async (t) => {
	const root = await mkdtemp(join(tmpdir(), "studio-schedule-"));
	t.after(() => rm(root, { recursive: true, force: true }));
	const builtIn = await copyPiBuiltInsForStudioTest(root);
	let server = await testServer({ builtIn, plugins: [".", TEST_MODEL_PROVIDER], idleMs: 10000 }, ctx);
	try {
		const { by, store, makeSession } = await scheduleFixture(server);
		const session = await makeSession("Continue after reset");
		const archived = await makeSession("Archived thread");
		const client = await server.client(by, ctx);
		const schedule = await client.get(SessionSchedule, { session }, ctx);
		const draft = { expected: null, text: "Old request", at: Date.now() + 3_600_000 };
		assert.equal(await schedule.save({ ...draft, at: Date.now() - 1 }, ctx), "invalid");
		assert.equal(await schedule.save({ ...draft, text: " " }, ctx), "invalid");
		assert.equal(await schedule.save(draft, ctx), "ok");
		const saved = await until(schedule.current, (row) => row !== null, ctx);
		assert.ok(saved);
		assert.equal(await schedule.save(draft, ctx), "conflict");
		const other = await person(server, { name: "Robin", in: [session], role: "participant" }, ctx);
		const second = await server.client(other, ctx);
		const personal = await second.get(SessionSchedule, { session }, ctx);
		assert.equal(personal.current.value, null);
		assert.equal(await personal.cancel({ expected: saved.id }, ctx), "conflict");
		assert.equal(await personal.save(draft, ctx), "ok");
		const own = await until(personal.current, (row) => row !== null, ctx);
		assert.ok(own);
		assert.equal(await personal.cancel({ expected: own.id }, ctx), "ok");
		await second.close(ctx);
		const viewer = await person(server, { name: "Reader", in: [session], role: "viewer" }, ctx);
		const readOnly = await server.client(viewer, ctx);
		await refused(readOnly.get(SessionSchedule, { session }, ctx));
		await readOnly.close(ctx);
		const otherSchedule = await client.get(SessionSchedule, { session: archived }, ctx);
		assert.equal(await otherSchedule.save({ ...draft, at: Date.now() + 900 }, ctx), "ok");
		await store.setArchived({ parent: store.pi, workspace: archived, archived: true }, ctx);
		const at = Date.now() + 1200;
		const text = "Resume the review.";
		assert.equal(await schedule.save({ expected: saved.id, text, at }, ctx), "ok");
		assert.equal(await schedule.cancel({ expected: saved.id }, ctx), "conflict");
		await client.close(ctx);
		assert.deepEqual(server.errors, []);
		server = await server.restart(ctx);
		const deadline = withAbortSignal(AbortSignal.timeout(20000), ctx);
		// No client or worker hold starts the run. Wait for the plugin to wake the session.
		while (!(await server.workers(deadline))[session]) await sleep(50, deadline);
		assert.ok(Date.now() >= at);
		assert.equal((await server.workers(ctx))[archived], undefined);
		await server.host.root(async (root) => {
			const control = await root.get(SessionControl, { session });
			for (;;) {
				const result = await control.answer({ entries: 10 }, root);
				if (result.state === "idle" && result.answers.length) {
					assert.equal(result.answers.length, 1);
					assert.equal(result.answers[0]?.text, "Back to work.");
					assert.deepEqual(result.answers[0]?.author, by);
					break;
				}
				await sleep(50, root);
			}
		}, deadline);
		const read = await server.client(by, ctx);
		const ready = await read.get(SessionSchedule, { session }, ctx);
		assert.equal(ready.current.value, null);
		const feed = await read.get(AgentConversation, { session, conversation: ROOT_MAIN }, ctx);
		const entries = await withTicks(feed, "read")!.entries({ limit: 20, order: "descending" }, ctx);
		assert.match(JSON.stringify(entries.items), /Resume the review\./);
		assert.doesNotMatch(JSON.stringify(entries.items), /Old request/);
		const restored = await thingsStore(server.host, ctx);
		await restored.setArchived({ parent: restored.pi, workspace: archived, archived: false }, ctx);
		const failed = await read.get(SessionSchedule, { session: archived }, ctx);
		assert.equal(failed.current.value?.status, "failed");
		assert.deepEqual(server.errors, []);
	} finally {
		await server.close(ctx);
	}
});

it("opens the same schedule from a session menu and the command palette on desktop and phone", async (t) => {
	const root = await mkdtemp(join(tmpdir(), "studio-schedule-page-"));
	t.after(() => rm(root, { recursive: true, force: true }));
	const builtIn = await copyPiBuiltInsForStudioTest(root);
	const page = await openPage(
		{
			builtIn,
			plugins: [".", TEST_MODEL_PROVIDER],
			as: owner,
			colorScheme: "dark",
			viewport: { width: 1240, height: 810, phone: false },
		},
		ctx,
	);
	const { browser } = page;
	const dialog = "[data-studio-schedule]";
	const message = `${dialog} textarea[name=message]`;
	const submit = `${dialog} button[type=submit]`;
	const item = '[data-coding-action="studio.schedule.schedule-message"]';
	const element = (selector: string) => `document.querySelector(${JSON.stringify(selector)})`;
	const open = async () => {
		await browser.wait(`${element(message)}?.value`);
		await browser.settled(dialog);
	};
	const closed = () => browser.wait(`!${element(dialog)}`);
	async function command() {
		const modifiers = await browser.evaluate<number>(`navigator.platform.includes('Mac') ? 4 : 2`);
		for (const type of ["keyDown", "keyUp"])
			await browser.call("Input.dispatchKeyEvent", {
				type,
				key: "k",
				code: "KeyK",
				windowsVirtualKeyCode: 75,
				modifiers,
			});
		await browser.wait(`${element("[data-command-menu]")}`);
		await browser.call("Input.insertText", { text: "Schedule message" });
		await browser.click('[data-command-row="Schedule message…"]');
		await open();
	}
	try {
		await mkdir(".preview", { recursive: true });
		const { store, makeSession } = await scheduleFixture(page.server);
		const session = await makeSession("Review the release notes");
		const row = `[data-coding-row="${session}"]`;
		await page.open(`/w/${store.pi}/${session}?app=pi.coding.app`);
		await browser.wait(`${element(row)}?.checkVisibility()`);
		await browser.wait(`${element("[data-coding-session] [data-message]")}?.checkVisibility()`);
		const { x, y, width, height } = await browser.box(row);
		await browser.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: x + width / 2, y: y + height / 2 });
		await browser.click(`[data-coding-sidebar] :has(> ${row}) [data-coding-more]`);
		await browser.settled("[data-coding-menu]");
		assert.equal((await browser.text(item)).trim(), "Schedule message…");
		await browser.screenshot(".preview/schedule-menu.png");
		await browser.click(item);
		await open();
		assert.equal(await browser.evaluate(`${element(message)}.value`), "Continue where you left off.");
		await browser.wait(`!${element("[data-coding-menu]")}`);
		await browser.screenshot(".preview/schedule-desktop.png");
		const date = `${dialog} input[name=at]`;
		const fillDate = (value: string) =>
			browser.evaluate(`(() => {
				const field = ${element(date)};
				Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(field, ${JSON.stringify(value)});
				field.dispatchEvent(new Event('input', { bubbles: true }));
			})()`);
		await fillDate("2001-01-01T11:00");
		await browser.click(submit);
		await browser.wait(`${element(`${dialog} [role=alert]`)}?.textContent.includes('future')`);

		await browser.click(`${dialog} button[aria-pressed]:nth-child(2)`);
		await browser.evaluate(`${element(message)}.select()`);
		await browser.call("Input.insertText", { text: "Finish reviewing the draft." });
		await browser.click(submit);
		await closed();
		await command();
		assert.equal(await browser.evaluate(`${element(message)}.value`), "Finish reviewing the draft.");
		await browser.click(`${dialog} button[aria-pressed]:nth-child(3)`);
		await browser.click(submit);
		await closed();
		const client = await page.server.client(page.as, ctx);
		const schedule = await client.get(SessionSchedule, { session }, ctx);
		assert.ok(Math.abs((schedule.current.value?.at ?? 0) - Date.now() - 5 * 3_600_000) < 65_000);
		await command();
		const tomorrow = await browser.evaluate<string>(`(() => {
			const d = new Date();
			d.setDate(d.getDate() + 1);
			d.setHours(15, 25, 0, 0);
			return new Date(+d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
		})()`);
		await fillDate(tomorrow);
		await browser.click(submit);
		await closed();
		const selected = await browser.evaluate<number>(`new Date(${JSON.stringify(tomorrow)}).getTime()`);
		await until(schedule.current, (row) => row?.at === selected, ctx);
		await command();
		assert.equal(await browser.evaluate(`${element(date)}.value`), tomorrow);
		await browser.escape();
		await closed();
		await browser.size(PHONE);
		await browser.click("[data-coding-rail-open]");
		await browser.settled("[data-coding-drawer]");
		await browser.click(`[data-coding-drawer] :has(> ${row}) [data-coding-more]`);
		await browser.click(item);
		await open();
		await browser.screenshot(".preview/schedule-phone.png");
		assert.match(await browser.text(dialog), /Edit scheduled message/);
		assert.equal(await browser.evaluate(`${element(dialog)}.scrollWidth<=innerWidth`), true);
		await browser.click(`${dialog} form button[data-variant=ghost]`);
		await closed();
		await until(schedule.current, (row) => row === null, ctx);
		assert.deepEqual(browser.errors, []);
		assert.deepEqual(page.server.pageErrors, []);
		assert.deepEqual(page.server.errors, []);
	} finally {
		await page.close(ctx);
	}
});
