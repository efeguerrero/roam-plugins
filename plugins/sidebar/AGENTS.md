# Studio Sidebar · `studio.sidebar`

Read the [root guide](../../AGENTS.md), [Primitives guide](../primitives/AGENTS.md), and [plugin README](README.md). Follow `ui-sh` before designing or editing the rail.

- Own only `RailView`, `RailFootView`, and the Settle/Unsettle menu contributions. Reuse host row/view tokens and keep settings, requests, project browsing, archive, drag mentions, screen navigation and permissions in Pi. Do not copy the reference Threads plugin or import private Pi modules. Keep the account link available in native chrome outside the expanded desktop footer.
- Status is a projection of live Pi activity and the viewer's own settle mark. Do not modify pins, workspace metadata, the transcript or native Archive when settling. Show requests and live work even if the person has not paged through idle history. Tests should cover classification and the native menu path.
- The [browser test](../../test/sidebar.test.ts) uses a separate Pi and saves previews to `.preview/`. Verify expanded/collapsed desktop and the phone drawer. Run the root build, `npm run check`, and tests before handing off.
