import assert from "node:assert/strict";
import { mkdir, mkdtemp, realpath, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT, until, type WorkspaceId } from "@earendil-works/pi-roam/v1";
import { ThisDevice } from "@earendil-works/pi-roam/v1/environments";
import { OneThing, ServerRuntime } from "@earendil-works/pi-roam/v1/server";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	callAnswer,
	openPage,
	owner,
	PHONE,
	TEST_MODEL_PROVIDER,
	testModelProvider,
	thingsStore,
	within,
} from "@earendil-works/pi-roam/v1/testing";
import { copyPiBuiltInsForStudioTest } from "./isolated-pi-plugins.ts";

const ctx = BACKGROUND_CONTEXT;
const desktop = { width: 1440, height: 880, phone: false };
const narrowDesktop = { width: 820, height: 760, phone: false };
const studioSidebar = "studio.sidebar";
const studioPrimitives = "studio.primitives";
const studioTheme = "studio.theme";
const studioLayout = "studio.layout";
const desktopRail = "[data-coding-sidebar]";
const collapsedRail = `${desktopRail}[data-collapsed]`;
const phoneDrawer = "[data-coding-drawer]";
const sidebar = "[data-studio-sidebar]";
const footer = "[data-studio-sidebar-footer]";
const footerAccount = "[data-studio-sidebar-account]";
const titleAccount = "[data-title-bar] [data-account]";
const newChat = "[data-coding-new]";
const search = "[data-command-menu-button]";
const collapse = "[data-coding-rail-collapse]";
const archiveFold = "[data-coding-archive-fold]";
const archiveContent = '[data-coding-archive="open"] > :not(:first-child)';
const rowMenu = "[data-coding-menu]";
const inboxGroup = '[data-studio-sidebar-group="inbox"]';
const workingGroup = '[data-studio-sidebar-group="working"]';
const settledGroup = '[data-studio-sidebar-group="settled"]';
const workingFold = '[data-studio-sidebar-fold="working"]';
const foldContent = "[data-studio-sidebar-fold-content]";
const sessionTime = "[data-coding-session-time]";
const settledFold = '[data-studio-sidebar-fold="settled"]';
const composer = "[data-coding-session] [data-message]";
const send = "[data-coding-session] [data-composer-send]";
const releaseName = "release-sidebar-worker";
const sidebarAnswer =
	"Try the rail with a mix of open and finished threads. Keep the account and navigation actions within reach.";

const select = (selector: string) => `document.querySelector(${JSON.stringify(selector)})`;
const sessionRow = (workspace: WorkspaceId) => `[data-coding-row=${JSON.stringify(workspace)}]`;
const archiveRow = (workspace: WorkspaceId) => `[data-coding-archived-row=${JSON.stringify(workspace)}]`;
const menuAction = (action: string) => `${rowMenu} [data-coding-action=${JSON.stringify(action)}]`;
const isVisible = (selector: string) => `${select(selector)}?.checkVisibility({ visibilityProperty: true })`;

