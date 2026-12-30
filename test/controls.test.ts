import assert from "node:assert/strict";
import { mkdir, symlink } from "node:fs/promises";
import { join } from "node:path";
import { it } from "node:test";
import { fileURLToPath } from "node:url";
import { BACKGROUND_CONTEXT, QUERY_MAX } from "@earendil-works/pi-roam/v1";
import { ServerRuntime } from "@earendil-works/pi-roam/v1/server";
import { type OpenPageOptions, openPage, owner, PHONE } from "@earendil-works/pi-roam/v1/testing";

const fixture = "/?app=test.controls-fixture.specimen";
const element = (selector: string) => `document.querySelector(${JSON.stringify(selector)})`;
const switchInput = "[data-fixture-switch] input";
const nativeSwitch = '[role="switch"][data-fixture-switch], [data-fixture-switch] [role="switch"]';
const toggleVisual = "[data-fixture-switch][data-slot=switch]";
const selectTrigger = "[data-fixture-pick] [data-slot=select-trigger]";
const dropdownTrigger = "[data-fixture-dropdown] [data-slot=select-trigger]";
const confirmSheet = "[data-fixture-confirm-sheet]";
const clearSearch = '[aria-label="Clear filter"]';
const pluginsPage = "/?app=pi.chrome.plugins";
const updateSetting = "[data-chrome-plugins-automatic]";
const studioUpdateSwitch = `${updateSetting}[data-slot=switch]`;
const nativeUpdateSwitch = `${updateSetting}[role=switch], ${updateSetting} [role=switch]`;
const pluginRow = (name: string) => `li:has(a[href*="/-/plugin/${name}"])`;
const canvasColor = `getComputedStyle(document.documentElement).getPropertyValue('--semantic-color-background-canvas').trim()`;
const narrowPhone = { ...PHONE, width: 360 };

// Test plugins passed to openPage are required. Load Studio as switchable user plugins, as on a real Pi.
const studioOwner: Exclude<OpenPageOptions["as"], { readonly kind: "person" }> = async (server, ctx) => {
	await mkdir(server.userRoot, { recursive: true });
	await symlink(fileURLToPath(new URL("..", import.meta.url)), join(server.userRoot, "studio"), "dir");
	await server.apply(ctx);
	assert.deepEqual(server.errors, []);
	return owner(server, ctx);
};

