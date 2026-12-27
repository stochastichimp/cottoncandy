"use client";
// @mu-release 1.0.0

/* ══ Timer ═════════════════════════════════════════════════
   A clock you start, pause, resume and stop, and the readout that shows
   it: 1:42:16, in figures that never shift. The value is the host's or
   the hook's own (clock.ts); given `persist`, a reload, a closed page or
   another tab finds it still running. One tick serves every readout on
   the page, on the second, so two of them never disagree, and a page with
   nothing running has no tick at all.

   Time is read from the clock, so sleep and a frozen tab count. When the
   page has heard nothing for a while (sleep, a closed page, a clock set
   forward) `gap` says from when to when, so an app can ask whether the
   timer should have stopped. A clock set back never takes time away.

   The readout's dot is mint while it runs, amber while it is paused; its
   place is kept in both, so a state never moves the figures. A screen
   reader hears the time in words and is not told every second. */

import "../tokens.css";
import "./timer.css";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import { formatDuration, formatNumber } from "../format";
import { fill, useWords } from "../language";
import { useLocale } from "../locale";
import { useLatest } from "../motion";
import {
  elapsedOf,
  pauseTimer,
  readTimer,
  resumeTimer,
  settle,
  startTimer,
  type TimerState,
  type TimerValue,
  timerState,
} from "./clock";

/* ── the page's one tick ── on the second, only while something listens. Every reader takes the same moment: the
   second that began, never the few ms after it a timeout really ran, so no readout skips or repeats one */
const SECOND = 1000;
const listeners = new Set<() => void>();
const second = () => Math.floor(Date.now() / SECOND) * SECOND;
let at = 0;
let beat: ReturnType<typeof setTimeout> | undefined;
const wind = () => {
  beat = setTimeout(tick, SECOND - (Date.now() % SECOND) + 1);
};
function tick() {
  clearTimeout(beat);
  at = second();
  for (const fn of listeners) fn();
  if (listeners.size) wind();
}
const awake = () => {
  if (document.visibilityState === "visible") tick();
};
function listen(fn: () => void) {
  if (!listeners.size) {
    at = second();
    wind();
    document.addEventListener("visibilitychange", awake);
    addEventListener("focus", awake);
  }
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
    if (listeners.size) return;
    clearTimeout(beat);
    document.removeEventListener("visibilitychange", awake);
    removeEventListener("focus", awake);
  };
}
const quiet = () => () => {};
const read = () => {
  if (!listeners.size) at = second();
  return at;
};
/** The moment now, in ms, on the second, from the page's one tick; `null` on the server and while hydrating. With
 *  `on` false it stands still. */
export const useSecond = (on = true): number | null => useSyncExternalStore(on ? listen : quiet, read, () => null);

/* ── the hook ── */
/** The page heard nothing between these two moments. */
export type TimerGap = { from: number; to: number };
export type TimerOptions = {
  /** The timer, held by the host (null for none); pair it with `onValueChange`. */
  value?: TimerValue | null;
  defaultValue?: TimerValue | null;
  /** Called on a start, a pause, a resume and a stop, and when a clock set back made it settle. */
  onValueChange?: (value: TimerValue | null) => void;
  /** Keeps the hook's own timer in this browser under this name: a reload, a closed page and another tab find it. */
  persist?: string;
  /** A host's clock against this browser's, in ms (a server's time less Date.now()), so a wrong clock counts right. */
  offset?: number;
};
export type TimerControl = {
  value: TimerValue | null;
  state: TimerState;
  /** A time the page heard nothing (sleep, a closed page, a clock set forward): it was counted. `clearGap` once said. */
  gap: TimerGap | null;
  clearGap: () => void;
  start: () => void;
  pause: () => void;
  resume: () => void;
  /** Ends it and answers how long it ran, in ms. */
  stop: () => number;
  /** How long it has run, in ms, now. */
  elapsed: () => number;
};
// a hidden tab's timers may run once a minute; past two, the page was not running
const GAP = 120_000;
// how often a running one writes that it was seen
const SEEN = 15_000;

