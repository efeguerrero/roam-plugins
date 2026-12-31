# Studio Sidebar

Enable **Studio Sidebar** on Pi's Plugins page. It replaces the Coding sidebar and footer; it does not replace sessions, the transcript, the composer, or pane tabs. It can be used with or without Studio Layout and Studio Theme. If another plugin also replaces the Coding sidebar, use one at a time.

| Group | What it shows |
| --- | --- |
| **Inbox** | Idle threads you haven't settled, plus failed threads and threads that need your input. Simply opening a thread doesn't clear it. |
| **Working** | Threads with a live run, unless they're waiting on you. |
| **Settled** | Threads you've filed via **Settle** in the thread's native menu. **Unsettle** brings them back. A new message brings the thread back into play. |
| **Archive** | Pi's existing archived workspaces, with native Restore and other actions where permitted. |

Settled is private to the signed-in person, follows them across devices, and never archives or unpins a thread. Settle is for idle threads; requests and failures don't disappear into Settled. The list is paginated; **Load more threads** continues past the loaded window.

Threads keep Pi’s last-activity labels (such as `15m` or `3h`) and native status marks. Inbox has no count. Working, Settled, and Archive expand on open and close instantly; reduced motion skips the expansion.

The Pi icon opens Home. New and Search stay stacked. On expanded desktop the account sits to the left of the footer utilities; collapsed and phone layouts retain the title-bar account. The Layers button toggles Pi's original project/Things view, where the native Things filter and Pins are still available. The Inbox icon in the footer opens **Pi's requests inbox**; it is separate from the thread list's Inbox group.

Disable the plugin to restore Pi's standard sidebar. This doesn't alter session data. The plugin uses Pi's component and menu extension points and does not depend on Threads.
