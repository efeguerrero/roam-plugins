import assert from "node:assert/strict";
import { mkdir, symlink } from "node:fs/promises";
import { join } from "node:path";
import { it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT } from "@earendil-works/pi-roam/v1";
import { ServerRuntime } from "@earendil-works/pi-roam/v1/server";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	openPage,
	owner,
	PHONE,
	TEST_MODEL_PROVIDER,
	testModelProvider,
	thingsStore,
} from "@earendil-works/pi-roam/v1/testing";

const canvasToken = "--semantic-color-background-canvas";
const foregroundToken = "--semantic-color-text-primary";
const accentToken = "--semantic-color-background-fill-primary";
const focusToken = "--semantic-color-focus-ring";
const uiFontToken = "--semantic-font-family-ui";
const proseFontToken = "--semantic-font-family-prose";
const codeFontToken = "--semantic-font-family-code";
const sampledTokens = [
	canvasToken,
	foregroundToken,
	accentToken,
	focusToken,
	uiFontToken,
	proseFontToken,
	codeFontToken,
];
const readTokens = `Object.fromEntries(${JSON.stringify(sampledTokens)}.map(name =>
	[name, getComputedStyle(document.documentElement).getPropertyValue(name).trim()]))`;
const readToken = (name: string) =>
	`getComputedStyle(document.documentElement).getPropertyValue(${JSON.stringify(name)}).trim()`;
const themeCssLinks = `[...document.querySelectorAll('link[rel="stylesheet"]')].filter(link =>
	[...(link.sheet?.cssRules ?? [])].some(rule => rule.cssText.includes('Studio Theme Geist')))`;
const windowTintMeta = `document.head.querySelector('meta[data-studio-theme-window-tint]')`;
const firstThemeColor = `document.head.querySelector('meta[name="theme-color"]')`;
const ownBubble = '[data-transcript-user="own"] > div:first-child';
const transcriptFence = '[data-transcript-answer] [data-code-snippet][data-variant="block"]';
const fenceScroller = `${transcriptFence} > div[data-fade]`;
const fenceCopy = `${transcriptFence} button[data-copy-state]`;
const readTranscriptRadii = `(() => {
	const readRadius = selector => getComputedStyle(document.querySelector(selector)).borderRadius;
	return {
		ownBubble: readRadius(${JSON.stringify(ownBubble)}),
		fence: readRadius(${JSON.stringify(transcriptFence)}),
		inlineCode: readRadius('[data-transcript-answer] code:not(pre code)'),
		composer: readRadius('[data-composer-field]'),
		fileChip: readRadius('[data-transcript-answer] [data-chip-kind="mention"]'),
		elanorSmallToken: getComputedStyle(document.documentElement).getPropertyValue('--semantic-dimension-radius-small').trim(),
	};
})()`;
const longPrompt = [
	"Show me a few chat elements and a code example.",
	"Use enough text to check the shape of a longer message on a narrow phone.",
	"Keep the copy button and keyboard focus in their usual places.",
	"Use an unbroken line of code that scrolls independently from the conversation.",
	"Leave the composer and file chips as they are.",
].join(" ");
const chatSpecimen = [
	"### Theme sampler",
	"",
	"The preview is ready. Compare **bold**, *emphasis*, and `renderTheme()` with the paths in `src/theme.ts` and `src/docs/`.",
	"",
	"```typescript",
	"// Pick an accent without changing the background.",
	"type Accent = 'mauve' | 'blue';",
	"const accents = { mauve: '#cba6f7', blue: '#89b4fa' };",
	"function renderTheme(accent: Accent = 'mauve') {",
	"  return { accent: accents[accent], opacity: 0.28 };",
	"}",
	"// Keep this intentionally long line unwrapped to check horizontal scrolling without widening the conversation or moving Copy out of view on a phone or desktop.",
	"```",
	"",
	"> Keep the filename neutral so the outline does the work.",
	"",
	"- **Code:** Geist Mono and syntax colors",
	"- **References:** file and folder pills with a soft outline",
	"- **Links:** [Catppuccin Mocha](https://catppuccin.com/palette/)",
	"",
	"| Element | Treatment |",
	"| --- | --- |",
	"| Canvas | Mocha Base |",
	"| Accent | Mauve |",
].join("\n");

