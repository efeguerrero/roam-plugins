# Studio Composer · `studio.composer`

Read the [repository decisions](../../AGENTS.md), [plugin README](README.md) and [Primitives guide](../primitives/AGENTS.md). This web-only plugin owns the `ComposerFooterView` replacement and presentation for the associated session composer and dock. Pi still owns the editor, action handlers and native Share sheet.

- Reuse the picker, location and figures render pieces; do not inspect their React elements, clone callbacks, build a second editor, or derive usage from their labels. Leave native controls outside the Primitives reset. Inline decorations use the [shared Primitives tokens](../../shared/primitives.web.ts).
- Scope [field CSS](composer.css) and [picker and dock layout](composer-layout.css) to the replacement footer and Pi's markers. Do not edit the DOM or depend on host-generated classes. Preserve focus, disabled state, drag indication, forced colors, Reduce Motion and Pi's keyboard-up utility hiding. Follow Pi's semantic palette so Studio Theme stays optional.
- Run `npm run build`, `npm run check` and `npm test`. Review the desktop, phone and switch-off captures from the [isolated browser test](../../test/composer.test.ts) in `.preview/`. Do not apply to a live Pi just to check the design.
