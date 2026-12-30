# Studio Controls

On Pi's **Plugins** page, turn on **Studio Controls**. **Studio Primitives** must be on; **Studio Theme** is optional. The control faces use scoped Catppuccin Mocha and Mauve, even if the surrounding Pi appearance is light.

Studio Controls replaces the shared switch, checkbox, text and password input, choice, search, confirmation sheet and error line tokens. The Settings rows, captions, callbacks, browser history and confirmation actions still belong to Pi. Read-only choices and the option list in a phone choice sheet use Pi's native rows. The phone sheet keeps its swipe and Back behavior; explicit dropdown choices still open next to their trigger.

Only callers of those shared tokens are affected. `ChoiceRow` (the generic navigation row), `ConfirmPopover` (the confirmation anchored to a row) and controls drawn directly by Pi or another plugin stay native. On Pi 1.12, a replaced token doesn't expose its original renderer to the replacement. To restore all the native implementations, turn **Studio Controls** off in **Plugins**. This doesn't change Settings values or turn off the theme or gallery. Pi selects only one replacement per token, so disable Studio Controls before installing another replacement for the same controls.

Install the [repository root](../../README.md), not this folder. See [the isolated browser tests](../../test/controls.test.ts) for the covered variants.
