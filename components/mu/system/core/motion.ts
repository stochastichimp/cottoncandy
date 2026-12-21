"use client";
// @mu-release 1.0.0

/* ══ cottoncandy core: motion ══════════════════════════════
   Installed once, at components/mu/system/core/motion.ts. The motion
   helpers a system piece needs, on the system side: the core and
   what stands on it import these (`from "./motion"` in the core,
   `from "../core/motion"` beside it), never the showpieces'
   components/mu/motion.ts. The same helpers with the same values as
   that file (the springs, the timings and the curves are equal), so a
   page with both moves as one.
   A system piece may also use the npm `motion` package. */

import { type RefObject, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";

/* ── named springs, written as how they FEEL ───────────────
   visualDuration is how long it looks like it takes; bounce is
   how much it overshoots (0 = none). Ordinary controls never
   bounce, so nothing jitters; only a moment that should feel
   alive gets bounce. */
export const spring = {
  /* Glide: arrives with no overshoot. Toggles, thumbs, panels. */
  glide: { type: "spring", visualDuration: 0.3, bounce: 0 },
  /* Pop: one confident overshoot, then still. Badges, a knob landing. */
  pop: { type: "spring", visualDuration: 0.35, bounce: 0.35 },
} as const;
/* glide's CSS twin is in core/tokens.css: `var(--mu-glide)
   var(--mu-ease-glide)` is this spring sampled as linear() over the
   600ms it takes to settle, so CSS and JS share one spring. */

/* ── the tune knob: 0..100 → a spring ──────────────────────
   50 is the shipped feel. 0 is calm and arrives without overshoot;
   100 is lively, and its overshoot is over before you can read it.
   The duration shortens a little as it livens up. */
function tuned(tune = 50) {
  const t = Math.min(100, Math.max(0, tune)) / 100;
  return { type: "spring" as const, visualDuration: 0.4 - t * 0.12, bounce: t * 0.5 };
}

/* ── reduced motion ────────────────────────────────────────
   True when the visitor asks for less motion, or the app does:
   data-mu-motion="reduce" on <html> or on the screen root
   (core-screen), and on a float carried from one (STILL_ROOT, the
   same roots core/tokens.css stills; on any other element the
   attribute does nothing). It follows the media query and the
   attribute through the page's one watch (watchHooks), so a change
   mid-visit stills the JS the same moment the CSS tokens go to 0.
   Pass the piece's root: only the roots above it count, so one
   reduced screen stills what is inside it and nothing else. Before
   the root is drawn (and for a read with no element) only <html> and
   a screen root count. On the server, and on the first client render
   while hydrating, it is false, so the markup matches; it flips right
   after if the visitor asked. */
const LESS_MOTION = "(prefers-reduced-motion: reduce)";
/** The roots where an app's own "reduce motion" (`data-mu-motion="reduce"`) is honoured: `<html>`, the screen root and
 * a float carried from one. core/tokens.css stills the same (the rules check holds the two equal). */
export const STILL_ROOT = '[data-mu-motion="reduce"]:is(:root, .mu-screen, [data-mu-layer], .mu-toasts)';
// with no element: <html> and a screen root, never a float (a carried copy speaks for its float alone)
const PAGE_STILL = '[data-mu-motion="reduce"]:is(:root, .mu-screen)';

/* calls back on a theme, light or motion change: <html>'s class, data-theme or style, a data-mu-light or one of the
   system's hooks (a night or day, a palette, a motion) anywhere, the scheme, the motion query. One watch for the
   page, shared by every caller (useStill, useCssVars, the light engine), set up with the first and let go with the
   last */
const watchers = new Set<() => void>();
let off: (() => void) | undefined;
export function watchHooks(cb: () => void) {
  watchers.add(cb);
  if (!off) {
    const all = () => {
      for (const f of watchers) f();
    };
    // one observer: <html>'s own night (class, data-theme, style), and the hooks anywhere, <html> included
    const m = new MutationObserver(all);
    m.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    m.observe(document, {
      attributes: true,
      subtree: true,
      attributeFilter: ["data-mu-light", "data-mu-theme", "data-mu-surface", "data-mu-motion"],
    });
    // each list is our own, so its onchange is ours alone
    const qs = ["(prefers-color-scheme: dark)", LESS_MOTION].map(matchMedia);
    for (const q of qs) q.onchange = all;
    off = () => {
      m.disconnect();
      for (const q of qs) q.onchange = null;
      off = undefined;
    };
  }
  return () => {
    watchers.delete(cb);
    if (!watchers.size) off?.();
  };
}
/** Still now, for a one-off read outside React (a shake, a scroll): the media query, or an app's `data-mu-motion` on
 * a root above `el` (without one, on `<html>` or a screen root). */
export const stillAt = (el?: Element | null) =>
  matchMedia(LESS_MOTION).matches || !!(el ? el.closest(STILL_ROOT) : document.querySelector(PAGE_STILL));
/** Still where `el` (the piece's root) sits: the visitor's setting, or a reduced root above it. Without `el`, still
 * on `<html>` or a screen root, as before the ref came; pass the root. */
export function useStill(el?: RefObject<Element | null>): boolean {
  return useSyncExternalStore(
    watchHooks,
    () => stillAt(el?.current),
    () => false,
  );
}

/* ── the CSS tokens, for motion's JS clock ─────────────────
   The same values as the timing tokens, in seconds, for
   motion/react and frame loops. Under reduced motion the CSS
   tokens go to 0 but these can't, so pass `{ duration: 0 }` when
   still. */
export const time = { press: 0.1, fast: 0.15, enter: 0.2, morph: 0.3 } as const;
export const ease = { out: [0.23, 1, 0.32, 1], inOut: [0.77, 0, 0.175, 1] } as const;

type Spring = (typeof spring)[keyof typeof spring] | ReturnType<typeof tuned>;

/* The transition to hand to motion: instant when still, otherwise
   the tuned spring for a number (50 is the shipped feel) or the
   named spring itself. */
export const settle = (still: boolean, how: number | Spring = 50) =>
  still ? ({ duration: 0 } as const) : typeof how === "number" ? tuned(how) : how;

/* ── canvas colours ────────────────────────────────────────
   A canvas can't read CSS variables while it paints. This keeps
   the named variables of an element in a ref, read once on mount
   and again whenever the theme changes (the page's one watch:
   watchHooks), so paint calls stay cheap and still follow light and
   dark. */
export function useCssVars<T extends string>(el: RefObject<Element | null>, names: readonly T[]) {
  const out = useRef({} as Record<T, string>);
  const key = names.join(" ");
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const read = () => {
      const cs = getComputedStyle(node);
      for (const n of key.split(" ") as T[]) out.current[n] = cs.getPropertyValue(n).trim();
    };
    read();
    return watchHooks(read);
  }, [el, key]);
  return out;
}

/* ── the latest value, for loops and timers ────────────────
   A frame loop or timer needs the newest prop or handler without
   restarting. The ref is updated after each render (never during
   it), before any effect runs. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

/* ── a duration token, in ms ───────────────────────────────
   Reads a timing variable (--mu-fast, --mu-row…) as the element
   sees it, so a timer can end with the CSS transition it follows,
   including 0ms under reduced motion, when no transitionend fires. */
export function durationOf(el: Element | null, name: string, fallback = 0) {
  if (!el) return fallback;
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  const n = parseFloat(v) * (/[^m]s$/.test(v) ? 1000 : 1); // "0.3s" is seconds; "300ms" and a bare number are ms
  return Number.isFinite(n) ? n : fallback;
}
