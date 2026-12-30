import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { basename, join } from "node:path";
import { it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT } from "@earendil-works/pi-roam/v1";
import { ServerRuntime } from "@earendil-works/pi-roam/v1/server";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	callAnswer,
	type OpenedPage,
	openPage,
	owner,
	PHONE,
	TEST_MODEL_PROVIDER,
	testModelProvider,
	thingsStore,
} from "@earendil-works/pi-roam/v1/testing";

const ctx = BACKGROUND_CONTEXT;
const desktop = { width: 1240, height: 840, phone: false };
const utility = "[data-studio-composer-utility]";
const field = "[data-composer-field]";
const prompt = `${field} [data-message]`;
const attach = `${field} [data-composer-attach]`;
const send = `${field} [data-composer-send]`;
const stop = `${field} [data-composer-stop]`;
const picker = "[data-composer-footer] [data-providers-model-trigger]";
const modelName = `${picker} [data-providers-name]`;
const reasoning = "[data-composer-footer] [data-providers-thinking]";
const location = "[data-composer-footer] [data-sessions-location]";
const context = '[data-figure="context"]';
const cache = '[data-figure="cache"]';
const cost = '[data-figure="cost"]';
const invite = "[data-coding-here-share]";
const attachmentChip = `${prompt} [data-mention-type="pi.files.file"]`;
const answer = [
	"The first pass keeps the writing surface quiet and the actions where you expect them.",
	"\n\n- Keep the field open and let it grow as the draft grows.",
	"\n- Give Send a clear accent; keep the utility strip secondary.",
	"\n- Keep the current context and cost one click away.",
].join("");
const draft = "Can you also check the compact layout?";
const secondLine = "Keep the same shortcuts and focus behavior.";
const element = (selector: string) => `document.querySelector(${JSON.stringify(selector)})`;

const openStudioComposerPage = (ownServer: string) =>
	openPage(
		{
			plugins: [TEST_MODEL_PROVIDER],
			as: async (server, context) => {
				await mkdir(server.userRoot, { recursive: true });
				await symlink(fileURLToPath(new URL("..", import.meta.url)), join(server.userRoot, "studio"), "dir");
				await server.apply(context);
				assert.deepEqual(server.errors, []);
				return owner(server, context);
			},
			viewport: desktop,
			colorScheme: "dark",
			ownServer,
		},
		ctx,
	);

const switchStudioComposer = async (page: OpenedPage, on: boolean) => {
	const { plugins } = (await page.server.host.registry(ServerRuntime, ctx)).value;
	const result = await plugins.change({ kind: "switch", request: { plugins: ["studio.composer"], on } }, ctx);
	assert.equal(result.kind, "delivered", JSON.stringify(result));
};