it("keeps Pi's shared control contracts and restores native controls live", async () => {
	const page = await openPage(
		{
			plugins: ["test/controls-fixture"],
			as: studioOwner,
			viewport: { width: 1240, height: 960, phone: false },
			colorScheme: "dark",
			ownServer: "switches Studio Controls and Theme in an open tab",
		},
		BACKGROUND_CONTEXT,
	);
	const { browser } = page;
	const visible = (selector: string) =>
		browser.wait(`${element(selector)}?.checkVisibility({visibilityProperty:true,opacityProperty:true})`);
	const closed = (selector: string) => browser.wait(`!${element(selector)}`);
	const focused = (selector: string) => browser.wait(`document.activeElement === ${element(selector)}`);
	const key = async (key: string, code: string, windowsVirtualKeyCode: number) => {
		for (const type of ["keyDown", "keyUp"])
			await browser.call("Input.dispatchKeyEvent", { type, key, code, windowsVirtualKeyCode });
	};
	const switchPlugin = async (name: "studio.controls" | "studio.theme", on: boolean) => {
		const { plugins } = (await page.server.host.registry(ServerRuntime, BACKGROUND_CONTEXT)).value;
		const result = await plugins.change({ kind: "switch", request: { plugins: [name], on } }, BACKGROUND_CONTEXT);
		assert.equal(result.kind, "delivered", JSON.stringify(result));
	};
	try {
		// Write a real Pi setting before exercising the contract fixture.
		await page.open(pluginsPage);
		await visible(studioUpdateSwitch);
		const updateInput = element(`${studioUpdateSwitch} input`);
		assert.equal(await browser.evaluate(`${updateInput}.checked`), true);
		await browser.click(studioUpdateSwitch);
		await browser.wait(`!${updateInput}.checked && !${updateInput}.disabled`);
		await browser.screenshot(".preview/controls-plugins.png");
		// Pi's own dependency confirmation uses both the sheet and checkbox tokens.
		await browser.click(`${pluginRow("studio.primitives")} [data-slot=switch]`);
		await visible("[data-chrome-plugins-also] [data-chrome-plugins-also-row][data-slot=checkbox]");
		await browser.click("[data-things-confirm-cancel]");
		await closed("[data-chrome-plugins-also]");

		await page.open(fixture);
		await visible(toggleVisual);
		await focused("[data-fixture-search]");
		assert.equal(await browser.evaluate(canvasColor), "#1e1e2e");
		assert.equal(await browser.evaluate(`${element("[data-fixture-search]")}.maxLength`), QUERY_MAX);
		await browser.type("[data-fixture-search]", "test");
		await visible(clearSearch);
		await browser.escape();
		await closed(clearSearch);
		await focused("[data-fixture-search]");
		await browser.type("[data-fixture-search]", "more");
		await browser.click(clearSearch);
		await closed(clearSearch);
		await focused("[data-fixture-search]");

		const switchLabel = await browser.evaluate<string>(`'label[for=' + CSS.escape(${element(switchInput)}.id) + ']'`);
		assert.equal(await browser.evaluate(`${element(switchInput)}.getAttribute('role')`), "switch");
		assert.equal(
			await browser.evaluate(
				`document.getElementById(${element(switchInput)}.getAttribute('aria-describedby')).textContent`,
			),
			"Show a preview for this workspace",
		);
		await browser.click(switchLabel);
		await browser.wait(`${element(switchInput)}.checked`);
		await browser.click("[data-fixture-more]");
		assert.equal(await browser.text("[data-fixture-more-count]"), "1");
		assert.equal(await browser.evaluate(`${element(switchInput)}.checked`), true);
		await browser.evaluate(`${element(switchInput)}.focus()`);
		await key(" ", "Space", 32);
		await browser.wait(`!${element(switchInput)}.checked`);
		await browser.click("[data-fixture-linked]");
		await browser.wait(`${element("[data-fixture-linked] input")}.checked`);
		assert.match(await browser.evaluate<string>("location.href"), /test.controls-fixture/);
		await browser.click("[data-fixture-check]");
		assert.equal(await browser.evaluate(`${element("[data-fixture-check] input")}.checked`), true);
		assert.equal(await browser.evaluate(`${element("[data-fixture-locked] input")}.disabled`), true);

		assert.equal(await browser.evaluate(`${element("[data-fixture-input]")}.type`), "password");
		await browser.type("[data-fixture-input]", "fixture-value");
		await browser.enter();
		await visible("[data-error-line][role=alert]");
		await browser.click("[data-fixture-show]");
		assert.equal(await browser.evaluate(`${element("[data-fixture-input]")}.type`), "text");
		assert.equal(await browser.evaluate(`${element("[data-fixture-input]")}.value`), "fixture-value");
		assert.match(await browser.text("[data-fixture-fixed]"), /Fixed mode\s*Quiet/);
		assert.match(await browser.text(selectTrigger), /Choose a mode/);
		await browser.screenshot(".preview/controls-desktop.png");

		// The entire desktop choice row remains clickable, not only the end trigger.
		const choiceRow = await browser.box("[data-fixture-pick]");
		const rowLabelPoint = { x: choiceRow.x + 20, y: choiceRow.y + choiceRow.height / 2 };
		for (const type of ["mousePressed", "mouseReleased"]) {
			await browser.call("Input.dispatchMouseEvent", { type, ...rowLabelPoint, button: "left", clickCount: 1 });
		}
		await browser.settled("[data-slot=select-content]");
		await browser.screenshot(".preview/controls-choice.png");
		await browser.escape();
		await closed("[role=listbox]");
		await focused(selectTrigger);
		await key("ArrowDown", "ArrowDown", 40);
		await visible("[role=listbox]");
		await key("End", "End", 35);
		await browser.enter();
		await closed("[role=listbox]");
		assert.equal(await browser.text(selectTrigger), "Loud");
		await browser.click("[data-fixture-pending]");
		await browser.click(dropdownTrigger);
		assert.equal(await browser.evaluate(`${element(dropdownTrigger)}.getAttribute('aria-disabled')`), "true");
		await closed("[role=listbox]");
		await browser.click("[data-fixture-pending]");
		await browser.click(dropdownTrigger);
		await browser.click('[data-pick-option="quiet"]');
		assert.equal(await browser.text(dropdownTrigger), "Quiet");

		await browser.click("[data-fixture-confirm]");
		await visible(confirmSheet);
		await focused("[data-things-confirm-cancel]");
		const nestedTrigger = "[data-fixture-nested] [data-slot=select-trigger]";
		await browser.click(nestedTrigger);
		await visible("[role=listbox]");
		await browser.escape();
		await closed("[role=listbox]");
		await visible(confirmSheet);
		await focused(nestedTrigger);
		await browser.click(nestedTrigger);
		await browser.click('[data-pick-option="loud"]');
		assert.equal(await browser.text(nestedTrigger), "Loud");
		await browser.click("[data-things-confirm-go]");
		await visible(`${confirmSheet} [role=alert]`);
		assert.match(await browser.text(`${confirmSheet} [role=alert]`), /Preview is in use/);
		await browser.screenshot(".preview/controls-confirm.png");
		await browser.click("[data-fixture-refuse]");
		await browser.click("[data-things-confirm-go]");
		await browser.wait(`${element("[data-fixture-result]")}.textContent === 'running'`);
		await browser.escape();
		await visible(confirmSheet);
		assert.equal(await browser.evaluate(`${element("[data-things-confirm-cancel]")}.disabled`), true);
		await browser.back();
		await closed(confirmSheet);
		assert.equal(await browser.text("[data-fixture-result]"), "aborted");
		await browser.click("[data-fixture-confirm]");
		await browser.click("[data-things-confirm-go]");
		await browser.click("[data-fixture-release]");
		await closed(confirmSheet);
		await focused("[data-fixture-confirm]");
		assert.equal(await browser.text("[data-fixture-result]"), "done");

		const documentStarted = await browser.evaluate("performance.timeOrigin");
		await switchPlugin("studio.theme", false);
		await browser.wait(`${canvasColor} !== '#1e1e2e'`);
		await visible(toggleVisual);
		await browser.colorScheme("light");
		await browser.screenshot(".preview/controls-light.png");
		await switchPlugin("studio.controls", false);
		await closed(toggleVisual);
		await visible(nativeSwitch);
		await browser.click(nativeSwitch);
		assert.equal(await browser.evaluate(`${element(nativeSwitch)}.getAttribute('aria-checked')`), "true");
		assert.equal(await browser.evaluate("performance.timeOrigin"), documentStarted);
		assert.equal(await browser.evaluate(`document.querySelectorAll('[data-studio-ui="portal"]').length`), 0);
		await switchPlugin("studio.controls", true);
		await visible(toggleVisual);
		assert.equal(await browser.evaluate("performance.timeOrigin"), documentStarted);
		assert.equal(await browser.evaluate("location.search"), new URL(fixture, page.origin).search);

		await page.open(pluginsPage);
		await visible(studioUpdateSwitch);
		assert.equal(
			await browser.evaluate(`${updateInput}.checked`),
			false,
			"Pi kept the setting after switching Controls",
		);
		await browser.colorScheme("dark");
		await switchPlugin("studio.theme", true);
		await browser.wait(`${canvasColor} === '#1e1e2e'`);
		await browser.click(`${pluginRow("studio.controls")} [data-slot=switch]`);
		await closed(studioUpdateSwitch);
		await visible(nativeUpdateSwitch);
		assert.equal(await browser.evaluate(`${element(nativeUpdateSwitch)}.getAttribute('aria-checked')`), "false");
		assert.equal(
			await browser.evaluate(
				`${element(`${pluginRow("studio.primitives")} [role=switch]`)}.getAttribute('aria-checked')`,
			),
			"true",
		);
		assert.equal(await browser.evaluate(canvasColor), "#1e1e2e");
		assert.deepEqual(browser.errors, []);
		assert.deepEqual(page.server.errors, []);
	} finally {
		await page.close(BACKGROUND_CONTEXT);
	}
});

