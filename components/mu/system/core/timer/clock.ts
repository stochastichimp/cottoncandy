// @mu-release 1.0.0
/* ══ cottoncandy core: a timer's value ═════════════════════
   Installed once, at components/mu/system/core/timer/clock.ts, with the
   Timer. A timer is three numbers a host can store as they are: when it
   was last started (nothing while it is paused), what it had counted
   before that, and when it was last seen. How long it has run is worked
   out from the clock each time it is asked, never counted up tick by
   tick, so a slept laptop, a frozen tab and a closed page lose nothing.
   A clock set back never takes time away: settle() keeps what was
   counted when the timer was last seen and carries on from the new time.
   Plain functions, no page and no React: a store or a server uses the
   same ones the hook does. */

/** A timer, as plain JSON: `null` where a host holds one is no timer at all. Times are ms since the epoch. */
export type TimerValue = {
  /** when it was last started; null while it is paused */
  startedAt: number | null;
  /** ms counted before that */
  held: number;
  /** when it was last known to be right */
  seenAt: number;
};
/** Where a timer stands. */
export type TimerState = "idle" | "running" | "paused";

export const timerState = (v: TimerValue | null | undefined): TimerState =>
  v ? (v.startedAt === null ? "paused" : "running") : "idle";
/** A new timer, running from `now`. */
export const startTimer = (now: number, held = 0): TimerValue => ({ startedAt: now, held, seenAt: now });
/** How long it has run, in ms, without its pauses. Never under 0, and never less than when it was last seen. */
export function elapsedOf(v: TimerValue | null | undefined, now: number) {
  if (!v) return 0;
  return v.held + (v.startedAt === null ? 0 : Math.max(0, Math.max(now, v.seenAt) - v.startedAt) || 0);
}
/** The clock went back if `now` is before the timer was last seen: what it had counted is kept, and it runs on from
 *  `now`. Otherwise only `seenAt` moves on. */
export function settle(v: TimerValue, now: number): TimerValue {
  if (v.startedAt === null || now >= v.seenAt) return { ...v, seenAt: Math.max(now, v.seenAt) };
  return { startedAt: now, held: elapsedOf(v, v.seenAt), seenAt: now };
}
export function pauseTimer(v: TimerValue, now: number): TimerValue {
  const s = settle(v, now);
  return { startedAt: null, held: elapsedOf(s, now), seenAt: now };
}
export const resumeTimer = (v: TimerValue, now: number): TimerValue =>
  v.startedAt === null ? { startedAt: now, held: v.held, seenAt: now } : settle(v, now);
/** A value read from storage, or null when it isn't one. */
export function readTimer(x: unknown): TimerValue | null {
  const v = x as TimerValue | null;
  const ms = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0;
  return v && typeof v === "object" && ms(v.held) && ms(v.seenAt) && (v.startedAt === null || ms(v.startedAt))
    ? v
    : null;
}
