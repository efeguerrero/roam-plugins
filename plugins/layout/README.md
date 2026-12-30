# Studio Layout

Turn on **Studio Layout** on Pi’s **Plugins** page for a desktop Coding window with a flush sidebar and muted seams at the splitters instead of framed panels. Tabs have more breathing room and a quiet active fill, without a rule underneath. At the end of the conversation, the transcript leaves 18 px more room above the existing composer.

Layout uses the current appearance’s Elanor tokens. It works on its own. With **Studio Theme** active in Dark appearance, the account label is muted and smaller in browsers that support CSS custom-property style queries. Pi still owns its placement and profile link. The phone, coarse-pointer, and forced-colors layouts stay native; the collapsed rail keeps its native controls and spacing.

Pi still owns where the sidebar and pane elements render and their scrolling, resizing, focus, reordering and close actions. The plugin only ships a managed web stylesheet; there are no view replacements or server facets. Turn it off to restore Pi’s native layout in the open page.

Run `npm test` from the [repository root](../../README.md) to regenerate the desktop, collapsed, narrow and phone captures in `.preview/layout-*.png`.
