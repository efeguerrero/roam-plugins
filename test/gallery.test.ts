import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { it } from "node:test";
import { BACKGROUND_CONTEXT } from "@earendil-works/pi-roam/v1";
import { openPage, owner, PHONE } from "@earendil-works/pi-roam/v1/testing";
import { copyPiBuiltInsForStudioTest } from "./isolated-pi-plugins.ts";

it("mounts Studio Primitives, isolates the theme, and supports keyboard and mobile interactions", async (t) => {
	const root = await mkdtemp(join(tmpdir(), "studio-gallery-"));
	t.after(() => rm(root, { recursive: true, force: true }));
	const builtIn = await copyPiBuiltInsForStudioTest(root);
	const page = await openPage(
		{ builtIn, plugins: ["."], as: owner, viewport: { width: 1240, height: 860, phone: false } },
		BACKGROUND_CONTEXT,
	);
	const { browser } = page;
	const element = (selector: string) => `document.querySelector(${JSON.stringify(selector)})`;
	const visible = (selector: string) =>
		browser.wait(`${element(selector)}?.checkVisibility({visibilityProperty:true,opacityProperty:true})`);
	const closed = (selector: string) => browser.wait(`!${element(selector)}`);
	const portal = '[data-studio-ui="portal"]';
	const key = async (name: string, code: number) => {
		for (const type of ["keyDown", "keyUp"])
			await browser.call("Input.dispatchKeyEvent", { type, key: name, code: name, windowsVirtualKeyCode: code });
	};
	try {
		await page.open("/?app=pi.home.app");
		await browser.wait("document.body.innerText.includes('Coding')");
		const modifiers = await browser.evaluate<number>(`navigator.platform.includes('Mac') ? 4 : 2`);
		for (const type of ["keyDown", "keyUp"])
			await browser.call("Input.dispatchKeyEvent", {
				type,
				key: "k",
				code: "KeyK",
				windowsVirtualKeyCode: 75,
				modifiers,
			});
		await visible("[data-command-menu]");
		await browser.call("Input.insertText", { text: "Primitives" });
		await browser.click('[data-command-row="Open Primitives gallery"]');
		await closed("[data-command-menu]");
		assert.deepEqual(page.server.errors, []);
		await visible("[data-primitives-gallery] [data-slot=select-trigger]");
		await browser.evaluate(`document.fonts.ready.then(()=>true)`);
		assert.equal(await browser.evaluate(`document.fonts.check('14px "Studio Geist"')`), true);
		assert.equal(await browser.evaluate(`getComputedStyle(document.body).getPropertyValue('--mauve')`), "");
		await browser.screenshot(".preview/desktop.png");
		await browser.click('[aria-label="Use blue accent"]');
		await browser.wait(`${element(portal)}.dataset.accent==='blue'`);
		await browser.click("section[aria-label=Buttons] [data-variant=default]");
		await browser.wait(`${element("section[aria-label=Buttons] output")}.textContent.startsWith('1 item')`);
		await browser.click("[data-slot=select-trigger]");
		await visible(`${portal} [role=listbox]`);
		await browser.settled("[data-slot=select-content]");
		await browser.wait(
			`getComputedStyle(document.querySelector('[role=option][data-focused]')).backgroundColor==='rgb(137, 180, 250)'`,
		);
		await browser.screenshot(".preview/select.png");
		await key("ArrowDown", 40);
		await browser.enter();
		await closed("[role=listbox]");
		assert.equal(await browser.text("[data-slot=select-value]"), "Deep");
		await browser.click('section[aria-label="Menu & popover"] button[data-variant=secondary]');
		await visible(`${portal} [role=menu]`);
		await browser.screenshot(".preview/menu.png");
		await browser.click("[role=menuitem]");
		await browser.wait(`${element('section[aria-label="Menu & popover"] output')}.textContent.includes('Duplicate')`);
		await browser.click('section[aria-label="Menu & popover"] button[data-variant=outline]');
		await visible(`${portal} [data-slot=popover-content]`);
		await browser.escape();
		await closed("[data-slot=popover-content]");
		const rename = "section[aria-label=Dialog] button[data-variant=outline]";
		await browser.click(rename);
		await visible(`${portal} [role=dialog]`);
		await browser.settled("[data-slot=dialog-content]");
		await browser.screenshot(".preview/dialog.png");
		await browser.escape();
		await closed("[role=dialog]");
		await browser.wait(`document.activeElement===${element(rename)}`);
		await browser.click('[aria-label="Show Select code"]');
		await visible("pre code");
		await browser.settled("[data-slot=dialog-content]");
		assert.match(await browser.text("pre code"), /import .*PrimitiveScope.*Select/);
		await browser.screenshot(".preview/snippet.png");
		await browser.escape();
		await closed("[role=dialog]");
		await browser.type("input[name=filter]", "dialog");
		await browser.wait(`document.querySelectorAll('main section').length===1`);
		await browser.click('[aria-label="Reset gallery"]');
		await browser.wait(`document.querySelectorAll('main section').length===9`);
		await browser.click("[role=tab][data-key=colors]");
		await visible("[role=tabpanel] output");
		await browser.screenshot(".preview/colors.png");
		await browser.click("[role=tab][data-key=type]");
		await visible("input[name=specimen]");
		await browser.screenshot(".preview/type.png");
		await browser.click("[role=tab][data-key=components]");
		await visible("input[name=filter]");
		await browser.size(PHONE);
		await browser.wait(`${element("input[name=filter]")}.getBoundingClientRect().width>160`);
		await browser.screenshot(".preview/phone.png");
		assert.equal(await browser.evaluate(`document.querySelector('main').scrollWidth<=innerWidth`), true);
		await browser.click("[data-slot=select-trigger]");
		await visible(`${portal} [role=listbox]`);
		await browser.settled("[data-slot=select-content]");
		await browser.escape();
		await closed("[role=listbox]");
		assert.deepEqual(browser.errors, []);
		assert.deepEqual(page.server.errors, []);
	} finally {
		await page.close(BACKGROUND_CONTEXT);
	}
});
