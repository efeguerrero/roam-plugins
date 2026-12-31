# Studio Schedule

Send one plain-text message to a session’s main agent later, even if your phone is offline or the browser is closed. Turn on **Studio Schedule** and **Studio Primitives** in Pi’s Plugins page. Studio Sidebar, Composer and Theme are optional.

## Schedule, edit or cancel

1. Choose **Schedule message…** from an existing session’s **…** menu, or open the session and use **⌘K** (**Ctrl+K** elsewhere) → **Schedule message…**.
2. Keep **Continue where you left off.** or write your own instructions. Choose a local date and time, or use the 1, 3 or 5 hour shortcuts. For a usage reset, allow a few extra minutes.
3. Press **Schedule**. Once the dialog closes after saving, you can disconnect. Reopen the same action to review the message, **Save changes** or **Cancel schedule**. Closing without saving leaves any existing schedule alone.

Each person can have one pending message per session. Only you see yours before delivery. Once sent, it appears under your name in that session, including for anyone sharing it. It uses the session’s current main conversation, permissions, model and tools. If the agent is working, the message waits behind that run. The composer and its draft are untouched.

## When it runs

- The time is saved as an instant, so switching devices or time zones doesn’t move it. For on-time delivery the Pi server must be running, its machine awake, and the model reachable for the agent to answer. Your client and its Tailscale connection aren’t needed.
- Pending schedules survive restarts. If Pi was asleep, stopped, or the plugin was disabled, it catches up for up to **12 hours** after the chosen time. Cancel first if you don’t want a message to run on re-enable.
- You need Send permission both when scheduling and at delivery. An archived session or lost access at delivery prevents sending. If the schedule is too old or delivery couldn’t be confirmed, reopen the action to review it. Check the chat before rescheduling.
- Scheduling makes no model calls. Delivery is a new message, not a guarantee that usage limits have reset or the agent will finish. There is no quota monitoring or automatic repeat.