it("themes only Pi's dark appearance and restores the native UI in an open tab", async () => {
	const page = await openPage(
		{
			// The harness's `plugins` are required. Use the isolated server's switchable user plugins instead.
			plugins: [TEST_MODEL_PROVIDER],
			as: async (server, ctx) => {
				await mkdir(server.userRoot, { recursive: true });
				const studioRepo = fileURLToPath(new URL("..", import.meta.url));
				await symlink(studioRepo, join(server.userRoot, "studio"), "dir");
				await server.apply(ctx);
				assert.deepEqual(server.errors, []);
				return owner(server, ctx);
			},
			viewport: { width: 1240, height: 980, phone: false },
			colorScheme: "dark",
			ownServer: "switches Studio plugins off and on",
		},
		BACKGROUND_CONTEXT,
	);
	const { browser } = page;
	const tokens = () => browser.evaluate<Record<string, string>>(readTokens);
	const waitForMocha = () => browser.wait(`${readToken(canvasToken)} === '#1e1e2e'`);
	const waitForWindowTint = () =>
		browser.wait(`${firstThemeColor} === ${windowTintMeta} && ${windowTintMeta}?.content === '#181825'`);
	const switchPlugin = async (name: "studio.theme" | "studio.primitives", on: boolean) => {
		const { plugins } = (await page.server.host.registry(ServerRuntime, BACKGROUND_CONTEXT)).value;
		// Controls and Composer share Primitives; switch all three off for the theme-only check.
		const names = name === "studio.primitives" && !on ? [name, "studio.controls", "studio.composer"] : [name];
		const result = await plugins.change({ kind: "switch", request: { plugins: names, on } }, BACKGROUND_CONTEXT);
		assert.equal(result.kind, "delivered", JSON.stringify(result));
	};
	const openCommand = async (label: string) => {
		const modifiers = await browser.evaluate<number>(`navigator.platform.includes('Mac') ? 4 : 2`);
		for (const type of ["keyDown", "keyUp"])
			await browser.call("Input.dispatchKeyEvent", {
				type,
				key: "k",
				code: "KeyK",
				windowsVirtualKeyCode: 75,
				modifiers,
			});
		await browser.wait(`!!document.querySelector('[data-command-menu]')`);
		await browser.call("Input.insertText", { text: label });
		await browser.click(`[data-command-row=${JSON.stringify(label)}]`);
	};
	const chooseAppearance = async (label: "Dark" | "Light" | "System") => {
		await openCommand("Theme");
		await browser.click(`[data-command-row="${label}"]`);
		await browser.wait(`!document.querySelector('[data-command-menu]')`);
		const scheme = label === "System" ? "undefined" : JSON.stringify(label.toLowerCase());
		await browser.wait(`document.documentElement.dataset.colorScheme === ${scheme}`);
	};
	try {
		await page.open("/?app=pi.home.app");
		await browser.wait("document.body.innerText.includes('Coding')");
		await waitForMocha();
		await waitForWindowTint();
		assert.equal(await browser.evaluate("document.documentElement.hasAttribute('data-color-scheme')"), false);
		const mocha = await tokens();
		assert.equal(mocha[foregroundToken], "#cdd6f4");
		assert.equal(mocha[accentToken], "#cba6f7");
		assert.equal(mocha[focusToken], "#cba6f7");
		assert.match(mocha[proseFontToken], /^"Studio Theme Geist"/);
		assert.equal(await browser.evaluate("getComputedStyle(document.body).backgroundColor"), "rgb(30, 30, 46)");
		assert.match(
			await browser.evaluate<string>("getComputedStyle(document.body).fontFamily"),
			/^"Studio Theme Geist"/,
		);
		assert.deepEqual(
			await browser.evaluate(`Promise.all(['Studio Theme Geist', 'Studio Theme Geist Mono'].map(async family => {
				const faces = await document.fonts.load('500 14px "' + family + '"', 'Pi Ł');
				return faces.length === 2 && faces.every(face => face.status === 'loaded');
			}))`),
			[true, true],
		);

		await chooseAppearance("Light");
		await browser.wait(`!${windowTintMeta} && ${firstThemeColor}?.content === '#fcfcfc'`);
		const light = await tokens();
		assert.notEqual(light[canvasToken], mocha[canvasToken]);
		assert.doesNotMatch(light[uiFontToken], /Studio Theme/);
		await chooseAppearance("System");
		await waitForWindowTint();
		await browser.colorScheme("light");
		await browser.wait(`!${windowTintMeta}`);
		assert.deepEqual(await tokens(), light);
		await browser.colorScheme("dark");
		await waitForWindowTint();
		await browser.colorScheme("light");
		await chooseAppearance("Dark");
		await waitForWindowTint();
		assert.deepEqual(await tokens(), mocha);

		// A repeat navigation without a cached CSS response should still ship the theme before first paint.
		await browser.call("Network.enable");
		await browser.call("Network.setCacheDisabled", { cacheDisabled: true });
		await browser.reload();
		await waitForMocha();
		await browser.wait("performance.getEntriesByName('first-paint').length > 0");
		assert.equal(
			await browser.evaluate(`(() => {
				const [link] = ${themeCssLinks};
				const css = link && performance.getEntriesByName(link.href)[0];
				return !!css && css.responseEnd <= performance.getEntriesByName('first-paint')[0].startTime;
			})()`),
			true,
		);
		await browser.call("Network.setCacheDisabled", { cacheDisabled: false });

		await openCommand("Open Primitives gallery");
		await browser.click('[aria-label="Use blue accent"]');
		await browser.wait(`document.querySelector('[data-studio-ui="portal"]')?.dataset.accent === 'blue'`);
		assert.deepEqual(await tokens(), mocha);
		assert.equal(await browser.evaluate(readToken("--mauve")), "");

		// Keep a real, answered Coding session open across the switches. The model and folder are isolated.
		const store = await thingsStore(page.server.host, BACKGROUND_CONTEXT);
		const provider = await testModelProvider(
			page.server,
			{ workspace: store.pi, by: page.as, script: [chatSpecimen] },
			BACKGROUND_CONTEXT,
		);
		const session = await store.makeWorkspace(
			{
				kind: SessionWorkspace.name,
				workspace: store.pi,
				name: "Theme preview",
				input: { location: null, model: { provider, model: "faux-1", thinking: "off" } },
				by: { kind: "person", person: page.as.person },
			},
			BACKGROUND_CONTEXT,
		);
		await page.open(`/w/${store.pi}/${session}?app=pi.coding.app`);
		await browser.type("[data-coding-session] [data-message]", longPrompt);
		await browser.click("[data-coding-session] [data-composer-send]");
		const transcriptCode = `${transcriptFence} pre code`;
		const transcriptRadii = () => browser.evaluate<Record<string, string>>(readTranscriptRadii);
		const scrollLongFence = async () => {
			assert.equal(
				await browser.evaluate(`(() => {
					const scroller = document.querySelector(${JSON.stringify(fenceScroller)});
					scroller.scrollLeft = scroller.scrollWidth;
					const didScroll = scroller.scrollLeft > 0;
					scroller.scrollLeft = 0;
					return didScroll;
				})()`),
				true,
				"A long line can scroll horizontally inside the rounded frame",
			);
		};
		const fileChip = '[data-transcript-answer] [data-mention-type="pi.files.file"][data-chip-kind="mention"]';
		const readFileChipEdge = `getComputedStyle(document.querySelector(${JSON.stringify(fileChip)})).getPropertyValue('--semantic-color-border-edge').trim()`;
		await browser.wait(`document.querySelector('${transcriptCode}')?.textContent.includes('const accents')`);
		await browser.settled("[data-transcript-answer-foot]");
		assert.match(
			await browser.evaluate<string>(`getComputedStyle(document.querySelector('${transcriptCode}')).fontFamily`),
			/Studio Theme Geist Mono/,
		);
		await browser.wait(`document.querySelectorAll(${JSON.stringify(fileChip)}).length >= 2`);
		const mochaRadii = await transcriptRadii();
		assert.equal(mochaRadii.ownBubble, "14px");
		assert.equal(mochaRadii.fence, "14px");
		assert.match(await browser.text(ownBubble), /Use an unbroken line of code/);
		assert.equal(
			await browser.evaluate(
				`getComputedStyle(document.querySelector(${JSON.stringify(transcriptFence)})).overflow`,
			),
			"visible",
			"The frame does not clip copy controls or focus rings",
		);
		await scrollLongFence();
		const copyButton = `document.querySelector(${JSON.stringify(fenceCopy)})`;
		await browser.evaluate(`${copyButton}.focus()`);
		await browser.wait(`${copyButton}.matches(':focus-visible')`);
		await browser.enter();
		await browser.wait(`${copyButton}.dataset.copyState === 'copied'`);
		await browser.evaluate(`${copyButton}.blur()`);
		assert.match(await browser.evaluate<string>(readFileChipEdge), /28%/);
		const chipPoint = await browser.evaluate<{ x: number; y: number }>(`(() => {
			const chip = document.querySelector(${JSON.stringify(fileChip)});
			chip.scrollIntoView({block: 'nearest'});
			const { x, y, width, height } = chip.getBoundingClientRect();
			return { x: x + width / 2, y: y + height / 2 };
		})()`);
		await browser.call("Input.dispatchMouseEvent", { type: "mouseMoved", ...chipPoint });
		await browser.wait(`${readFileChipEdge}.includes('65%')`);
		await browser.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: 2, y: 2 });
		await browser.wait(`${readFileChipEdge}.includes('28%')`);
		await browser.screenshot(".preview/theme-desktop.png");
		const fileChipButton = `document.querySelector(${JSON.stringify(fileChip)}).closest('[data-mention-open]')`;
		await browser.evaluate(`${fileChipButton}.focus()`);
		for (const modifiers of [0, 8]) {
			for (const type of ["keyDown", "keyUp"])
				await browser.call("Input.dispatchKeyEvent", {
					type,
					key: "Tab",
					code: "Tab",
					windowsVirtualKeyCode: 9,
					modifiers,
				});
		}
		assert.equal(await browser.evaluate(`${fileChipButton}.matches(':focus-visible')`), true);
		assert.match(await browser.evaluate<string>(readFileChipEdge), /65%/);

		await chooseAppearance("Light");
		assert.deepEqual(await tokens(), light);
		const lightRadii = await transcriptRadii();
		const lightChipEdge = await browser.evaluate<string>(readFileChipEdge);
		assert.doesNotMatch(lightChipEdge, /28%|65%/);
		await browser.settled("[data-composer-field]");
		await browser.screenshot(".preview/theme-light.png");
		await chooseAppearance("Dark");
		await waitForWindowTint();
		const documentStarted = await browser.evaluate("performance.timeOrigin");
		const sessionLocation = await browser.evaluate("location.href");
		await switchPlugin("studio.theme", false);
		await browser.wait(`(${themeCssLinks}).length === 0`);
		await browser.wait(`!${windowTintMeta} && ${firstThemeColor}?.content === '#1b1b1b'`);
		assert.doesNotMatch(await browser.evaluate<string>(readFileChipEdge), /28%|65%/);
		const nativeDark = await tokens();
		assert.notEqual(nativeDark[canvasToken], mocha[canvasToken]);
		assert.equal(await browser.evaluate(readToken("--studio-mocha-base")), "");
		assert.doesNotMatch(nativeDark[codeFontToken], /Studio Theme/);
		const nativeRadii = await transcriptRadii();
		assert.notEqual(nativeRadii.ownBubble, mochaRadii.ownBubble);
		assert.notEqual(nativeRadii.fence, mochaRadii.fence);
		assert.deepEqual({ ...mochaRadii, ownBubble: nativeRadii.ownBubble, fence: nativeRadii.fence }, nativeRadii);
		await browser.screenshot(".preview/theme-transcript-native-desktop.png");
		await chooseAppearance("Light");
		assert.deepEqual(await tokens(), light);
		assert.deepEqual(await transcriptRadii(), lightRadii);
		assert.equal(await browser.evaluate(readFileChipEdge), lightChipEdge);
		await chooseAppearance("Dark");
		assert.deepEqual(await tokens(), nativeDark);

		await switchPlugin("studio.primitives", false);
		await switchPlugin("studio.theme", true);
		await waitForMocha();
		await waitForWindowTint();
		assert.deepEqual(await tokens(), mocha);
		assert.equal(await browser.evaluate(`(${themeCssLinks}).length`), 1);
		assert.equal(await browser.evaluate("performance.timeOrigin"), documentStarted);
		assert.equal(await browser.evaluate("location.href"), sessionLocation);
		await browser.size(PHONE);
		await browser.wait(`document.querySelector(${JSON.stringify(transcriptCode)})?.checkVisibility()`);
		await browser.wait(`!!document.querySelector(${JSON.stringify(fileChip)})`);
		const phoneRadii = await transcriptRadii();
		assert.equal(phoneRadii.ownBubble, mochaRadii.ownBubble);
		assert.equal(phoneRadii.fence, mochaRadii.fence);
		await scrollLongFence();
		await browser.evaluate(`document.querySelector(${JSON.stringify(fileChip)}).scrollIntoView({block:'center'})`);
		await browser.screenshot(".preview/theme-phone.png");
		await browser.swipe(195, 175, 195, 580);
		await browser.settled(ownBubble);
		await browser.screenshot(".preview/theme-transcript-phone-bubble.png");
		assert.deepEqual(browser.errors, []);
		assert.deepEqual(page.server.errors, []);
	} finally {
		await page.close(BACKGROUND_CONTEXT);
	}
});
