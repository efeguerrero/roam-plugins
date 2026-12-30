# Studio Layout · `studio.layout`

Read the [repository decisions](../../AGENTS.md) and [plugin README](README.md). This plugin owns the desktop Coding shell, rail spacing, tab paint and end-of-thread gap, not the palette or behavior.

- Use a managed stylesheet and Pi’s named data attributes and ARIA semantics. The selectors and local variables in [desktop-layout.css](desktop-layout.css) are verified against Pi Roam 1.12.0 (`coding/app-frame.tsx`, `coding/rail-view.tsx`, `layout/pane-splits.tsx`, `layout/tab-bar.tsx`, `transcript/list/plain-list.tsx` and their styles). Recheck them when upgrading Pi. Do not use hashed classes, move native controls or add view replacements to reach an unmarked element.
- Keep title row height, horizontal clearances and stacking, native scroll containers, focus rings, splitter handlers and hit slop. Add whitespace to the transcript's content padding, not its rows or dock. Keep the phone, coarse-pointer and forced-colors fallbacks native.
- Use Elanor tokens for paint. The optional account treatment uses a CSS style query on the existing dark `--studio-window-tint` token; it must not depend on Studio Theme or Primitives being installed or require script to detect the theme.
- The [isolated browser test](../../test/layout.test.ts) checks geometry, native interactions and hot restoration. Run `npm run build`, `npm run check` and `npm test`, then inspect `.preview/layout-*.png`.