it("restyles a real composer and preserves its native editing, controls and live restoration", async () => {
	const files = await mkdtemp(join(tmpdir(), "studio-composer-"));
	const upload = join(files, "review-notes.txt");
	await writeFile(upload, "This file belongs to the isolated composer test.\n");
	try {
		const page = await openStudioComposerPage("checks the Studio session composer on an isolated Pi");
		const { browser } = page;
		const visible = (selector: string) => browser.wait(`${element(selector)}?.checkVisibility()`);
		const focused = (selector: string) => browser.wait(`document.activeElement === ${element(selector)}`);
		const expectActionInsets = async (
			action: typeof send | typeof stop,
			bottom = { min: 10, max: Infinity },
			side = 6,
		) => {
			const [frame, left, right] = await Promise.all([browser.box(field), browser.box(attach), browser.box(action)]);
			assert.ok(left.x - frame.x >= side, "Attach is inset from the left frame edge");
			assert.ok(
				frame.x + frame.width - (right.x + right.width) >= side,
				"Send or Stop is inset from the right edge",
			);
			for (const button of [left, right]) {
				const gap = frame.y + frame.height - (button.y + button.height);
				assert.ok(gap >= bottom.min && gap <= bottom.max, `Action bottom gap: ${gap}px`);
			}
		};
		const expectBalancedActionGlyphs = async ({
			plusWidth,
			arrowWidth,
		}: {
			plusWidth: number;
			arrowWidth: number;
		}) => {
			const [plus, arrow] = await Promise.all([browser.box(`${attach} svg path`), browser.box(`${send} svg path`)]);
			assert.ok(Math.abs(plus.width - plusWidth) <= 0.5, `Visible plus: ${plus.width}px`);
			assert.ok(Math.abs(arrow.width - arrowWidth) <= 0.5, `Visible Send arrow: ${arrow.width}px`);
			assert.ok(Math.abs(plus.y + plus.height / 2 - (arrow.y + arrow.height / 2)) <= 1);
			return plus;
		};
		const expectPickersInside = async (action: typeof send | typeof stop) => {
			const [frame, plus, trailing] = await Promise.all([
				browser.box(field),
				browser.box(attach),
				browser.box(action),
			]);
			for (const selector of [picker, reasoning]) {
				const rect = await browser.box(selector);
				assert.ok(
					rect.x >= plus.x + plus.width && rect.x + rect.width <= trailing.x,
					`${selector} is between the actions`,
				);
				assert.ok(
					rect.y >= plus.y && rect.y + rect.height <= frame.y + frame.height,
					`${selector} is in the toolbar`,
				);
			}
		};
		const expectInviteBelow = async () => {
			await visible(invite);
			const [frame, share, where] = await Promise.all([
				browser.box(field),
				browser.box(invite),
				browser.box(location),
			]);
			assert.ok(share.y >= frame.y + frame.height, `Invite is below the frame (invite y: ${share.y}px)`);
			assert.ok(
				share.x < frame.x + frame.width / 3 && share.x + share.width <= where.x,
				"Invite is at the left of the strip",
			);
		};
		const style = (selector: string, property: string, pseudo: string | null = null) =>
			browser.evaluate<string>(
				`getComputedStyle(${element(selector)}, ${JSON.stringify(pseudo)}).getPropertyValue(${JSON.stringify(property)}).trim()`,
			);
		const renderedTextColor = (selector: string, pseudo: string | null = null) =>
			browser.evaluate<number[]>(`(() => {
				const pixel = new OffscreenCanvas(1, 1).getContext('2d');
				pixel.fillStyle = getComputedStyle(${element(selector)}, ${JSON.stringify(pseudo)}).color;
				pixel.fillRect(0, 0, 1, 1);
				return [...pixel.getImageData(0, 0, 1, 1).data];
			})()`);
		const key = async (key: string, code: string, windowsVirtualKeyCode: number, modifiers = 0) => {
			for (const type of ["keyDown", "keyUp"])
				await browser.call("Input.dispatchKeyEvent", {
					type,
					key,
					code,
					windowsVirtualKeyCode,
					modifiers,
					text: key === "Enter" && type === "keyDown" ? "\r" : undefined,
				});
		};
		try {
			const store = await thingsStore(page.server.host, ctx);
			const provider = await testModelProvider(
				page.server,
				{
					workspace: store.pi,
					by: page.as,
					name: "Preview",
					script: [answer, callAnswer("bash", { command: "sleep 30" }), "Finished."],
				},
				ctx,
			);
			const session = await store.makeWorkspace(
				{
					kind: SessionWorkspace.name,
					workspace: store.pi,
					name: "Composer preview",
					input: { location: null, model: { provider, model: "faux-thinking", thinking: "low" } },
					by: { kind: "person", person: page.as.person },
				},
				ctx,
			);
			await page.open(`/w/${store.pi}/${session}?app=pi.coding.app`);
			await visible(utility);
			await focused(prompt);
			assert.equal(await browser.evaluate(`${element(prompt)}.isContentEditable`), true);
			await visible(attach);
			assert.equal(await style(attach, "--semantic-color-background-fill-ghost-neutral"), "transparent");
			assert.deepEqual(await renderedTextColor(prompt, "::before"), [137, 143, 168, 255]);
			const restingAttachColor = await renderedTextColor(attach);
			assert.deepEqual(restingAttachColor, [152, 159, 185, 255]);
			await visible(picker);
			await visible(reasoning);
			assert.equal(await style(modelName, "font-weight"), "400");
			assert.deepEqual(await renderedTextColor(modelName), [168, 195, 247, 255]);
			assert.equal(await style(reasoning, "text-transform"), "capitalize");
			assert.deepEqual(await renderedTextColor(reasoning), [150, 156, 182, 255]);
			assert.match(await style(field, "border-top-color"), /\/ 0\.18\)$/);
			await visible(location);
			const nativePage = await browser.evaluate("performance.timeOrigin");
			const studioRadius = await style(field, "border-radius");
			assert.equal(await browser.evaluate(`${element(send)}.disabled`), true);
			assert.equal(await style(send, "--semantic-color-background-fill-ghost-information"), "#45475a");
			await key("Tab", "Tab", 9);
			await focused(attach);
			assert.equal(await browser.evaluate(`${element(attach)}.matches(':focus-visible')`), true);
			assert.notDeepEqual(await renderedTextColor(attach), restingAttachColor);
			await key("Tab", "Tab", 9, 8); // Shift+Tab
			await focused(prompt);
			await browser.click(location);
			await visible("[data-command-menu]");
			await browser.escape();
			await browser.click(prompt); // Move off the location tooltip before pressing the nearby model trigger.
			await browser.click(picker);
			await visible('[data-providers-model="faux-thinking"]');
			await browser.escape();
			await focused(prompt);
			await browser.click(reasoning);
			await visible("[data-providers-levels]");
			await browser.escape();
			await focused(prompt);
			await browser.type(prompt, "What should we keep in the first pass?");
			await browser.enter();
			await browser.wait(
				`document.querySelector('[data-transcript-answer]')?.textContent.includes('first pass keeps')`,
			);
			await visible("[data-transcript-quote]");
			await browser.click("[data-transcript-quote]");
			await focused(prompt);
			assert.match(await browser.text(prompt), /first pass keeps|Quoted response/);
			const clearDraft = async () => {
				await browser.evaluate(`getSelection().selectAllChildren(${element(prompt)})`);
				await key("Backspace", "Backspace", 8);
				await browser.wait(`${element(prompt)}?.hasAttribute('data-empty')`);
			};
			await clearDraft();
			await browser.type(prompt, "@");
			await visible("[data-suggestions] [role=option]");
			await browser.escape();
			await focused(prompt);
			await clearDraft();

			// Use CDP to supply a local file to Pi's existing chooser input (not a Studio upload path).
			const { root } = (await browser.call("DOM.getDocument")) as { root: { nodeId: number } };
			const { nodeId } = (await browser.call("DOM.querySelector", {
				nodeId: root.nodeId,
				selector: `${field} input[type=file]`,
			})) as { nodeId: number };
			assert.notEqual(nodeId, 0);
			await browser.call("DOM.setFileInputFiles", { nodeId, files: [upload] });
			await visible(attachmentChip);
			assert.match(await browser.text(attachmentChip), /review-notes\.txt/);
			await browser.evaluate(`${element(prompt)}.focus()`);
			await clearDraft();

			await browser.type(prompt, "Check the queue and stop controls.");
			await browser.enter();
			await visible(stop);
			await expectActionInsets(stop);
			await expectPickersInside(stop);
			assert.equal(await style(stop, "--semantic-color-icon-information"), "#f38ba8");
			await browser.screenshot(".preview/composer-stop.png");
			await browser.type(prompt, "Queued follow-up");
			await key("Enter", "Enter", 13, 1); // Alt+Enter
			await browser.wait(`${element(prompt)}?.hasAttribute('data-empty')`);
			await browser.wait(
				`document.body.innerText.includes('Queued follow-up') && document.body.innerText.includes('Queued')`,
			);
			await browser.escape();
			await browser.wait(`!${element(stop)}`);
			await browser.wait(`${element(prompt)}?.textContent.includes('Queued follow-up')`);
			await clearDraft();

			const emptyHeight = (await browser.box(field)).height;
			await browser.screenshot(".preview/composer-desktop-empty.png");
			await browser.type(prompt, draft);
			await key("Enter", "Enter", 13, 8); // Shift+Enter
			await browser.call("Input.insertText", { text: secondLine });
			await browser.wait(`${element(prompt)}?.innerText.includes(${JSON.stringify(`${draft}\n${secondLine}`)})`);
			assert.ok((await browser.box(field)).height > emptyHeight);
			assert.equal(await style(send, "--semantic-color-background-fill-ghost-information"), "#cba6f7");
			await expectActionInsets(send);
			const desktopPlus = await expectBalancedActionGlyphs({ plusWidth: 13, arrowWidth: 12 });
			const desktopTextX =
				(await browser.box(prompt)).x + Number.parseFloat(await style(prompt, "padding-inline-start"));
			assert.ok(Math.abs(desktopPlus.x - desktopTextX) <= 2, "Desktop Plus aligns with the prompt text");
			await expectPickersInside(send);
			const [desktopReasoning, desktopSend, desktopField, transcript] = await Promise.all([
				browser.box(reasoning),
				browser.box(send),
				browser.box(field),
				browser.box("[data-transcript-scroller]"),
			]);
			assert.ok(desktopSend.x - (desktopReasoning.x + desktopReasoning.width) <= 6, "The pickers sit beside Send");
			assert.ok(
				desktopField.y - (transcript.y + transcript.height) >= 16,
				"The dock separates the field from the list",
			);
			await expectInviteBelow();
			await browser.screenshot(".preview/composer-desktop.png");
			await browser.click(context);
			await browser.settled('[data-figure-detail="context"]');
			assert.match(await browser.evaluate<string>(`${element(context)}.ariaLabel`), /of 128,000 tokens used/);
			await browser.screenshot(".preview/composer-context.png");
			await browser.escape();
			await browser.click(cost);
			await visible('[data-figure-detail="cost"]');
			await browser.escape();

			await switchStudioComposer(page, false);
			await browser.wait(`!${element(utility)}`);
			await browser.wait(`getComputedStyle(${element(field)}).borderRadius !== ${JSON.stringify(studioRadius)}`);
			assert.match(await browser.text(prompt), /compact layout/);
			assert.equal(await browser.evaluate("performance.timeOrigin"), nativePage);
			assert.equal(await browser.evaluate(`${element(prompt)}.isContentEditable`), true);
			await visible(picker);
			const nativeFrame = await browser.box(field);
			assert.ok((await browser.box(picker)).y >= nativeFrame.y + nativeFrame.height);
			assert.ok((await browser.box(invite)).y < nativeFrame.y);
			await browser.call("Input.dispatchMouseEvent", { type: "mouseMoved", x: 2, y: 2 });
			await browser.screenshot(".preview/composer-native.png");
			await switchStudioComposer(page, true);
			await visible(utility);
			await browser.size({ ...PHONE, width: 360 });
			await browser.wait("matchMedia('(pointer: coarse)').matches && innerWidth === 360");
			for (const selector of [attach, send, picker, reasoning, location, context, cost]) {
				await visible(selector);
				const rect = await browser.box(selector);
				assert.ok(rect.x >= 0 && rect.x + rect.width <= 360, `${selector} fits in the phone viewport`);
				if (selector === attach || selector === send) assert.ok(rect.width >= 48 && rect.height >= 48);
			}
			await expectActionInsets(send, { min: 5, max: 8 });
			await expectPickersInside(send);
			assert.equal(await style(modelName, "font-weight"), "600");
			const [modelButton, reasoningButton] = await Promise.all([browser.box(picker), browser.box(reasoning)]);
			const labelGap =
				reasoningButton.x -
				(modelButton.x + modelButton.width) +
				Number.parseFloat(await style(picker, "padding-inline-end")) +
				Number.parseFloat(await style(picker, "border-inline-end-width")) +
				Number.parseFloat(await style(reasoning, "padding-inline-start")) +
				Number.parseFloat(await style(reasoning, "border-inline-start-width"));
			assert.ok(labelGap > 0 && labelGap <= 5, `Model-to-reasoning word space: ${labelGap}px`);
			await expectInviteBelow();
			for (const selector of [cache, ".studio-composer-divider"]) {
				assert.equal(await browser.evaluate(`${element(selector)}.checkVisibility()`), false);
			}
			await browser.screenshot(".preview/composer-phone.png");
			await browser.click(context);
			await visible('[data-figure-detail="context"]');
			assert.match(await browser.text('[data-figure-detail="context"]'), /Cache hit rate/);
			await browser.escape();
			await browser.reload();
			await visible(utility);
			assert.match(await browser.text(prompt), /compact layout/);
			assert.equal(await style(field, "display"), "flex", "An unfocused draft stays expanded");

			await browser.click(prompt);
			await clearDraft();
			assert.equal(await style(field, "display"), "flex", "An empty, focused prompt stays expanded");
			await browser.settled(field);
			const expandedHeight = (await browser.box(field)).height;
			await browser.evaluate(`(() => {
				const surface = ${element(field)};
				window.studioTestComposerResizeFrames = [];
				surface.addEventListener('transitionrun', (event) => {
					if (event.target !== surface || !['height', 'block-size'].includes(event.propertyName)) return;
					const frames = [];
					window.studioTestComposerResizeFrames.push(frames);
					const sample = () => {
						frames.push(surface.offsetHeight);
						if (surface.getAnimations().some((animation) => animation.transitionProperty === event.propertyName)) {
							requestAnimationFrame(sample);
						}
					};
					requestAnimationFrame(sample);
				});
			})()`);
			await browser.evaluate(`${element(prompt)}.blur()`);
			await browser.wait(`getComputedStyle(${element(field)}).display === 'grid'`);
			await browser.settled(field);
			for (const selector of [invite, location, context, cost]) await visible(selector);
			assert.equal(
				await browser.evaluate(`${element(picker)}.checkVisibility()`),
				false,
				"The idle pill keeps just its two actions",
			);
			await expectInviteBelow();
			await browser.click(invite);
			await browser.wait(`document.body.innerText.includes('Share by link')`);
			await browser.back();
			await visible(invite);
			await expectActionInsets(send, { min: 5, max: 8 });
			const [pill, plus, text, submit] = await Promise.all([
				browser.box(field),
				browser.box(attach),
				browser.box(prompt),
				browser.box(send),
			]);
			assert.equal(plus.y, submit.y, "Both actions share the pill's single row");
			assert.ok(plus.x + plus.width <= text.x && text.x + text.width <= submit.x);
			assert.equal(await style(prompt, "text-align"), "start");
			assert.deepEqual(await renderedTextColor(prompt, "::before"), [166, 173, 200, 255]);
			const placeholderInset = Number.parseFloat(await style(prompt, "inset-inline-start", "::before"));
			const placeholderGap = text.x + placeholderInset - (plus.x + plus.width);
			assert.ok(placeholderGap >= 0 && placeholderGap <= 4, `Placeholder gap after Attach: ${placeholderGap}px`);
			assert.ok(plus.width >= 48 && plus.height >= 48 && submit.width >= 48 && submit.height >= 48);
			assert.equal(await browser.evaluate(`${element(send)}.disabled`), true);
			assert.equal(await style(send, "--semantic-color-background-fill-ghost-information"), "#45475a");
			await browser.screenshot(".preview/composer-phone-pill.png");

			// A tap in the pill expands the existing editor in place, rather than opening a second input.
			await browser.evaluate(`void (window.studioTestPhonePrompt = ${element(prompt)})`);
			await browser.call("Input.dispatchTouchEvent", {
				type: "touchStart",
				touchPoints: [{ x: text.x + text.width / 2, y: text.y + text.height / 2 }],
			});
			await browser.call("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
			await focused(prompt);
			await browser.settled(field);
			assert.equal(await browser.evaluate(`${element(prompt)} === window.studioTestPhonePrompt`), true);
			assert.ok((await browser.box(field)).height > pill.height);
			const resizeFrames = await browser.evaluate<number[][]>("window.studioTestComposerResizeFrames");
			assert.equal(resizeFrames.length, 2, "The phone field transitions on both collapse and expansion");
			for (const frames of resizeFrames) {
				assert.ok(
					frames.some((height) => pill.height < height && height < expandedHeight),
					`Composer rendered intermediate heights between ${pill.height} and ${expandedHeight}: ${frames}`,
				);
			}
			assert.equal(await style(prompt, "caret-color"), "rgb(203, 166, 247)");
			const [expandedPrompt, attachGlyph] = await Promise.all([
				browser.box(prompt),
				expectBalancedActionGlyphs({ plusWidth: 18, arrowWidth: 14.4 }),
			]);
			const expandedPlaceholderInset = Number.parseFloat(await style(prompt, "inset-inline-start", "::before"));
			const expandedPlaceholderX = expandedPrompt.x + expandedPlaceholderInset;
			assert.ok(
				Math.abs(attachGlyph.x - expandedPlaceholderX) <= 2,
				`Attach glyph starts at ${attachGlyph.x}px; the expanded placeholder starts at ${expandedPlaceholderX}px`,
			);
			await expectPickersInside(send);
			await browser.screenshot(".preview/composer-phone-focused.png");
			await browser.size({ ...PHONE, width: 360, height: PHONE.height - 280 });
			await browser.wait(`document.querySelector('[data-composer][data-keyboard-up]') !== null`);
			await expectPickersInside(send);
			for (const selector of [invite, location, context, cost]) {
				assert.equal(await browser.evaluate(`${element(selector)}.checkVisibility()`), false);
			}
			await browser.type(prompt, draft);
			await key("Enter", "Enter", 13); // On touch, Return still inserts a line.
			await browser.call("Input.insertText", { text: secondLine });
			await browser.wait(`${element(prompt)}?.innerText.includes(${JSON.stringify(`${draft}\n${secondLine}`)})`);
			assert.equal(await style(send, "--semantic-color-background-fill-ghost-information"), "#cba6f7");
			await browser.settled(field);
			await browser.screenshot(".preview/composer-phone-keyboard-layout.png");
			const phonePicker = await browser.box(picker);
			await browser.call("Input.dispatchTouchEvent", {
				type: "touchStart",
				touchPoints: [{ x: phonePicker.x + phonePicker.width / 2, y: phonePicker.y + phonePicker.height / 2 }],
			});
			await browser.call("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
			await visible('[data-providers-model="faux-thinking"]');
			await browser.escape();
			await browser.wait(`!${element('[data-providers-model="faux-thinking"]')}?.checkVisibility()`);
			await browser.size({ ...PHONE, width: 360 });
			await browser.call("Emulation.setEmulatedMedia", {
				features: [
					{ name: "prefers-reduced-motion", value: "reduce" },
					{ name: "prefers-color-scheme", value: "dark" },
				],
			});
			await browser.evaluate(`${element(prompt)}.focus()`);
			await clearDraft();
			await browser.evaluate(`${element(prompt)}.blur()`);
			await browser.wait(`getComputedStyle(${element(field)}).display === 'grid'`);
			assert.doesNotMatch(await style(field, "transition-property"), /block-size|height/);
			await browser.evaluate(`${element(prompt)}.focus()`);
			assert.equal(await style(field, "display"), "flex");
			assert.equal(await browser.evaluate("window.studioTestComposerResizeFrames.length"), resizeFrames.length);
			assert.deepEqual(browser.errors, []);
			assert.deepEqual(page.server.errors, []);
		} finally {
			await page.close(ctx);
		}
	} finally {
		await rm(files, { recursive: true, force: true });
	}
});

it("shares composer styling with New Chat and keeps Pi's first-send choices", async () => {
	const folder = await mkdtemp(join(tmpdir(), "studio-composer-start-"));
	try {
		const page = await openStudioComposerPage("checks New Chat and first send on an isolated Pi");
		const { browser } = page;
		const start = "[data-coding-start-composer]";
		const where = `${start} [data-coding-where]`;
		const firstMessage = "Start in the selected folder";
		const visible = (selector: string) => browser.wait(`${element(selector)}?.checkVisibility()`);
		const style = (selector: string, property: string, pseudo: string | null = null) =>
			browser.evaluate<string>(
				`getComputedStyle(${element(selector)}, ${JSON.stringify(pseudo)}).getPropertyValue(${JSON.stringify(property)}).trim()`,
			);
		const expectInCardPickers = async () => {
			await visible(reasoning);
			const [card, model, level, submit] = await Promise.all([
				browser.box(field),
				browser.box(picker),
				browser.box(reasoning),
				browser.box(send),
			]);
			assert.ok(model.y >= card.y && level.y + level.height <= card.y + card.height, "Pickers are inside the card");
			assert.ok(model.x + model.width <= level.x && level.x + level.width <= submit.x);
			return submit.x - (level.x + level.width);
		};
		try {
			const store = await thingsStore(page.server.host, ctx);
			await testModelProvider(page.server, { workspace: store.pi, by: page.as, name: "Preview" }, ctx);
			await page.open(`/w/${store.pi}?app=pi.coding.app`);
			await visible(where);
			await visible(picker);
			assert.ok((await browser.box(where)).y < (await browser.box(field)).y, "Work in stays above the card");
			assert.equal(await browser.evaluate(`!${element(utility)} && !${element(invite)}`), true);
			const startRadius = await style(field, "border-radius");
			const startPlaceholder = await style(prompt, "color", "::before");
			await switchStudioComposer(page, false);
			await browser.wait(`getComputedStyle(${element(field)}).borderRadius !== ${JSON.stringify(startRadius)}`);
			const nativeCard = await browser.box(field);
			assert.ok((await browser.box(picker)).y >= nativeCard.y + nativeCard.height);
			await switchStudioComposer(page, true);
			await browser.wait(`getComputedStyle(${element(field)}).borderRadius === ${JSON.stringify(startRadius)}`);
			await browser.click(picker);
			await browser.click('[data-providers-model="faux-thinking"]');
			await browser.click(reasoning);
			await browser.click('[data-providers-level="high"]');
			await browser.wait(`${element(reasoning)}?.textContent.includes('high')`);
			assert.ok((await expectInCardPickers()) <= 6, "New Chat pickers sit beside Send on desktop");
			await browser.screenshot(".preview/composer-new-chat-desktop.png");

			await browser.size({ ...PHONE, width: 240 });
			await browser.wait("innerWidth === 240");
			await browser.evaluate(`document.activeElement.blur()`);
			await browser.settled(field);
			await visible(picker);
			const narrowCard = await browser.box(field);
			assert.ok(
				(await browser.box(picker)).y >= narrowCard.y + narrowCard.height,
				"Pickers fall back below a very narrow card",
			);

			await browser.size({ ...PHONE, width: 360 });
			await browser.wait("matchMedia('(pointer: coarse)').matches && innerWidth === 360");
			await browser.evaluate(`document.activeElement.blur()`);
			await browser.wait(`getComputedStyle(${element(field)}).display === 'grid'`);
			await browser.settled(field);
			assert.equal(await browser.evaluate(`${element(picker)}.checkVisibility()`), false);
			const pill = await browser.box(field);
			await browser.screenshot(".preview/composer-new-chat-phone-pill.png");
			const text = await browser.box(prompt);
			await browser.call("Input.dispatchTouchEvent", {
				type: "touchStart",
				touchPoints: [{ x: text.x + text.width / 2, y: text.y + text.height / 2 }],
			});
			await browser.call("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
			await browser.wait(`document.activeElement === ${element(prompt)}`);
			await browser.settled(field);
			assert.ok((await browser.box(field)).height > pill.height);
			await expectInCardPickers();
			await browser.screenshot(".preview/composer-new-chat-phone-focused.png");
			await browser.size({ ...PHONE, width: 360, height: PHONE.height - 280 });
			await browser.wait(`document.querySelector('[data-composer][data-keyboard-up]') !== null`);
			await expectInCardPickers();

			await browser.size(desktop);
			await browser.click(where);
			await browser.click('[data-command-row="No project"]');
			await browser.type("[data-command-menu] input", folder);
			await browser.click(`[data-command-row=${JSON.stringify(`Use ${folder}`)}]`);
			const folderName = basename(folder);
			await browser.wait(`${element(where)}?.textContent.includes(${JSON.stringify(folderName)})`);
			await browser.type(prompt, firstMessage);
			await browser.click(send);
			await visible(utility);
			await browser.wait(
				`${element("[data-transcript-user]")}?.textContent.includes(${JSON.stringify(firstMessage)})`,
			);
			await browser.wait(`${element(reasoning)}?.textContent.includes('high')`);
			assert.equal(await browser.text(modelName), "faux-thinking");
			assert.equal(await style(field, "border-radius"), startRadius);
			assert.equal(await style(prompt, "color", "::before"), startPlaceholder);
			await browser.click(location);
			await browser.wait(`Array.from(document.querySelectorAll('[data-command-menu] [data-command-row]')).some(row =>
				row.querySelector('[data-command-label]')?.textContent.endsWith(${JSON.stringify(folderName)}) &&
				row.querySelector('[data-command-hint]')?.textContent === 'Current')`);
			assert.deepEqual(browser.errors, []);
			assert.deepEqual(page.server.errors, []);
		} finally {
			await page.close(ctx);
		}
	} finally {
		await rm(folder, { recursive: true, force: true });
	}
});