export function useTimer(options: TimerOptions = {}): TimerControl {
  const { persist, offset = 0, onValueChange } = options;
  const controlled = options.value !== undefined;
  const [own, setOwn] = useState<TimerValue | null>(options.defaultValue ?? null);
  const value = controlled ? (options.value ?? null) : own;
  const [gap, setGap] = useState<TimerGap | null>(null);
  const latestRef = useLatest({ value, onValueChange, controlled, offset });
  const slot = persist && `mu-timer:${persist}`;
  const now = useCallback(() => Date.now() + latestRef.current.offset, [latestRef]);
  const save = useCallback(
    (v: TimerValue | null) => {
      if (!slot) return;
      try {
        if (v) localStorage.setItem(slot, JSON.stringify(v));
        else localStorage.removeItem(slot);
      } catch {
        // a private window or a full store: the timer runs on in this page
      }
    },
    [slot],
  );
  const set = useCallback(
    (v: TimerValue | null, tell = true) => {
      // the next call in the same turn (a stop right after a pause) reads this one, before the render
      latestRef.current.value = v;
      if (!latestRef.current.controlled) setOwn(v);
      save(v);
      if (tell) latestRef.current.onValueChange?.(v);
    },
    [latestRef, save],
  );
  // what a reload, a closed page or another tab left
  useEffect(() => {
    if (!slot || latestRef.current.controlled) return;
    const load = (text: string | null) => {
      let v: TimerValue | null = null;
      try {
        v = text ? readTimer(JSON.parse(text)) : null;
      } catch {
        // spoilt: no timer
      }
      const t = now();
      if (v && v.startedAt !== null && t - v.seenAt > GAP) setGap({ from: v.seenAt, to: t });
      latestRef.current.value = v && settle(v, t);
      setOwn(latestRef.current.value);
    };
    try {
      const kept = localStorage.getItem(slot);
      if (kept) load(kept);
    } catch {
      return;
    }
    const heard = (e: StorageEvent) => {
      if (e.key === slot) load(e.newValue);
    };
    addEventListener("storage", heard);
    return () => removeEventListener("storage", heard);
  }, [slot, now, latestRef]);
  // while it runs: the clock set back is settled, a long silence is said, and a kept one is marked as seen
  const running = value?.startedAt != null;
  useEffect(() => {
    if (!running) return;
    let seen = now();
    let wrote = seen;
    const watch = () => {
      const v = latestRef.current.value;
      if (!v) return;
      const t = now();
      if (t < seen - SECOND) set(settle({ ...v, seenAt: seen }, t));
      else {
        if (t - seen > GAP) setGap({ from: seen, to: t });
        if (t - wrote >= SEEN) {
          wrote = t;
          save({ ...v, seenAt: t });
        }
      }
      seen = t;
    };
    const leave = () => {
      const v = latestRef.current.value;
      if (v) save(settle(v, now()));
    };
    const off = listen(watch);
    addEventListener("pagehide", leave);
    return () => {
      off();
      removeEventListener("pagehide", leave);
    };
  }, [running, now, set, save, latestRef]);

  const start = useCallback(() => {
    setGap(null);
    set(startTimer(now()));
  }, [set, now]);
  const pause = useCallback(() => {
    const v = latestRef.current.value;
    if (v?.startedAt != null) set(pauseTimer(v, now()));
  }, [set, now, latestRef]);
  const resume = useCallback(() => {
    const v = latestRef.current.value;
    if (v && v.startedAt === null) set(resumeTimer(v, now()));
  }, [set, now, latestRef]);
  const elapsed = useCallback(() => elapsedOf(latestRef.current.value, now()), [now, latestRef]);
  const stop = useCallback(() => {
    const ran = elapsed();
    setGap(null);
    if (latestRef.current.value) set(null);
    return ran;
  }, [set, elapsed, latestRef]);
  const clearGap = useCallback(() => setGap(null), []);
  return { value, state: timerState(value), gap, clearGap, start, pause, resume, stop, elapsed };
}

/* ── the readout ── */
/** ms as a running time: 1:42:16, the hours always there so nothing moves when the first one passes; `short` leaves
 *  the seconds out (1:42), and `trimHours` the hours until there is one (7:00). In the locale's own figures. */
export function timerText(ms: number, at?: string, short = false, trimHours = false) {
  const s = Math.floor(Math.max(0, ms) / SECOND);
  const two = (n: number) => formatNumber(n, { minimumIntegerDigits: 2 }, at);
  const plain = (n: number) => formatNumber(n, { useGrouping: false }, at);
  const h = Math.floor(s / 3600);
  const m = Math.floor(s / 60) % 60;
  if (trimHours && !short && !h) return `${plain(m)}:${two(s % 60)}`;
  return `${plain(h)}:${two(m)}${short ? "" : `:${two(s % 60)}`}`;
}

export const TIMER_LABELS = {
  /** What a reader hears, by state; `{time}` is the time in words. */
  running: "{time}",
  paused: "Paused at {time}",
  idle: "Not running",
};
export type TimerLabels = typeof TIMER_LABELS;
/** The figures' type step in px: 13 in a bar or a row, 16 beside a title, 32 at the head of a panel. */
export const TIMER_SIZES = [13, 16, 32] as const;

export type TimerReadoutProps = Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  /** The timer to show; null shows 0:00:00, quiet. */
  value: TimerValue | null;
  size?: (typeof TIMER_SIZES)[number];
  /** The state's dot before it; on at 13 and 16. */
  dot?: boolean;
  /** Hours and minutes only (1:42). */
  short?: boolean;
  /** No hours until the first has passed (7:00, then 1:07:00), for what is mostly shorter; not with `short`. */
  trimHours?: boolean;
  /** The host's clock against this browser's, in ms, as `useTimer`'s. */
  offset?: number;
  /** A fixed moment (ms) to show it at, with no tick: a still, a picture, a printed page. */
  at?: number;
  labels?: Partial<TimerLabels>;
};
/** A timer's time, live. It ticks on its own, so the page round it never draws again. */
export const TimerReadout = forwardRef<HTMLSpanElement, TimerReadoutProps>(function TimerReadout(
  { value, size = 13, dot = size !== 32, short, trimHours, offset = 0, at, labels, className, ...rest },
  ref,
) {
  const words = useWords("core-timer", TIMER_LABELS, labels);
  const locale = useLocale();
  const state = timerState(value);
  const live = useSecond(state === "running" && at === undefined);
  // on the server it shows the time it was last seen, which both sides agree on
  const now = at ?? (live === null ? (value?.seenAt ?? 0) : live + offset);
  const ms = elapsedOf(value, now);
  // the minute in words, so a reader who asks hears it and one who doesn't is never interrupted
  const minutes = Math.floor(ms / 60_000) * 60;
  const said = formatDuration(minutes || Math.floor(ms / SECOND), "long", locale);
  return (
    <span
      data-slot="core-timer"
      role="timer"
      aria-label={fill(words[state], { time: said })}
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-running={state === "running" ? "" : undefined}
      data-paused={state === "paused" ? "" : undefined}
      data-size={size}
      className={cn("mu-timer", className)}
    >
      {dot && <span className="mu-timer-dot" aria-hidden="true" />}
      <span className="mu-timer-time" aria-hidden="true">
        {timerText(ms, locale, short, trimHours)}
      </span>
    </span>
  );
});
