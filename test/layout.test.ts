import assert from "node:assert/strict";
import { mkdir, symlink } from "node:fs/promises";
import { join } from "node:path";
import { it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT } from "@earendil-works/pi-roam/v1";
import { DocumentKind } from "@earendil-works/pi-roam/v1/markdown-documents";
import { makeThing, ServerRuntime, Things } from "@earendil-works/pi-roam/v1/server";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	openPage,
	owner,
	PHONE,
	TEST_MODEL_PROVIDER,
	testModelProvider,
	thingsStore,
} from "@earendil-works/pi-roam/v1/testing";

const ctx = BACKGROUND_CONTEXT;
const desktop = { width: 1440, height: 880, phone: false };
const narrowDesktop = { width: 820, height: 760, phone: false };
const studioLayout = "studio.layout";
const studioTheme = "studio.theme";
const studioComposer = "studio.composer";
const studioPrimitives = "studio.primitives";
const sidebar = "[data-coding-sidebar]";
const splitter = "[data-coding-splitter]";
const divider = '[data-pane-divider][data-direction="row"]';
const groups = "[data-coding-area] [data-pane-group]";
const tabBand = "[data-pane-tabs]";
const account = "[data-title-bar] [data-account]";
const transcript = '[data-pane-tab="transcript"] > [role="tab"]';
const app = "[data-coding-app]";
const layoutSeam = "--studio-layout-seam";
const railFoot = "[data-coding-rail-foot]";
const transcriptScroller = "[data-transcript-scroller]";
const transcriptContent = `${transcriptScroller} > [data-selectable]`;
const raisedBand = `${tabBand}[data-top-band]`;
const layoutCssLinks = `[...document.querySelectorAll('link[rel="stylesheet"]')].filter(link =>
	[...(link.sheet?.cssRules ?? [])].some(rule => rule.cssText.includes(${JSON.stringify(layoutSeam)})))`;
const newChat = `${sidebar} [data-coding-new]`;
const search = "[data-command-menu-button]";
const select = (selector: string) => `document.querySelector(${JSON.stringify(selector)})`;
const styleOf = (selector: string) => `getComputedStyle(${select(selector)})`;
const tabMark = (pane: string) => `[data-pane-tab=${JSON.stringify(pane)}]`;
const tabButton = (pane: string) => `${tabMark(pane)} > [role="tab"]`;
const tabClose = (pane: string) => `[data-pane-close=${JSON.stringify(pane)}]`;
const sessionNames = [
	"Explore the dark theme",
	"Review the typography scale",
	"Fix scroll anchoring",
	"Polish the empty state",
	"Build a compact file tree",
	"Tune the syntax colors",
	"Add keyboard shortcuts",
	"Design the command palette",
];
const designPrompt = "Set up motion tokens for menus and side panels. I want them to feel quick, but not abrupt.";
const designAnswer = [
	"I’d start with one easing curve and two durations. Menus can open quickly; a side panel needs a little more time to settle.",
	"```css\n:root {\n  --motion-menu: 140ms;\n  --motion-panel: 220ms;\n  --ease-out: cubic-bezier(0.2, 0.8, 0, 1);\n}\n```",
	"Keep the reduced-motion version instant. Focus should move when the control opens, not when the animation finishes.",
].join("\n\n");

const motionFollowUps = [
	{
		prompt: "How would we check the menu timing without testing every screen?",
		answer: [
			"Start with the command palette and the account menu. Open each with a pointer and then with the keyboard; the opening should feel equally quick either way.",
			"Check the first and last focusable items at narrow widths. The menu can scroll, but focus shouldn’t leave the visible area or get stuck when it closes.",
		].join("\n\n"),
	},
	{
		prompt: "And what changes when reduced motion is enabled?",
		answer: [
			"Skip the movement and show the new state immediately. Keep the same focus destination and dismissal behavior, so shortcuts still work the same way.",
			"For the side panel, check that Back closes it before leaving the session. That should work in both motion settings.",
		].join("\n\n"),
	},
];

