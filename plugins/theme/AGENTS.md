# Studio Theme · `studio.theme`

Read the [repository decisions](../../AGENTS.md) and [plugin README](README.md). This plugin owns the global dark palette and type for Pi's web interface, not theme preferences, native controls, chat behavior or the Primitives gallery.

- Edit [theme-tokens.css](theme-tokens.css) for Elanor token mappings and [mocha-palette.mjs](../../ui/styles/mocha-palette.mjs) for swatches shared with Primitives. Keep both of Pi's dark selectors and leave light mode alone. Don't import Primitives styles, add resets, or override structural tokens.
- [web.tsx](web.tsx) uses Chord's managed stylesheet import. The file-pill treatment uses Pi's existing mention attributes to scope a single Elanor edge token. Do not replace the chip or change its behavior.
- [window-tint.tsx](window-tint.tsx) offers the browser a single owned `theme-color` tag only when the dark-only token is active. Use Pi's native scheme and keep Pi's tags intact. Remove the owned tag and all listeners on unmount; don't add a server facet, change the web manifest or add an appearance preference.
- Run `npm run build` to generate [theme.generated.css](theme.generated.css) and copy the local font assets and license. Don't patch generated files. When changing tokens, check them against the pinned Pi Elanor tokens and check foreground/background pairs together.
- Run `npm run check` and `npm test`. [The theme browser test](../../test/theme.test.ts) checks the appearance matrix, active `theme-color` hint, file-pill states, chat typography, cold load and live restoration. Inspect the specimen screenshots in `.preview/`. Verify the native title bar in an installed Chrome PWA separately: headless tests only verify the hint.
