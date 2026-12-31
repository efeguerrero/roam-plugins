# Studio · Pi Roam plugins

Build on the existing Pi Roam experience. Keep sessions, conversation history and agent behavior intact when changing presentation. This is one Git repository for all Studio plugins, not a fork of Pi Roam.

## Start here

- Read [README.md](README.md) for setup and usage. Check `git status` before editing.
- Before changing a plugin, read its `plugins/<name>/AGENTS.md` and `README.md` if present. For `ui/`, `shared/primitives.web.ts` or the primitive build scripts, read [the Primitives guide](plugins/primitives/AGENTS.md) too. A session opened at the repo root may not load nested instructions automatically.
- Check the installed Pi Roam docs rather than assuming an extension point exists. Start with `pi:pi-roam`, then `pi:plugins`, `pi:ui-extension-points` and the relevant plugin docs. Use `pi:recipes` for examples.

## Architecture decisions

- One npm lockfile and one local Pi plugin source: the repo root. `chord.plugins` discovers `plugins/*`. Give each independently useful feature its own `studio.<name>` plugin, not one plugin per component. Don't create placeholder plugin directories.
- Prefer supported extension slots and component replacements over DOM patches. Never edit Pi's installed runtime. Give each replacement one owner; expose a shared extension point if multiple plugins need to contribute to it.
- Keep appearance separate from behavior. A theme should be removable without losing functionality. Preserve a way back to native controls when replacing them.
- For Studio UI, use `studio.primitives`: declare it in `requires`, import the typed components from `shared/primitives.web.ts`, and wrap each surface in `PrimitiveScope`. Don't bundle the implementations separately in consumers. Only require plugins actually needed at runtime.
- Pi owns React, React DOM, Elanor and the host APIs. Don't add separate runtime copies. Keep the test overrides aligned with the pinned Pi dev dependency when upgrading.

## Design direction

Always load and follow the `ui-sh` skill before Studio UI design, visual comparisons, or implementation. Follow its routed workflow and verification, and name `ui-sh` explicitly in delegated UI briefs. Use it alongside the Studio design decisions below.

Catppuccin **Mocha** with **Mauve** (`#cba6f7`) as the default accent. Use Geist for UI, Geist Mono for code, Lucide icons, compact Mira spacing and medium corners. Our [shadcn preset](https://ui.shadcn.com/create?preset=b1D0dxpQ&base=aria) uses React Aria, Neutral and bold menu accents. Prefer semantic tokens to new hard-coded colors. Preserve visible focus, readable contrast, keyboard use and touch targets.

## Roadmap, not a standing request to implement

1. **Built:** `studio.primitives` and its interactive gallery. Its styles are scoped, not global. Open with **Cmd/Ctrl+K → Open Primitives gallery**.
2. **Built: `studio.theme`** in `plugins/theme/`. A web-only stylesheet overrides Elanor's semantic color and font tokens in Pi's native dark appearance. Both builds use `ui/styles/mocha-palette.mjs` without sharing global styles or runtime dependencies. Pi removes the stylesheet on disable; a page hold also removes the browser `theme-color` hint it owns. No head script, appearance preference, or component replacements.
3. **Built: `studio.controls`** in `plugins/controls/`. Registers seven shared control replacements; Pi still owns its rows, callbacks and sheet history. Requires `studio.primitives`, not `studio.theme`. Turning off Controls restores the native registry entries.
4. **Built: `studio.composer`** in `plugins/composer/`. Owns `ComposerFooterView` and shares card and picker styles between New Chat and the session composer. Only sessions have the Studio utility strip. Pi owns the editor, first send, and supplied controls, including metrics and Share. Requires `studio.primitives`, not `studio.theme`.
5. **Built: transcript polish** in `plugins/theme/`. Studio Theme rounds the native user bubbles and fenced code blocks without changing transcript rendering, scrolling or actions.
6. **Built: `studio.layout`** in `plugins/layout/`. The flush desktop Coding shell, quiet tabs, and end-of-thread spacing use a managed stylesheet and Pi’s named attributes, with no navigation view replacements. It works without Studio Theme.
7. **Built: `studio.sidebar`** owns the Coding rail and footer replacements, with Inbox, Working, Settled, and native Archive. Keeps native menus and the optional Places/Things view. Pi stores the viewer’s settle mark; the sidebar never changes the session or its pin. The account moves only for expanded desktop Coding.
8. **Built: `studio.schedule`** contributes Schedule message… to session menus and the command palette. Pi’s server stores and delivers one message per person per session, without relying on a connected browser, Studio Sidebar or Composer. No provider polling or recurring automations.
9. **Later:** comments. Comment threads and selected-text feedback are ideas, not decided storage or agent-submission behavior.

## Verification and handoff

- Use Node 26.15.1+ and npm. On a fresh checkout run `npm ci --ignore-scripts`. See the README for browser requirements.
- For code changes run `npm run build`, `npm run check` and `npm test` from the root. Inspect `.preview/` for UI changes. Test the affected plugin in isolation before applying live; check for unrelated pending changes and page errors. Documentation-only changes need a diff and link check, not a live plugin reload.
- Keep generated assets and the lockfile in sync. Don't commit `.preview/`, dependencies or unrelated edits. Keep commits local unless asked to push.
- Record durable cross-plugin decisions here. Add a short `AGENTS.md` inside each new plugin for its ownership, constraints and tests. Keep usage instructions in its README. Update the roadmap when a phase ships.
