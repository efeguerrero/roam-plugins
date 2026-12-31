# Studio · Pi Roam plugins

One local Git checkout, one npm lockfile, one Pi Roam source. The `chord.plugins` pattern in `package.json` discovers each `plugins/*` folder as its own plugin. Add the repository root, not its individual folders, on Pi's Plugins page.

## Primitives

Press **⌘K → Open Primitives gallery** (Ctrl+K elsewhere). Try the demos, filter by component, pick an accent, or open a code example with `</>`. Colors copies Mocha hex values; Typography previews your own text in Geist. Changes are local to the gallery and reset when you leave it.

[shadcn preset b1D0dxpQ](https://ui.shadcn.com/create?preset=b1D0dxpQ&base=aria): React Aria, Mira, Neutral, medium corners, Lucide, Geist and bold menu accents. The scoped Catppuccin Mocha theme defaults to Mauve. No chat component replacements, server facet, telemetry or model calls.

### Use from another plugin here

Declare `"requires": ["studio.primitives"]` in the consuming plugin's `plugin.json`. From a file directly in its directory:

```tsx
import { Button, PrimitiveScope } from "../../shared/primitives.web.ts";

export function RetryAction({ retry }: { retry: () => void }) {
  return (
    <PrimitiveScope>
      <Button variant="outline" onPress={retry}>Retry</Button>
    </PrimitiveScope>
  );
}
```

Use one `PrimitiveScope` per surface. It provides the CSS scope and a matching body-level React Aria portal for floating content. Pass `withPortal={false}` for an inline-only surface (for example, a single host-owned row replacement). Import only the shared tokens in consumers: Pi resolves them to one runtime implementation in `studio.primitives`, including the React Aria contexts. Do not add React or React DOM as plugin dependencies. Root npm overrides match Pi 1.12.0 in local tests; update them with Pi's dev dependency.

## Theme

Enable **Studio Theme** on Pi's Plugins page, then choose **Dark** under **Preferences → Appearance** (or **System** on a device in dark mode). Pi's native interface uses Catppuccin Mocha, Mauve, Geist and Geist Mono. Light mode is unchanged. Turn Studio Theme off to restore Pi's native dark appearance; the Primitives gallery has its own switch.

## Native controls

Enable **Studio Controls** on Pi’s Plugins page to use the Mira controls on shared Settings rows, searches and confirmation actions. It requires Studio Primitives but not Studio Theme. Turn Studio Controls off to get Pi’s native controls back. See the [plugin README](plugins/controls/README.md) for the supported variants.

## Composer

Turn on **Studio Composer** for the same quieter writing surface in New Chat and existing conversations. It keeps Pi’s editor, first send, picker actions and usage popovers native. Pair it with Studio Theme in Dark appearance for the Mocha/Mauve palette. Turn it off to restore the native composer. See the [plugin README](plugins/composer/README.md) for scope and preview details.

## Layout & navigation

Turn on **Studio Layout** for a flush desktop Coding shell, a softer tab strip and more space between the final reply and composer. It works on its own; **Studio Theme** in Dark appearance adds Mocha and a muted Geist account label. Pi keeps its native sidebar controls and phone layout. See the [plugin README](plugins/layout/README.md) for scope and previews.

## Sidebar

Turn on **Studio Sidebar** for a status-based Coding rail: Inbox, Working, Settled and Pi’s native Archive. Use **Settle** and **Unsettle** in a thread’s menu; the Layers button keeps projects and Things within reach. See the [plugin README](plugins/sidebar/README.md) for status rules and fallbacks.

## Schedule

Turn on **Studio Schedule** to send a one-time message later from a session’s **…** menu or **⌘K → Schedule message…**. Reopen the same action to edit or cancel. The Pi server handles delivery even with your phone disconnected. See the [plugin README](plugins/schedule/README.md) for timing and catch-up rules.

### Reinstall Studio from this checkout

1. Keep a copy of this repository, including its Git history. In the checkout, run `npm ci --ignore-scripts` and `npm run build` with Node 26.15.1 or newer.
2. In **Pi → Plugins**, add the checkout's root as a local plugin source. Do not add the individual `plugins/` directories.
3. Enable **Studio Layout**, **Studio Theme**, and **Studio Composer** for the previewed setup. Enable **Studio Primitives** for Composer if Pi asks for its dependency. **Studio Controls** is optional for Settings and dialogs; **Studio Sidebar** is optional for the thread workflow.
4. Apply the changes on Pi's Plugins page, then choose **Dark** in **Preferences → Appearance** (or **System** on a dark device). The switches are independent of conversation data. A fresh Pi installation does not recover sessions from this repository; it recovers these UI customizations.

## Development

Use Node 26.15.1 or newer (see `.node-version`), npm and Chrome/Chromium. Set `CHROMIUM_BIN` if Chrome is not in its normal location.

```sh
npm ci --ignore-scripts
npm run build
npm run check
npm test
```

- `ui/components/ui/` contains editable shadcn sources (MIT; see `ui/components/SHADCN-LICENSE.md`). `components.json` sets the preset's component options. For new components use `npx shadcn add <name>`, review the diff and change generated `@/components/ui/*` imports to relative `.tsx` imports for Pi's plugin loader.
- `ui/primitives.ts` is the list of components to expose. Use named exports. `npm run build` generates `shared/primitives.web.ts` and `plugins/primitives/registry.ts` together. Never edit either generated file directly.
- `ui/styles/mocha-palette.mjs` supplies the shared Mocha swatches. The Primitives build keeps its Tailwind utilities, resets and interaction rules under `[data-studio-ui]`. Rebuild when utility classes change in any plugin.
- `plugins/theme/theme-tokens.css` maps the shared palette to Elanor's semantic tokens, including the file-chip edge. `plugins/theme/window-tint.tsx` exposes the dark tint to installed browsers. Keep generated CSS, fonts and component tokens in Git.
- `npm run format` formats authored plugin scripts, tests and registry code. `npm run check` runs TypeScript, Biome and Pi's plugin checker. `npm test` uses an isolated Pi Roam test server and browser, not your live sessions, and saves visual checks to `.preview/`.
- After local changes, use **Apply** on Pi's Plugins page. To hide the gallery, turn off Studio Primitives there. The local repository remains on disk.
