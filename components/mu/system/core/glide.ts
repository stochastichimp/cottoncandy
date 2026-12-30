"use client";
// @mu-release 1.0.0

/* ══ cottoncandy core: the glide ═══════════════════════════
   Installed once, at components/mu/system/core/glide.ts. How a drawn
   picture follows its figures: every place, length and shade goes to its
   new value on one spring that never passes it, and turns round midway
   when the figure changes again. core-moment acts out one change from
   start to end; this is for a picture a hand is on.

   One table for every screen: SPRING (how firmly each kind of thing
   goes) and FADE (how fast each kind of shade does), so two charts beside
   each other move as one.

   How much a page moves is one setting, `useMovement`: full; calm (what a
   person changed still moves, nothing moves by itself); off (everything is
   at its end at once). A visitor who asked their device for less motion
   gets off, whatever the setting. It is set on the screen root (`motion`
   on the Screen; `motionOf` turns the setting into it).

   `useArrive` is a picture that opens once: a screen asks for it by a
   name, and it plays the first time that name is on screen in a visit,
   with full movement only. Left out, nothing opens. */

import { type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { stillAt, watchHooks } from "./motion";

/** How firmly a thing goes to its new place; the damping is always the one that never passes it. */
export const SPRING = {
  row: 110,
  count: 150,
  bar: 190,
  marker: 120,
  dot: 78,
  hover: 210,
  end: 190,
  follow: 75,
  list: 90,
  /** A part that opens in its place, one that closes, and what a hand draws and lets go. */
  open: 36,
  shut: 64,
  hand: 676,
} as const;
/** How fast a shade goes to its new one, a second. */
export const FADE = { hover: 18, dim: 10, grip: 20, note: 8, off: 7 } as const;

/** How long one movement takes, in seconds: a change a person chose, a bigger one (something breaks and mends), one
 * small step, what is pointed at, and what follows a hand. */
export const LONG = { change: 0.7, big: 0.9, step: 0.35, hover: 0.22, hand: 0.16 } as const;

/* ── a trip: from where it is to where it goes, slow at both ends ── */
/** One value on its way: where it is, its speed and how that changes, and the curve it is on. */
export type Trip = {
  x: number;
  v: number;
  a: number;
  to: number;
  /** Seconds since it was sent, how long it takes, and how long it waits first. */
  t: number;
  long: number;
  wait: number;
  curve: readonly [number, number, number, number, number, number];
};
export const trip = (x: number): Trip => ({ x, v: 0, a: 0, to: x, t: 0, long: 0, wait: 0, curve: [x, 0, 0, 0, 0, 0] });
/** Sends it somewhere else, from where it is and with the speed it has. One that is already moving doesn't wait. */
export function sendTo(p: Trip, to: number, long: number, wait = 0) {
  if (p.to === to) return;
  const still = !p.v && !p.a;
  const all = still ? long : long + wait;
  const [d, v, a] = [to - p.x, p.v * all, (p.a * all * all) / 2];
  // the one curve of its kind that leaves as it is moving now and arrives at rest: from rest it is the moment's own
  p.curve = [p.x, v, a, 10 * d - 6 * v - 3 * a, -15 * d + 8 * v + 3 * a, 6 * d - 3 * v - a];
  p.to = to;
  p.t = 0;
  p.long = all;
  p.wait = still ? wait : 0;
}
/** Puts it there at once. */
export function putAt(p: Trip, x: number) {
  Object.assign(p, trip(x));
}
/** `sec` seconds on. True while it is still under way. */
export function along(p: Trip, sec: number): boolean {
  if (p.x === p.to && !p.v && !p.a) return false;
  p.t += sec;
  const u = (p.t - p.wait) / p.long;
  if (!(u < 1)) {
    putAt(p, p.to);
    return false;
  }
  if (u <= 0) return true;
  const [x, v, a, b, c, d] = p.curve;
  p.x = x + u * (v + u * (a + u * (b + u * (c + u * d))));
  p.v = (v + u * (2 * a + u * (3 * b + u * (4 * c + u * 5 * d)))) / p.long;
  p.a = (2 * a + u * (6 * b + u * (12 * c + u * 20 * d))) / (p.long * p.long);
  return true;
}

type Key = string | number;
/** What a picture draws, each value under a key of its own. */
export type Glides = {
  /** Opens a frame, `dt` ms long; Infinity lands everything. */
  frame: (dt: number) => void;
  /** Where the value under `key` stands now, on its way to `to`. New, it starts at `from` (at `to`, left out). */
  spring: (key: Key, to: number, firm: number, from?: number) => number;
  /** The same for a shade, 0 to 1. */
  fade: (key: Key, to: number, fast: number, from?: number) => number;
  /** The same on a trip of `long` seconds: every one sent in a frame lands in the same one. */
  go: (key: Key, to: number, long: number, from?: number) => number;
  /** Where it stands, read without moving it; 0 when it never was. */
  at: (key: Key) => number;
  /** Puts a value somewhere at once. */
  set: (key: Key, at: number) => void;
  /** True when nothing read this frame is on its way. */
  landed: () => boolean;
};

/** A picture's values. Keep one for each canvas. */
export function glides(): Glides {
  const all = new Map<Key, Trip>();
  let s = 0;
  let rest = true;
  const of = (key: Key, from: number) => {
    let g = all.get(key);
    if (!g) {
      g = trip(from);
      all.set(key, g);
    }
    return g;
  };
  return {
    frame: (dt) => {
      s = dt / 1000;
      rest = true;
    },
    spring: (key, to, firm, from = to) => {
      const g = of(key, from);
      const w = Math.sqrt(firm);
      const d = g.x - to;
      const c = g.v + w * d;
      const e = Math.exp(-w * s);
      // the spring's own curve, not a step along it: the same at any frame rate
      g.x = s === Infinity ? to : to + (d + c * s) * e;
      g.v = s === Infinity ? 0 : (g.v - w * c * s) * e;
      if (Math.abs(g.x - to) < 0.01 && Math.abs(g.v) < 0.1) {
        g.x = to;
        g.v = 0;
      } else rest = false;
      return g.x;
    },
    fade: (key, to, fast, from = to) => {
      const g = of(key, from);
      g.x = to + (g.x - to) * Math.exp(-fast * s);
      if (Math.abs(g.x - to) < 0.004) g.x = to;
      else rest = false;
      return g.x;
    },
    go: (key, to, long, from = to) => {
      const g = of(key, from);
      sendTo(g, to, long);
      if (along(g, s)) rest = false;
      return g.x;
    },
    set: (key, x) => putAt(of(key, x), x),
    at: (key) => all.get(key)?.x ?? 0,
    landed: () => rest,
  };
}

/* ── how much a page moves ── */
export type Movement = "full" | "calm" | "off";
export const MOVEMENTS = ["full", "calm", "off"] as const satisfies readonly Movement[];
/** The Screen's `motion` for a setting. */
export const motionOf = (m: Movement) => (m === "off" ? "reduce" : m === "calm" ? "calm" : undefined);
/** The setting where `el` stands, read once. */
export const movementAt = (el?: Element | null): Movement =>
  stillAt(el) ? "off" : el?.closest('[data-mu-motion="calm"]') ? "calm" : "full";
/** The setting where a piece stands, as it changes. Full on the server. */
export function useMovement(el: RefObject<Element | null>): Movement {
  return useSyncExternalStore(
    watchHooks,
    () => movementAt(el.current),
    () => "full",
  );
}

/* ── a picture that opens once ── */
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
const opened = new Set<string>();
/** The seconds since a picture opened, for the frame being drawn: Infinity once it is open, and always when `name` is
 * left out, was shown before in this visit, or the page doesn't move by itself. */
export function useArrive(el: RefObject<Element | null>, name?: string): () => number {
  const from = useRef<number>(undefined);
  useIso(() => {
    if (from.current !== undefined) return;
    const plays = !!name && !opened.has(name) && !document.hidden && movementAt(el.current) === "full";
    if (name) opened.add(name);
    from.current = plays ? performance.now() : Number.NEGATIVE_INFINITY;
  });
  return useCallback(
    () => (from.current === undefined ? Number.POSITIVE_INFINITY : (performance.now() - from.current) / 1000),
    [],
  );
}

/* ── the page after its picture ── */
const due = new Map<object, () => void>();
const ROOM = 4; // ms of drawing the page may take from one frame
let frame = 0;
const draw = () => {
  frame = 0;
  const from = performance.now();
  for (const [key, job] of due) {
    due.delete(key);
    job();
    if (performance.now() - from > ROOM) break;
  }
  if (due.size) frame = requestAnimationFrame(draw);
};
/** `value` as the words round a picture show it: the picture has the new one at once, they have it a frame or two
 * later, each part of the page in a frame of its own. Keep `value` the same object while nothing changed. `holds`
 * is asked in each frame: while it says so, they wait. */
export function useAfter<T>(value: T, holds?: () => boolean): T {
  const [shown, show] = useState(value);
  const [me] = useState(() => ({}));
  const wait = useRef(holds);
  useIso(() => {
    wait.current = holds;
  });
  useEffect(() => {
    if (Object.is(shown, value)) return;
    // a page nobody sees draws no frames
    if (document.hidden) {
      const id = setTimeout(() => show(() => value));
      return () => clearTimeout(id);
    }
    const job = () => {
      if (wait.current?.()) requestAnimationFrame(ask);
      else flushSync(() => show(() => value));
    };
    const ask = () => {
      if (!on) return;
      due.set(me, job);
      // the picture has the first frame to itself
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(draw);
        });
    };
    let on = true;
    ask();
    return () => {
      on = false;
      due.delete(me);
    };
  }, [value, shown, me]);
  return shown;
}

const nothing = () => () => {};
/** How many of a page's `count` parts stand now: `step` at first and as many more in each frame, so a page or a
 * sheet that opens holds no frame up. All of them at once on the server, in a page that came from it, and where
 * nobody looks. */
export function useInTurn(count: number, step = 1): number {
  const came = useSyncExternalStore(
    nothing,
    () => false,
    () => true,
  );
  const [n, more] = useState(() => (came || document.hidden || step >= count ? Number.POSITIVE_INFINITY : step));
  useEffect(() => {
    if (n === Number.POSITIVE_INFINITY) return;
    const id = requestAnimationFrame(() => more(n + step >= count ? Number.POSITIVE_INFINITY : n + step));
    return () => cancelAnimationFrame(id);
  }, [n, count, step]);
  return n;
}

const PAUSE = 60; // ms
/** What is pointed at, told a moment later: from one row to the next it goes over at once, and nothing goes out
 * between. */
export function usePoint<T>(tell: (at: T) => void): (at: T) => void {
  const said = useRef(tell);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useIso(() => {
    said.current = tell;
  });
  useEffect(() => () => clearTimeout(timer.current), []);
  return useCallback((at: T) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => said.current(at), PAUSE);
  }, []);
}
