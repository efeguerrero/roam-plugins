import { useLayoutEffect } from "react";

/** Offers Chrome's installed window the dark theme's tint without taking over Pi's appearance preference. */
export function StudioWindowTint() {
	useLayoutEffect(() => {
		const { documentElement, head } = document;
		const systemDark = matchMedia("(prefers-color-scheme: dark)");
		const tint = document.createElement("meta");
		tint.name = "theme-color";
		tint.setAttribute("data-studio-theme-window-tint", "");

		const syncWindowTint = () => {
			// Read the dark-only CSS value rather than resolve a second appearance preference.
			const color = getComputedStyle(documentElement).getPropertyValue("--studio-window-tint").trim();
			if (color === "") {
				tint.remove();
				return;
			}
			if (tint.content !== color) tint.content = color;
			// Pi sets its own meta tag in the same layout effect as data-color-scheme. The observer
			// runs after that change; put ours first only while Mocha is active, leaving Pi's tags intact.
			if (head.querySelector('meta[name="theme-color"]') !== tint) head.prepend(tint);
		};

		const appearance = new MutationObserver(syncWindowTint);
		appearance.observe(documentElement, { attributeFilter: ["data-color-scheme"] });
		// On a live enable, Chord can mount this hold before it activates the stylesheet's link.
		appearance.observe(head, { attributeFilter: ["media"], subtree: true });
		const onStylesheetLoad = (event: Event) => {
			if (event.target instanceof HTMLLinkElement && event.target.relList.contains("stylesheet")) syncWindowTint();
		};
		head.addEventListener("load", onStylesheetLoad, true);
		systemDark.addEventListener("change", syncWindowTint);
		syncWindowTint();
		return () => {
			appearance.disconnect();
			head.removeEventListener("load", onStylesheetLoad, true);
			systemDark.removeEventListener("change", syncWindowTint);
			tint.remove();
		};
	}, []);
	return null;
}