it("groups Coding sessions, preserves native actions, and restores the native sidebar when disabled", async (t) => {
	const testRoot = await realpath(await mkdtemp(join(tmpdir(), "studio-sidebar-")));
	t.after(() => rm(testRoot, { recursive: true, force: true }));
	const folder = join(testRoot, "workspace");
	await mkdir(folder);
	const builtIn = await copyPiBuiltInsForStudioTest(testRoot);
	const page = await openPage(
		{
			builtIn,
			plugins: [TEST_MODEL_PROVIDER],
			as: async (server, context) => {
				// User plugins on this isolated Pi can switch live; required harness plugins cannot.
				await mkdir(server.userRoot, { recursive: true });
				await symlink(fileURLToPath(new URL("..", import.meta.url)), join(server.userRoot, "studio"), "dir");
				await server.apply(context);
				const { plugins } = (await server.host.registry(ServerRuntime, context)).value;
				const switched = await plugins.change(
					{
						kind: "switch",
						request: {
							plugins: [
								studioSidebar,
								studioPrimitives,
								studioLayout,
								studioTheme,
								"studio.composer",
								"studio.controls",
							],
							on: false,
						},
					},
					context,
				);
				assert.equal(switched.kind, "delivered", JSON.stringify(switched));
				assert.deepEqual(server.errors, []);
				const store = await thingsStore(server.host, context);
				const who = await owner(server, context);
				await store.renamePerson({ person: who.person, name: "Fran - Studio" }, context);
				return owner(server, context);
			},
			viewport: desktop,
			colorScheme: "dark",
			ownServer: "checks Studio Sidebar on an isolated Pi",
		},
		ctx,
	);
	const { browser } = page;
	const visible = (selector: string) => browser.wait(isVisible(selector));
	const hidden = (selector: string) => browser.wait(`!(${isVisible(selector)})`);
	const absent = (selector: string) => browser.wait(`!${select(selector)}`);
	const expanded = (selector: string, open: boolean) =>
		browser.wait(`${select(selector)}?.getAttribute('aria-expanded') === '${open}'`);
	const switchStudioPlugins = async (names: string[], on: boolean) => {
		const { plugins } = (await page.server.host.registry(ServerRuntime, ctx)).value;
		const switched = await plugins.change({ kind: "switch", request: { plugins: names, on } }, ctx);
		assert.equal(switched.kind, "delivered", JSON.stringify(switched));
	};
	const captureSidebar = async (variant: "desktop" | "phone") => {
		await browser.evaluate(`document.fonts.ready.then(async () => {
			document.activeElement?.blur();
			await new Promise(requestAnimationFrame);
			await new Promise(requestAnimationFrame);
			return true;
		})`);
		await browser.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1 });
		await browser.screenshot(`.preview/sidebar-${variant}.png`);
	};
	const chooseRowAction = async (row: string, action: string, title: string, captureMenu = false) => {
		await visible(row);
		const { x, y, width, height } = await browser.box(row);
		await browser.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: x + width / 2, y: y + height / 2 });
		await browser.click(`${desktopRail} :has(> ${row}) [data-coding-more]`);
		const item = menuAction(action);
		await visible(item);
		await browser.settled(rowMenu);
		assert.equal((await browser.text(item)).trim(), title);
		if (title === "Settle" || title === "Unsettle") {
			const icon = title === "Settle" ? ".lucide-circle-check" : ".lucide-rotate-ccw";
			const glyph = `${item} svg${icon}[aria-hidden="true"]`;
			await visible(glyph);
			const studioIcon = await browser.box(glyph);
			const nativeIcon = await browser.box(`${menuAction("pi.coding.settings")} svg`);
			assert.ok(Math.abs(studioIcon.width - studioIcon.height) < 0.1, `${title} glyph is square`);
			assert.ok(Math.abs(studioIcon.width / nativeIcon.width - 0.8) < 0.05, `${title} fits Pi's menu icon scale`);
			assert.ok(Math.abs(studioIcon.x + studioIcon.width / 2 - nativeIcon.x - nativeIcon.width / 2) < 1);
		}
		if (captureMenu) {
			const { x, y, width, height } = await browser.box(item);
			await browser.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: x + width / 2, y: y + height / 2 });
			await browser.settled(rowMenu);
			await browser.screenshot(".preview/sidebar-settle-menu.png");
		}
		await browser.click(item);
		await hidden(rowMenu);
	};
	const openAndMeasureThreadFold = async (trigger: string, panel: string) => {
		const [heights] = await Promise.all([
			browser.evaluate<number[]>(`new Promise((resolve) => {
				const timeout = setTimeout(() => {
					document.removeEventListener('animationstart', measureExpansion);
					resolve([]);
				}, 4000);
				function measureExpansion(event) {
					if (event.animationName !== 'studio-sidebar-expand-rows' || !event.target.matches(${JSON.stringify(panel)})) return;
					document.removeEventListener('animationstart', measureExpansion);
					const animation = event.target.getAnimations().find((item) => item.animationName === event.animationName);
					const heights = [];
					function sample() {
						heights.push(event.target.offsetHeight);
						if (animation?.playState === 'running') requestAnimationFrame(sample);
						else {
							clearTimeout(timeout);
							resolve(heights);
						}
					}
					sample();
				}
				document.addEventListener('animationstart', measureExpansion);
			})`),
			browser.click(trigger),
		]);
		const full = heights.at(-1) ?? 0;
		assert.ok(
			full > 0 && heights.some((height) => height > 0 && height < full),
			`${trigger} grows through an intermediate height: ${heights.join(", ")}`,
		);
	};
	const assertArchiveTypography = async () => {
		const measureHeading = (selector: string) =>
			browser.evaluate<string[]>(`(() => {
				const {fontSize, fontWeight, color} = getComputedStyle(${select(selector)});
				return [fontSize, fontWeight, color];
			})()`);
		const archiveType = await measureHeading("[data-coding-archive-name]");
		for (const selector of [`${inboxGroup} h2`, workingFold, settledFold]) {
			assert.deepEqual(await measureHeading(selector), archiveType, `${selector} matches the native Archive label`);
		}
	};
	const assertPlainThreadFold = async (selector: string) => {
		const style = await browser.evaluate<string[]>(`(() => {
			const { backgroundColor, translate } = getComputedStyle(${select(selector)});
			return [backgroundColor, translate];
		})()`);
		assert.deepEqual(style, ["rgba(0, 0, 0, 0)", "none"], `${selector} has no fill or offset`);
	};
	const noPageOverflow = () => browser.evaluate<boolean>("document.documentElement.scrollWidth === innerWidth");
	try {
		await mkdir(".preview", { recursive: true });
		const store = await thingsStore(page.server.host, ctx);
		const machine = await page.server.host.root(async (context) => {
			const device = await context.get(OneThing, { kind: ThisDevice.name });
			return until(device.thing, (thing) => thing !== "", within("the sidebar test device", context));
		}, ctx);
		// Let the browser release the faux worker after observing Working, rather than race a fast model answer.
		const provider = await testModelProvider(
			page.server,
			{
				workspace: store.pi,
				by: page.as,
				script: [
					callAnswer("bash", {
						command: `i=0; while [ ! -f ${releaseName} ] && [ "$i" -lt 120 ]; do sleep 0.1; i=$((i+1)); done`,
					}),
					sidebarAnswer,
				],
			},
			ctx,
		);
		const by = { kind: "person", person: page.as.person } as const;
		const makeSession = (name: string) =>
			store.makeWorkspace(
				{
					kind: SessionWorkspace.name,
					workspace: store.pi,
					name,
					input: {
						location: { kind: "folder", location: { machine, folder } },
						model: { provider, model: "faux-1", thinking: "off" },
					},
					by,
				},
				ctx,
			);
		const archived = await makeSession("Draft the keyboard shortcuts");
		const toSettle = await makeSession("Audit the color tokens");
		const idle = await makeSession("Tune the empty state");
		const active = await makeSession("Review the working queue");
		const allSessions = [archived, toSettle, idle, active];
		await page.open(`/w/${store.pi}/${active}?app=pi.coding.app`);
		await visible(`${desktopRail} ${sessionRow(active)}`);
		await visible(titleAccount);
		await absent(sidebar);
		const originalURL = await browser.evaluate<string>("location.href");

		await switchStudioPlugins([studioPrimitives, studioSidebar], true);
		await visible(`${desktopRail} ${sidebar}`);
		for (const session of allSessions) await visible(`${inboxGroup} ${sessionRow(session)}`);
		assert.equal((await browser.text(`${inboxGroup} h2`)).trim(), "Inbox");
		await expanded(workingFold, true);
		await expanded(settledFold, false);
		await visible(`${footer} ${footerAccount}`);
		await hidden(titleAccount);
		await visible(`${desktopRail} ${newChat}`);
		await visible(`${desktopRail} ${search}`);
		const home = `${sidebar} [data-coding-pi-mark]`;
		assert.equal(await browser.evaluate(`${select(home)}.textContent.trim()`), "");
		assert.ok((await browser.box(home)).y < (await browser.box(newChat)).y);
		assert.ok((await browser.box(newChat)).y < (await browser.box(search)).y);
		await browser.click(`${desktopRail} ${search}`);
		await visible("[data-command-menu]");
		await browser.escape();
		await absent("[data-command-menu]");
		await browser.click(`${desktopRail} [data-coding-new-more]`);
		await visible('[data-coding-new-menu] [data-coding-new-entry="any"]');
		await browser.escape();
		await absent("[data-coding-new-menu]");
		await browser.click(`${desktopRail} ${newChat}`);
		await visible("[data-coding-start]");
		await browser.back();
		await visible(`${inboxGroup} ${sessionRow(active)}`);
		await browser.wait(`location.href === ${JSON.stringify(originalURL)}`);
		const browsePlaces = `${footer} [data-studio-sidebar-browse]`;
		await browser.click(browsePlaces);
		await visible("[data-studio-sidebar-places]");
		await absent(inboxGroup);
		await browser.click(browsePlaces);
		await visible(`${inboxGroup} ${sessionRow(active)}`);
		await browser.click(`${footer} ${footerAccount}`);
		await visible('[data-me="modal"]');
		await browser.back();
		await absent('[data-me="modal"]');

		await chooseRowAction(sessionRow(toSettle), "studio.sidebar.settle-session", "Settle");
		await hidden(`${desktopRail} ${sessionRow(toSettle)}`);
		await expanded(settledFold, false);
		await visible(`${inboxGroup} ${sessionRow(idle)}`);

		// A hidden Settled thread remains an ordinary Pi session even when the plugin is switched off live.
		await switchStudioPlugins([studioSidebar], false);
		await absent(sidebar);
		await absent(footer);
		await visible(titleAccount);
		for (const session of allSessions) await visible(`${desktopRail} ${sessionRow(session)}`);
		assert.equal(await browser.evaluate("location.href"), originalURL);

		await switchStudioPlugins([studioSidebar], true);
		await visible(`${desktopRail} ${sidebar}`);
		await expanded(settledFold, false);
		await openAndMeasureThreadFold(settledFold, `${settledGroup} ${foldContent}`);
		await expanded(settledFold, true);
		await visible(`${settledGroup} ${sessionRow(toSettle)}`);
		await hidden(`${inboxGroup} ${sessionRow(toSettle)}`);
		await chooseRowAction(sessionRow(toSettle), "studio.sidebar.unsettle-session", "Unsettle");
		await visible(`${inboxGroup} ${sessionRow(toSettle)}`);
		await hidden(`${settledGroup} ${sessionRow(toSettle)}`);

		await chooseRowAction(sessionRow(archived), "pi.coding.archive", "Archive");
		await hidden(`${desktopRail} ${sessionRow(archived)}`);
		await openAndMeasureThreadFold(`${desktopRail} ${archiveFold}`, archiveContent);
		await visible(`${desktopRail} ${archiveRow(archived)}`);
		await chooseRowAction(`[data-coding-restore-line=${JSON.stringify(archived)}]`, "pi.coding.restore", "Restore");
		await hidden(`${desktopRail} ${archiveRow(archived)}`);
		await visible(`${inboxGroup} ${sessionRow(archived)}`);
		await browser.click(`${desktopRail} ${archiveFold}`);
		await visible('[data-coding-archive="folded"]');
		await absent(archiveContent);

		// Settling the selected thread doesn't close its chat. Sending revives it straight into Working.
		await chooseRowAction(sessionRow(active), "studio.sidebar.settle-session", "Settle");
		await visible(`${settledGroup} ${sessionRow(active)}`);
		await hidden(`${inboxGroup} ${sessionRow(active)}`);
		await browser.type(composer, "What should we check in the new sidebar?");
		await browser.click(send);
		await visible(`${workingGroup} ${sessionRow(active)}`);
		await hidden(`${settledGroup} ${sessionRow(active)}`);
		await hidden(`${inboxGroup} ${sessionRow(active)}`);
		await visible(`${inboxGroup} ${sessionRow(idle)}`);
		await browser.click(workingFold);
		await expanded(workingFold, false);
		await absent(`${workingGroup} ${sessionRow(active)}`);
		assert.equal(
			await browser.evaluate(`getComputedStyle(${select(`${workingGroup} ${foldContent}`)}).display`),
			"none",
		);
		await openAndMeasureThreadFold(workingFold, `${workingGroup} ${foldContent}`);
		await expanded(workingFold, true);
		await visible(`${workingGroup} ${sessionRow(active)}`);
		await writeFile(join(folder, releaseName), "");
		await browser.wait(
			`${select("[data-transcript-answer]")}?.textContent.includes(${JSON.stringify(sidebarAnswer)})`,
		);
		await visible(`${inboxGroup} ${sessionRow(active)}`);
		await hidden(`${workingGroup} ${sessionRow(active)}`);
		const activeThreadTime = `${inboxGroup} [data-studio-thread-status]:has(${sessionRow(active)}) ${sessionTime}`;
		await visible(activeThreadTime);
		assert.match((await browser.text(activeThreadTime)).trim(), /^(now|\d+[mhd])$/i);
		assert.ok((await browser.box(activeThreadTime)).width > 1, "idle activity time is not clipped behind a mark");

		await browser.click(settledFold);
		await expanded(settledFold, false);
		await switchStudioPlugins([studioLayout, studioTheme], true);
		await browser.wait(
			"getComputedStyle(document.documentElement).getPropertyValue('--semantic-color-background-canvas').trim() === '#1e1e2e'",
		);
		await chooseRowAction(sessionRow(toSettle), "studio.sidebar.settle-session", "Settle", true);
		await hidden(`${desktopRail} ${sessionRow(toSettle)}`);
		assert.ok(await noPageOverflow());
		const footerBox = await browser.box(footer);
		const archiveBox = await browser.box(archiveFold);
		assert.ok(footerBox.y - archiveBox.y - archiveBox.height < 32, "archive sits above the footer, not below Inbox");
		await captureSidebar("desktop");
		await assertArchiveTypography();
		for (const fold of [workingFold, settledFold, archiveFold]) {
			const { x, y, width, height } = await browser.box(fold);
			await browser.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: x + width / 2, y: y + height / 2 });
			await browser.wait(`${select(fold)}.matches(':hover')`);
			await assertPlainThreadFold(fold);
		}
		await browser.call("Emulation.setEmulatedMedia", {
			features: [
				{ name: "prefers-color-scheme", value: "dark" },
				{ name: "prefers-reduced-motion", value: "reduce" },
			],
		});
		await browser.click(settledFold);
		await visible(`${settledGroup} ${sessionRow(toSettle)}`);
		assert.equal(
			await browser.evaluate(`getComputedStyle(${select(`${settledGroup} ${foldContent}`)}).animationName`),
			"none",
		);
		await browser.click(settledFold);
		await absent(`${settledGroup} ${sessionRow(toSettle)}`);
		await browser.colorScheme("dark");

		await browser.click(`${desktopRail} ${collapse}`);
		await visible(collapsedRail);
		await hidden(footerAccount);
		await visible(titleAccount);
		await visible(`${collapsedRail} ${newChat}`);
		await visible(`${collapsedRail} ${search}`);
		await browser.click(`${collapsedRail} ${collapse}`);
		await visible(`${desktopRail} ${footerAccount}`);
		await hidden(titleAccount);

		await browser.size(narrowDesktop);
		await visible(`${desktopRail} ${inboxGroup}`);
		assert.ok(await noPageOverflow());
		// Narrow chrome can change layout, but the account still needs an accessible, visible home.
		assert.notEqual(
			await browser.evaluate(`Boolean(${isVisible(footerAccount)})`),
			await browser.evaluate(`Boolean(${isVisible(titleAccount)})`),
		);

		await browser.size(PHONE);
		await visible('[data-coding-app="phone"]');
		await absent(desktopRail);
		await visible(titleAccount);
		await hidden(footerAccount);
		await hidden(phoneDrawer);
		await browser.click("[data-coding-rail-open]");
		await browser.settled(phoneDrawer);
		await visible(`${phoneDrawer} ${inboxGroup} ${sessionRow(active)}`);
		await visible(`${phoneDrawer} ${activeThreadTime}`);
		await visible(`${phoneDrawer} ${archiveFold}`);
		await hidden(footerAccount);
		assert.ok(await noPageOverflow());
		await captureSidebar("phone");
		await assertArchiveTypography();
		for (const [fold, wasOpen] of [
			[workingFold, true],
			[settledFold, false],
			[archiveFold, false],
		] as const) {
			const trigger = `${phoneDrawer} ${fold}`;
			await expanded(trigger, wasOpen);
			const { x, y, width, height } = await browser.box(trigger);
			await browser.call("Input.dispatchTouchEvent", {
				type: "touchStart",
				touchPoints: [{ x: x + width / 2, y: y + height / 2 }],
			});
			await assertPlainThreadFold(trigger);
			await browser.call("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
			await expanded(trigger, !wasOpen);
			await assertPlainThreadFold(trigger);
		}
		await browser.back();
		await absent(phoneDrawer);
		await visible(titleAccount);
		assert.equal(await browser.evaluate("location.href"), originalURL);
		assert.deepEqual(browser.errors, []);
		assert.deepEqual(page.server.errors, []);
	} finally {
		// Also release an in-flight faux command if an assertion fails while the row is Working.
		await writeFile(join(folder, releaseName), "");
		await page.close(ctx);
	}
});
