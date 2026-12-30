# Studio Controls · `studio.controls`

Read the [repository decisions](../../AGENTS.md), [plugin README](README.md) and [Primitives guide](../primitives/AGENTS.md). This web-only plugin owns the seven shared token replacements in [web.tsx](web.tsx). It does not own Pi's rows, navigation, action callbacks, settings data, global theme, composer or transcript.

- Use typed `/v1/web` and `/v1/web/kit` contracts. Build on `ValueRow`, `ChoiceRow`, `usePopup` and `useDialog`; don't import Pi's internal renderers or call the replaced token from its replacement.
- Use the public [Primitives tokens](../../shared/primitives.web.ts) in `PrimitiveScope`. Set `withPortal={false}` for inline-only controls. Leave caller-supplied controls and row text outside the reset. Keep native choices and the native drawer where their interactions matter.
- Rebuild shared assets when changing utilities. Run `npm run check` and `npm test`. [The controls test](../../test/controls.test.ts) verifies the switch against a real isolated Pi, plus desktop, phone, history, focus, pending writes, errors and native restoration. Review its screenshots in `.preview/` before applying anywhere live.