it("styles a flush desktop Coding shell while Pi keeps the rail, tabs, splits and history", async () => {
	const page = await openPage(
		{
			plugins: [TEST_MODEL_PROVIDER],
			as: async (server, context) => {
				// User plugins on this isolated Pi can be switched live, unlike required harness plugins.
				await mkdir(server.userRoot, { recursive: true });
				await symlink(fileURLToPath(new URL("..", import.meta.url)), join(server.userRoot, "studio"), "dir");
				await server.apply(context);
				const { plugins } = (await server.host.registry(ServerRuntime, context)).value;
				const switched = await plugins.change(
					{
						kind: "switch",
						request: {
							plugins: [studioLayout, studioTheme, studioComposer, "studio.controls", studioPrimitives],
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
			ownServer: "checks Studio Layout on an isolated Pi",
		},
		ctx,
	);
	const { browser } = page;
	const visible = (selector: string) => browser.wait(`${select(selector)}?.checkVisibility()`);
	const absent = (selector: string) => browser.wait(`!${select(selector)}`);
	const readSeam = `${styleOf(app)}.getPropertyValue(${JSON.stringify(layoutSeam)}).trim()`;
	const waitForLayout = (on: boolean) => browser.wait(`${readSeam} ${on ? "!==" : "==="} ""`);
	const readCanvas = `${styleOf(":root")}.getPropertyValue('--semantic-color-background-canvas').trim()`;
	const currentURL = () => browser.evaluate<string>("location.href");
	const accountFontSize = () => browser.evaluate<string>(`${styleOf(account)}.fontSize`);
	const transcriptEndPadding = () =>
		browser.evaluate<number>(`parseFloat(${styleOf(transcriptContent)}.paddingBlockEnd)`);
	const noPageOverflow = () => browser.evaluate<boolean>("document.documentElement.scrollWidth === innerWidth");
	const active = (pane: string) =>
		browser.wait(`${select(tabButton(pane))}?.getAttribute('aria-selected') === 'true'`);
	const focus = (selector: string) => browser.evaluate(`${select(selector)}.focus()`);
	const press = async (key: string, code: number) => {
		for (const type of ["keyDown", "keyUp"])
			await browser.call("Input.dispatchKeyEvent", { type, key, code: key, windowsVirtualKeyCode: code });
	};
	const switchStudioPlugin = async (
		name: typeof studioLayout | typeof studioTheme | typeof studioComposer | typeof studioPrimitives,
		on: boolean,
	) => {
		const { plugins } = (await page.server.host.registry(ServerRuntime, ctx)).value;
		const switched = await plugins.change({ kind: "switch", request: { plugins: [name], on } }, ctx);
		assert.equal(switched.kind, "delivered", JSON.stringify(switched));
	};
	const captureLayout = async (variant: string) => {
		await browser.evaluate(`document.fonts.ready.then(async () => {
			document.activeElement?.blur();
			const transcript = ${select(transcriptScroller)};
			if (transcript) transcript.scrollTop = transcript.scrollHeight;
			await new Promise(requestAnimationFrame);
			await new Promise(requestAnimationFrame);
			return true;
		})`);
		const jumpToEnd = "[data-transcript-to-end][data-shown] button";
		if (
			await browser.evaluate(
				`${select(jumpToEnd)}?.checkVisibility({ visibilityProperty: true, opacityProperty: true })`,
			)
		) {
			await browser.click(jumpToEnd);
			await browser.wait(`!${select("[data-transcript-to-end]")}?.checkVisibility({ visibilityProperty: true })`);
		}
		await browser.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1 });
		await browser.screenshot(`.preview/layout-${variant}.png`);
	};
	const paneBoxes = () =>
		browser.evaluate<
			{ x: number; width: number; bottom: number }[]
		>(`[...document.querySelectorAll(${JSON.stringify(groups)})]
			.map(el => { const { x, width, bottom } = el.getBoundingClientRect(); return { x, width, bottom }; })`);
	try {
		await mkdir(".preview", { recursive: true });
		const store = await thingsStore(page.server.host, ctx);
		const provider = await testModelProvider(
			page.server,
			{ workspace: store.pi, by: page.as, script: [designAnswer, ...motionFollowUps.map(({ answer }) => answer)] },
			ctx,
		);
		const by = { kind: "person", person: page.as.person } as const;
		const makeSession = (name: string) =>
			store.makeWorkspace(
				{
					kind: SessionWorkspace.name,
					workspace: store.pi,
					name,
					input: { location: null, model: { provider, model: "faux-1", thinking: "off" } },
					by,
				},
				ctx,
			);
		for (const name of sessionNames.toReversed()) await makeSession(name);
		const session = await makeSession("Review the desktop layout");
		const notes = await page.server.host.root(async (context) => {
			const things = await context.get(Things, {});
			return Promise.all(
				[
					["Notes", "# Workshop notes\n\nTry the menu at normal speed before changing the duration."],
					[
						"Tokens",
						"# Motion tokens\n\n- Menu · **140 ms**\n- Side panel · **220 ms**\n- Reduced motion · **0 ms**\n\nReuse the same ease-out curve for both surfaces.",
					],
					[
						"Checks",
						"# Review checklist\n\n- Keep keyboard focus visible.\n- Check menus at narrow widths.\n- Test reduced motion.",
					],
				].map(([name, markdown]) =>
					makeThing(things, DocumentKind, { workspace: session, name, input: { markdown }, by }, context),
				),
			);
		}, ctx);
		await page.open(`/w/${store.pi}/${session}?app=pi.coding.app`);
		await browser.type("[data-coding-session] [data-message]", designPrompt);
		await browser.click("[data-coding-session] [data-composer-send]");
		await browser.wait(
			`${select("[data-transcript-answer]")}?.textContent.includes('I’d start with one easing curve')`,
		);
		await browser.settled("[data-transcript-answer-foot]");
		for (const [index, { prompt }] of motionFollowUps.entries()) {
			await browser.type("[data-coding-session] [data-message]", prompt);
			await browser.click("[data-coding-session] [data-composer-send]");
			await browser.wait(`document.querySelectorAll('[data-transcript-answer-foot]').length === ${index + 2}`);
		}
		await visible(`[data-coding-row=${JSON.stringify(session)}]`);
		assert.ok(await browser.evaluate(`${select(sidebar)}.textContent.includes('Design the command palette')`));
		await visible(account);
		const nativeAccountSize = await accountFontSize();
		const nativeEndPadding = await transcriptEndPadding();
		await switchStudioPlugin(studioLayout, true);
		await waitForLayout(true);
		assert.equal(
			await accountFontSize(),
			nativeAccountSize,
			"Layout works without altering native account typography",
		);
		assert.equal(await transcriptEndPadding(), nativeEndPadding + 18);
		await switchStudioPlugin(studioPrimitives, true);
		await switchStudioPlugin(studioComposer, true);
		await switchStudioPlugin(studioTheme, true);
		await visible("[data-studio-composer-utility]");
		await browser.wait(`${readCanvas} === '#1e1e2e'`);
		await browser.wait(`${styleOf(account)}.fontSize === '13px'`);
		assert.match(await browser.evaluate<string>(`${styleOf(account)}.fontFamily`), /Studio Theme Geist/);
		assert.ok(await noPageOverflow());
		await captureLayout("single-desktop");
		await switchStudioPlugin(studioComposer, false);
		await switchStudioPlugin(studioPrimitives, false);
		await switchStudioPlugin(studioTheme, false);
		await browser.wait(`${styleOf(account)}.fontSize === ${JSON.stringify(nativeAccountSize)}`);
		await switchStudioPlugin(studioLayout, false);
		await waitForLayout(false);
		assert.equal(await transcriptEndPadding(), nativeEndPadding);

		const openDocumentTab = async (index: number, from: string) => {
			const { thing } = notes[index]!;
			const add = `${groups}:has(${tabMark(from)}) > ${tabBand} [data-coding-add]`;
			await browser.settled(add);
			await browser.click(add);
			await visible("[data-coding-add-menu]");
			await browser.click(`[data-coding-add-thing=${JSON.stringify(thing)}]`);
			const pane = `thing:${thing}`;
			await active(pane);
			await absent("[data-coding-add-menu]");
			return pane;
		};
		const notesPane = await openDocumentTab(0, "transcript");
		const tokensPane = await openDocumentTab(1, notesPane);
		const checksPane = await openDocumentTab(2, tokensPane);
		await browser.click(tabButton(tokensPane));
		await browser.wait("document.body.innerText.includes('Reuse the same ease-out curve')");
		await waitForLayout(false);
		await visible(account);
		await browser.wait(`${select('[data-title-row="up"]')} !== null`);
		const originalAccount = await browser.box(account);
		const originalPanes = await paneBoxes();
		const nativeCanvas = await browser.evaluate(readCanvas);
		const nativeLocation = await currentURL();
		const nativeStart = await browser.evaluate("performance.timeOrigin");
		await captureLayout("native-desktop");

		await switchStudioPlugin(studioLayout, true);
		await waitForLayout(true);
		assert.equal(await browser.evaluate(`(${layoutCssLinks}).length`), 1);
		assert.equal(await browser.evaluate(readCanvas), nativeCanvas);
		const railBox = await browser.box(sidebar);
		const panels = await paneBoxes();
		const seamBox = await browser.box(divider);
		const bandBox = await browser.box(raisedBand);
		const activeBox = await browser.box(tabMark("transcript"));
		assert.equal(railBox.x, 0);
		assert.equal(panels[0]!.x, railBox.width, "there's no gap after the sidebar");
		assert.ok(Math.abs(panels[1]!.x - (panels[0]!.x + panels[0]!.width + seamBox.width)) < 1);
		assert.ok(seamBox.width <= 1, "the split gutter is only a hairline");
		assert.equal(Math.round(panels[1]!.x + panels[1]!.width), desktop.width);
		assert.equal(panels[0]!.bottom, desktop.height);
		assert.ok(await noPageOverflow());
		assert.equal(await browser.evaluate(`${styleOf(groups)}.boxShadow`), "none");
		assert.equal(await browser.evaluate(`${styleOf(groups)}.borderRadius`), "0px");
		assert.equal(await browser.evaluate(`${styleOf(railFoot)}.borderBlockStartWidth`), "0px");
		assert.equal(await browser.evaluate(`getComputedStyle(${select(tabBand)}, '::after').content`), "none");
		assert.equal(
			await browser.evaluate(`getComputedStyle(${select(tabMark(tokensPane))}, '::before').borderBlockStartWidth`),
			"0px",
		);
		assert.equal(
			await browser.evaluate(
				`${styleOf(tabButton(tokensPane))}.fontWeight === ${styleOf(tabButton(notesPane))}.fontWeight`,
			),
			true,
		);
		assert.equal(activeBox.y - bandBox.y, bandBox.y + bandBox.height - activeBox.y - activeBox.height);
		assert.deepEqual(await browser.box(transcript), activeBox, "the full Chat tab is clickable");
		assert.deepEqual(await browser.box(account), originalAccount);
		assert.equal(await currentURL(), nativeLocation);
		assert.equal(await browser.evaluate("performance.timeOrigin"), nativeStart);
		await captureLayout("standalone-desktop");
		await browser.colorScheme("light");
		await browser.wait(`${readCanvas} !== ${JSON.stringify(nativeCanvas)}`);
		assert.ok(await noPageOverflow());
		await captureLayout("light-desktop");
		await browser.colorScheme("dark");
		await browser.wait(`${readCanvas} === ${JSON.stringify(nativeCanvas)}`);
		await switchStudioPlugin(studioLayout, false);
		await waitForLayout(false);
		assert.equal(await browser.evaluate(`(${layoutCssLinks}).length`), 0);
		assert.deepEqual(await paneBoxes(), originalPanes);
		assert.equal(await currentURL(), nativeLocation);
		await switchStudioPlugin(studioLayout, true);
		await waitForLayout(true);

		await switchStudioPlugin(studioTheme, true);
		await browser.wait(`${readCanvas} === '#1e1e2e'`);
		await browser.wait(`${styleOf(account)}.fontSize === '13px'`);
		const themedAccount = await browser.box(account);
		assert.equal(themedAccount.y, originalAccount.y);
		assert.equal(themedAccount.height, originalAccount.height);
		assert.ok(themedAccount.width < originalAccount.width);
		await switchStudioPlugin(studioPrimitives, true);
		await switchStudioPlugin(studioComposer, true);
		await visible("[data-studio-composer-utility]");
		await captureLayout("studio-desktop");
		await switchStudioPlugin(studioLayout, false);
		await waitForLayout(false);
		assert.equal(await browser.evaluate(`(${layoutCssLinks}).length`), 0);
		assert.equal(await accountFontSize(), nativeAccountSize);
		assert.notEqual(await browser.evaluate(`getComputedStyle(${select(tabBand)}, '::after').content`), "none");
		assert.deepEqual(await paneBoxes(), originalPanes);
		assert.equal(await browser.evaluate(readCanvas), "#1e1e2e");
		assert.equal(await currentURL(), nativeLocation);
		assert.equal(await browser.evaluate("performance.timeOrigin"), nativeStart);
		await captureLayout("theme-only-desktop");
		await switchStudioPlugin(studioLayout, true);
		await waitForLayout(true);
		await active(tokensPane);

		// Pi owns the sidebar actions and both resize handles, including keyboard resize.
		await browser.click(account);
		await visible('[data-me="modal"]');
		await browser.back();
		await absent('[data-me="modal"]');
		await browser.click(`${sidebar} [data-coding-pi-mark]`);
		await absent(sidebar);
		await browser.back();
		await active(tokensPane);
		assert.equal(await currentURL(), nativeLocation);
		const archiveFold = `${sidebar} [data-coding-archive-fold]`;
		await browser.click(archiveFold);
		await visible('[data-coding-archive="open"]');
		await browser.click(archiveFold);
		await visible('[data-coding-archive="folded"]');
		const thingsSwitch = `${sidebar} [data-coding-things-switch]`;
		const thingsModes = ["none", "content", "all"];
		const initialThingsMode = await browser.evaluate<string>(`${select(thingsSwitch)}.dataset.codingThingsSwitch`);
		const modeIndex = thingsModes.indexOf(initialThingsMode);
		assert.ok(modeIndex >= 0);
		for (const offset of [1, 2, 3]) {
			await browser.click(thingsSwitch);
			const mode = thingsModes[(modeIndex + offset) % thingsModes.length];
			await visible(`[data-coding-things-switch=${JSON.stringify(mode)}]`);
		}
		await browser.click(`${sidebar} [data-coding-inbox-entry]`);
		await visible("[data-coding-inbox]");
		await browser.back();
		await active(tokensPane);
		await browser.click(`${sidebar} [data-coding-pi-settings]`);
		await visible('[data-coding-pi-settings="on"]');
		await browser.back();
		await active(tokensPane);
		await browser.click(`${sidebar} ${search}`);
		await visible("[data-command-menu]");
		await press("Escape", 27);
		await absent("[data-command-menu]");
		await browser.evaluate("document.activeElement?.blur()");
		await browser.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: 1, y: 1 });
		await browser.click(newChat);
		await visible("[data-coding-start]");
		await browser.back();
		await active(tokensPane);
		assert.equal(await currentURL(), nativeLocation);
		await browser.click(`${sidebar} [data-coding-rail-collapse]`);
		await visible(`${sidebar}[data-collapsed]`);
		await absent(splitter);
		assert.notEqual(await browser.evaluate(`${styleOf(railFoot)}.borderBlockStartWidth`), "0px");
		await visible(account);
		await captureLayout("collapsed-desktop");
		await browser.click(`${sidebar}[data-collapsed] [data-coding-rail-collapse]`);
		await visible(splitter);
		const grip = await browser.box(splitter);
		await browser.drag(splitter, grip.x + grip.width / 2 + 24, grip.y + grip.height / 2);
		await browser.wait(`${select(sidebar)}.getBoundingClientRect().width > ${railBox.width + 20}`);
		await focus(splitter);
		await press("ArrowLeft", 37);
		await browser.wait(`${select(sidebar)}.getBoundingClientRect().width < ${railBox.width + 12}`);
		const seam = await browser.box(divider);
		await browser.drag(divider, seam.x + seam.width / 2 - 30, seam.y + seam.height / 2);
		await browser.wait(`${select(divider)}.getBoundingClientRect().x < ${seam.x - 22}`);

		// Native keyboard focus ring and history (a tab selection is a Back step).
		await focus(tabButton(tokensPane));
		await press("ArrowLeft", 37);
		await browser.wait(`${select(tabButton(notesPane))}?.matches(':focus-visible')`);
		assert.notEqual(await browser.evaluate(`${styleOf(tabMark(notesPane))}.outlineStyle`), "none");
		await browser.enter();
		await active(notesPane);
		await browser.back();
		await active(tokensPane);
		assert.equal(await currentURL(), nativeLocation);

		const beforeReorder = await browser.box(tabButton(notesPane));
		await browser.drag(tabButton(checksPane), beforeReorder.x + 4, beforeReorder.y + beforeReorder.height / 2, () =>
			visible("[data-pane-insert]"),
		);
		await browser.wait(`${select(`${tabMark(checksPane)} + ${tabMark(notesPane)}`)} !== null`);
		assert.equal(await currentURL(), nativeLocation);

		await browser.size(narrowDesktop);
		await browser.wait(`${select('[data-title-row="down"]')} !== null`);
		await waitForLayout(true);
		await visible(`${tabBand} [data-cut]`);
		assert.equal(await browser.evaluate("document.documentElement.scrollWidth"), narrowDesktop.width);
		const tabMenu = `${tabBand}:has(${tabMark(tokensPane)}) [data-pane-group-menu]`;
		const pickTab = async (pane: string) => {
			await browser.click(tabMenu);
			await browser.click(`[data-pane-pick=${JSON.stringify(pane)}]`);
			await absent("[data-pane-menu]");
		};
		await pickTab(tokensPane);
		await browser.evaluate(`${select("[data-transcript-scroller]")}.scrollTop = 0`);
		await captureLayout("narrow-desktop");
		await pickTab(notesPane);
		await active(notesPane);
		await browser.click(tabClose(notesPane));
		await absent(tabMark(notesPane));
		await browser.click(transcript);
		await active("transcript");

		await browser.call("Emulation.setEmulatedMedia", {
			features: [
				{ name: "prefers-color-scheme", value: "dark" },
				{ name: "forced-colors", value: "active" },
			],
		});
		await waitForLayout(false);
		await browser.colorScheme("dark");
		await waitForLayout(true);
		await browser.call("Emulation.setTouchEmulationEnabled", { enabled: true });
		await browser.wait("matchMedia('(pointer: coarse)').matches");
		await visible('[data-coding-app="desktop"] [data-pane-tabs]');
		await waitForLayout(false);

		await browser.size(PHONE);
		await visible('[data-coding-app="phone"] [data-coding-strip]');
		await absent(sidebar);
		assert.ok(await noPageOverflow());
		await waitForLayout(false);
		assert.equal(
			await browser.evaluate(`(${layoutCssLinks}).length`),
			1,
			"layout is installed but its desktop rules don't match",
		);
		await captureLayout("phone");
		await browser.click("[data-coding-rail-open]");
		await browser.settled("[data-coding-drawer]");
		assert.equal(
			await browser.evaluate(`${styleOf("[data-coding-drawer] [data-coding-rail-actions]")}.borderBlockEndWidth`),
			"0px",
		);
		await captureLayout("phone-drawer");
		assert.deepEqual(browser.errors, []);
		assert.deepEqual(page.server.errors, []);
	} finally {
		await page.close(ctx);
	}
});