it("uses native phone sheets, tap targets, and no search autofocus", async () => {
	const page = await openPage(
		{
			plugins: ["test/controls-fixture"],
			as: studioOwner,
			viewport: narrowPhone,
			colorScheme: "dark",
			ownServer: "installs switchable Studio plugins for the narrow Plugins page",
		},
		BACKGROUND_CONTEXT,
	);
	const { browser } = page;
	try {
		await page.open(pluginsPage);
		const linkedPluginSwitch = (name: string) => `${pluginRow(name)} [data-slot=switch]`;
		const controlsSwitch = linkedPluginSwitch("studio.controls");
		await browser.wait(`!!${element(controlsSwitch)}`);
		await browser.evaluate(`${element(controlsSwitch)}.scrollIntoView({ block: "center" })`);
		await browser.screenshot(".preview/controls-phone-plugins.png");
		for (const name of ["studio.controls", "studio.primitives", "studio.theme"]) {
			const selector = linkedPluginSwitch(name);
			await browser.evaluate(`${element(selector)}.scrollIntoView({ block: "center" })`);
			const hitArea = await browser.evaluate<boolean[]>(`(() => {
				const control = ${element(selector)};
				const rect = control.getBoundingClientRect();
				const x = (rect.left + rect.right) / 2;
				const y = (rect.top + rect.bottom) / 2;
				return [[x - 21, y], [x + 21, y], [x, y - 21], [x, y + 21]].map(([a, b]) =>
					control.contains(document.elementFromPoint(a, b)));
			})()`);
			assert.deepEqual(hitArea, [true, true, true, true], `${name} switch must have an unclipped 44px tap area`);
		}
		await browser.click(linkedPluginSwitch("studio.primitives"));
		await browser.wait(`!!${element("[data-chrome-plugins-also]")}`);
		await browser.click("[data-things-confirm-cancel]");
		await browser.wait(`!${element("[data-chrome-plugins-also]")}`);
		await browser.click(`${pluginRow("studio.theme")} a[href*="/-/plugin/studio.theme"]`);
		await browser.wait(`!!${element("[data-chrome-plugin-view]")}`);

		await page.open(fixture);
		await browser.wait(`${element("[data-fixture-search]")}?.checkVisibility()`);
		assert.equal(await browser.evaluate(`document.activeElement === ${element("[data-fixture-search]")}`), false);
		await browser.click(toggleVisual);
		assert.equal(await browser.evaluate(`${element(switchInput)}.checked`), true);
		assert.ok((await browser.box("[data-fixture-search]")).height >= 44);
		const linked = "[data-fixture-linked][data-slot=switch]";
		const linkedBox = await browser.box(linked);
		assert.equal(
			await browser.evaluate(
				`${element(linked)}.contains(document.elementFromPoint(${linkedBox.x + linkedBox.width / 2}, ${linkedBox.y + linkedBox.height / 2 + 20}))`,
			),
			true,
		);
		await browser.screenshot(".preview/controls-phone.png");
		const phoneTrigger = "button[data-fixture-pick]";
		await browser.click(phoneTrigger);
		await browser.wait(`${element("[data-pick-sheet][role=dialog]")}?.checkVisibility()`);
		await browser.screenshot(".preview/controls-phone-sheet.png");
		await browser.back();
		await browser.wait(`!${element("[data-pick-sheet]")}`);
		await browser.click(phoneTrigger);
		const handle = "[data-pick-sheet] [data-things-drawer-handle]";
		await browser.settled(handle);
		const { x, y, width, height } = await browser.box(handle);
		await browser.swipe(x + width / 2, y + height / 2, x + width / 2, PHONE.height - 5);
		await browser.wait(`!${element("[data-pick-sheet]")}`);
		await browser.click(phoneTrigger);
		await browser.click('[data-pick-option="quiet"]');
		await browser.wait(`!${element("[data-pick-sheet]")}`);
		assert.match(await browser.text(phoneTrigger), /Quiet/);
		await browser.click(dropdownTrigger);
		await browser.click('[data-pick-option="loud"]');
		assert.equal(await browser.text(dropdownTrigger), "Loud");
		await browser.click("[data-fixture-confirm]");
		await browser.wait(`${element(`${confirmSheet} [data-things-drawer-handle]`)}?.checkVisibility()`);
		await browser.click("[data-things-confirm-cancel]");
		await browser.wait(`!${element(confirmSheet)}`);
		assert.deepEqual(browser.errors, []);
		assert.deepEqual(page.server.errors, []);
	} finally {
		await page.close(BACKGROUND_CONTEXT);
	}
});
