// @mu-release 1.0.0
/* ══ cottoncandy core: the state words ═════════════════════
   Installed once, at components/mu/system/core/states.ts. The one set
   of words every system part uses for where a thing stands: a run, a
   process, a connection, a screen, and anything a person can press.
   Types only, no markup. The page that explains them is states.md. */

/** Where a run stands: the four, as core marks has them. */
export type RunState = "done" | "running" | "asking" | "failed";

/** Where any process stands: a run's four, plus waiting to start, queued, paused, stopped and stale (its last news too
 *  old to trust: core marks draws it). `data-state` carries one of these. */
export type ProcessState = RunState | "idle" | "queued" | "paused" | "stopped" | "stale";

/** Where the link to the server stands. */
export type Connection = "online" | "connecting" | "reconnecting" | "offline" | "blocked";

/** Where a screen's load stands: these four, no more. Read-only is a permission, not a state (a read-only screen can
 *  be empty or failed too): it is its own `readOnly` prop, written as `data-readonly` on the screen or block root.
 *  The worst content is a fixture, not a state an app is in: it is only a demo's `look.states` entry, never a prop.
 *  A screen writes its state as `data-mu-screen`, never `data-state` (that carries ProcessState words only). */
export type ScreenState = "ready" | "empty" | "loading" | "failed";

/** Where a block's region stands: a load's two words, then a run's four. A block writes it as `data-region`, its one
 *  `region` prop, so a host and its tests reach every one; read-only is its own `readOnly` prop, as on a screen.
 *  `failed` is the run's (its content stays); a load that failed is the block's own `loadFailed` prop, and a block
 *  with no run rests on `done` (states.md). */
export type Region = "empty" | "loading" | RunState;

/** Anything a person can press: off, and why (the core Key and MenuItem draw the reason). */
export type Pressable = { disabled?: boolean; reason?: string };
