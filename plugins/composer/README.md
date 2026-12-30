# Studio Composer

Turn on **Studio Composer** on Pi’s **Plugins** page. It requires **Studio Primitives** and Pi’s built-in **Transcript** plugin. Use **Studio Theme** with Dark appearance for the Mocha palette, Mauve Send and Geist; without it the composer follows Pi’s colors and fonts. Install the [repository root](../../README.md), not this folder.

New Chat and existing conversations share the same writing surface and picker layout. The composer has a softer frame and keeps the primary action in the card. Attach is a bare plus at rest. Send is neutral when unavailable, takes the theme accent when enabled, and shares its corner with red Stop. On phones, an empty, unfocused field with just Attach and Send fits into one pill, with the placeholder left-aligned beside Attach. It opens into two rows when you focus it, and stays expanded when it holds a draft or needs to show Stop or other actions. The empty field animates between the pill and the open composer where supported, unless Reduce Motion is on.

On desktop, the placeholder and action glyphs are quieter, and Pi’s model and reasoning pickers sit beside Send or Stop on the right. On mobile the pickers stay beside Attach, including while the keyboard is up. The idle phone pill shows just Attach, the prompt, and Send. In very narrow panes, when contributed controls need the room, or when the browser doesn’t support CSS anchors, the pickers keep their normal footer placement.

In existing conversations, the desktop card has extra room above it to separate it from the transcript. Pi’s standalone Invite moves below the field on the left and still opens the native Share sheet. The presence chip shown in shared sessions stays in the dock above. Location, context and cost stay below the field on the right, and the whole utility strip still hides while the phone keyboard is up. In a narrow pane, Pi reduces context to its meter and keeps cache details in the popover.

The rich editor, drafts, quote and mention chips, attachment handling, keyboard shortcuts, Send/Queue/Stop and permissions are all native. So are the model, reasoning and location pickers and the context, cache and cost popovers. Pi supplies the footer controls as elements, not raw usage or cost data, so Composer does not calculate metrics or change the precision Pi displays. New Chat keeps Pi’s **Work in…** picker and onboarding above and around the card. Pi still starts the session on the first send with the selected folder, model, and reasoning level.

Turn **Studio Composer** off to restore Pi’s original frame and footer. This does not change your draft, conversation or theme. Pi takes only one replacement for the footer token, so turn Composer off before using another footer replacement.

The [isolated browser tests](../../test/composer.test.ts) save desktop, phone and native comparisons in `.preview/`.
