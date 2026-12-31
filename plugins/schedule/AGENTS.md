# Studio Schedule · `studio.schedule`

Read the [repository guide](../../AGENTS.md), [usage](README.md) and [Primitives guide](../primitives/AGENTS.md). Follow `ui-sh` for UI work.

- Own only the `CodingRailActions` contribution, the active session command and their shared dialog. No composer hooks, row replacements, provider credentials, automation tools or browser timers for delivery.
- The server owns one persisted message per person/session. Take the sender from the authenticated principal, never a request field. Require Send at admission and again before `SessionControl.send`. A save creates a new revision. Serialize claims with edits and cancellation; reuse the claim id on recovery and queue behind work (`followUp`). Never log message text.
- Run the root build, check and test scripts. [Isolated tests](../../test/schedule.test.ts) exercise restart with no connected client, permission boundaries and the desktop/phone paths. Review `.preview/schedule-*.png`; never test delivery in a real conversation.
