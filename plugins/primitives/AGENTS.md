# Studio Primitives · `studio.primitives`

Read the [repository decisions](../../AGENTS.md) and [plugin README](README.md). This plugin owns the shared component implementation and the gallery. It does **not** own Pi's global theme, native controls or chat behavior.

## Source of truth

- [web.tsx](web.tsx) registers the components, gallery app and command. Keep the gallery web-only. Examples in [examples.tsx](examples.tsx) and [gallery.tsx](gallery.tsx) use local demo state, never real session data or preferences.
- [Mira components](../../ui/components/ui/) are editable shadcn sources backed by React Aria. Use the pinned CLI and [components.json](../../components.json). Review generated changes and convert `@/components/ui/*` imports to relative `.tsx` paths for Pi's loader. Keep license notices.
- [ui/primitives.ts](../../ui/primitives.ts) defines the public API via named exports. The registry generator derives token IDs from export names. Renaming or removing an export can break consumers; search for usages first and migrate them together.
- The gallery imports the same [tokens](../../shared/primitives.web.ts) as other plugins. Keep it that way: a demo should exercise the real registry, not a private copy of a component.

## Theme boundary

- [PrimitiveScope](../../ui/primitive-scope.tsx) provides the local `[data-studio-ui]` wrapper and a matching body-level portal for overlays. Keep their accents synchronized and remove the portal on unmount. Don't style `body`, change host preferences or enable Tailwind preflight globally.
- [mocha-palette.mjs](../../ui/styles/mocha-palette.mjs) owns the swatches shared at build time. [mocha.css](../../ui/styles/mocha.css) maps them to scoped colors; [primitives.css](../../ui/styles/primitives.css) maps Tailwind utilities; [interaction.css](../../ui/styles/interaction.css) handles focus, overlay contrast, touch and reduced motion. Mauve is the default. Gallery accent choices are previews, not global settings.

## Change and verify

1. Edit source, add or update a live example and its copyable snippet, then run `npm run build` from the repo root. Rebuild even when only utility classes in another plugin changed.
2. Commit generated `shared/primitives.web.ts`, `plugins/primitives/registry.ts`, `plugins/primitives/primitives.generated.css` and `plugins/primitives/geist-latin.woff2` when changed. Fix generation in [the registry script](../../scripts/primitive-registry.mjs) or [the styles script](../../scripts/primitive-styles.mjs), not by patching output.
3. Run `npm run check` and `npm test`. [The browser test](../../test/gallery.test.ts) opens the gallery through Pi's command palette. Extend it for new behavior; revisit its section-count assertion when adding examples.
4. Review desktop and phone screenshots in `.preview/`. Check keyboard navigation, Escape, focus return, accent changes in overlays, and the absence of style changes outside the scope.
