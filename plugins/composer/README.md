# Studio Composer

Turn on **Studio Composer** on Pi’s **Plugins** page. It requires **Studio Primitives** and Pi’s built-in **Transcript** plugin. Use **Studio Theme** with Dark appearance for the Mocha palette, Mauve Send and Geist; without it the composer follows Pi’s colors and fonts. Install the [repository root](../../README.md), not this folder.

In an existing conversation, the writing surface has a softer frame and separates the primary action from the quieter row below. Attach is a bare plus at rest. Send is neutral when unavailable, takes the theme accent when enabled, and shares its corner with red Stop. On phones, an empty, unfocused field with just Attach and Send fits into one pill, with the placeholder left-aligned beside Attach. It opens into two rows when you focus it, and stays expanded when it holds a draft or needs to show Stop or other actions. The empty field animates between the pill and the open composer where supported, unless Reduce Motion is on.

The expanded composer places Pi’s model and reasoning pickers beside Attach on desktop and mobile, including while the phone keyboard is up. The idle phone pill shows just Attach, the prompt, and Send. If contributed action buttons need the space or the browser doesn’t support CSS anchors, the pickers keep their normal footer placement.

Pi’s standalone Invite moves below the field on the left and still opens the native Share sheet. The presence chip shown in shared sessions stays in the dock above. Location, context and cost stay below the field on the right, and the whole utility strip still hides while the phone keyboard is up. In a narrow pane, Pi reduces context to its meter and keeps cache details in the popover.

The rich editor, drafts, quote and mention chips, attachment handling, keyboard shortcuts, Send/Queue/Stop and permissions are all native. So are the model, reasoning and location pickers and the context, cache and cost popovers. Pi supplies the footer controls as elements, not raw usage or cost data, so Composer does not calculate metrics or change the precision Pi displays. The new-session screen stays native.

Turn **Studio Composer** off to restore Pi’s original frame and footer. This does not change your draft, conversation or theme. Pi takes only one replacement for the footer token, so turn Composer off before using another footer replacement.

The [isolated browser test](../../test/composer.test.ts) saves desktop, phone and native comparisons in `.preview/`.
