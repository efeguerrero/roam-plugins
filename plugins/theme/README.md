# Studio Theme

Catppuccin Mocha with a Mauve accent and local Geist and Geist Mono fonts for Pi Roam's dark appearance.

In **Preferences → Appearance**, choose **Dark**, or choose **System** on a device in dark mode. **Light** keeps Pi's native appearance. To restore native dark, turn off **Studio Theme** on Pi's **Plugins** page. Studio Primitives is a separate switch; its gallery and accent previews do not depend on this theme.

The theme styles Pi's native web interface through Elanor's tokens, with a subtle Mauve outline on file and folder pills. It doesn't replace controls or change preferences. In dark mode it also supplies a Mocha Mantle `theme-color` hint for Chrome's installed Pi Roam window once the page loads. Chrome and the OS decide whether to use it; the PWA manifest, launch screen and macOS menu bar remain unchanged.

Geist and Geist Mono (Latin and Latin Extended) are bundled under the [SIL Open Font License](fonts/Geist-OFL.txt); other glyphs use Pi's font fallbacks.
