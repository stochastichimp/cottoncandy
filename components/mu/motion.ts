"use client";

/* ══ cottoncandy motion ════════════════════════════════════
   Installed once, at components/mu/motion.ts. Blocks import it
   by relative path (`from "../motion"`). Same contract as
   foundation.css: names are append-only, values are frozen. */

import { type RefObject, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";

/* ── which foundation this is ──────────────────────────────
   The date foundation.css, motion.ts and sounds.ts last changed,
   so a buyer (and support) can tell which foundation an app has.
   The registry prints it as the foundation item's meta.version;
   `pnpm check` fails a branch that changes the foundation without
   moving it forward. It is a line of the source, not code, so it
   costs no bytes in the app.
   FOUNDATION_VERSION 2026-12-03 */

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
/* glide's CSS twin is in foundation.css: `var(--mu-glide)
   var(--mu-ease-glide)` is this spring sampled as linear() over the
   600ms it takes to settle, so CSS and JS share one spring. Read it
   with a fallback (`var(--mu-ease-glide, var(--mu-ease-out))`): it
   came after launch. It costs no bytes here. */

/* ── the tune knob: 0..100 → a spring ──────────────────────
   50 is the shipped feel, so the middle of the range changes
   nothing. Both ends must ship: 0 is calm and arrives without
   overshoot; 100 is lively, and its overshoot is over before
   you can read it. The knob sets BOUNCE, because that is what a
   person is choosing; the duration shortens a little as it
   livens up so the lively end never drags. */
export function tuned(tune = 50) {
  const t = Math.min(100, Math.max(0, tune)) / 100;
  return { type: "spring" as const, visualDuration: 0.4 - t * 0.12, bounce: t * 0.5 };
}

/* ── stagger ───────────────────────────────────────────────
   Per-item step; keep the whole cascade
   under 0.4s, and stagger only the first few items. */
export const stagger = { item: 0.035 } as const;

/* ── reduced motion ────────────────────────────────────────
   True when the visitor asks for less motion. It subscribes to
   the media query, so turning the setting on mid-visit stills the
   JS the same moment the CSS tokens go to 0. On the server, and
   on the first client render while hydrating, it is false, so the
   markup matches; it flips right after if the visitor asked. A
   still block reaches the same final state, instantly or with a
   short fade. */
const LESS_MOTION = "(prefers-reduced-motion: reduce)";
const watchStill = (change: () => void) => {
  const q = matchMedia(LESS_MOTION);
  q.addEventListener("change", change);
  return () => q.removeEventListener("change", change);
};
export function useStill(): boolean {
  return useSyncExternalStore(
    watchStill,
    () => matchMedia(LESS_MOTION).matches,
    () => false,
  );
}

/* ── the CSS tokens, for motion's JS clock ─────────────────
   The same values as foundation.css (`pnpm check` compares them),
   in seconds, for motion/react and frame loops. Under reduced
   motion the CSS tokens go to 0 but these can't, so pass
   `{ duration: 0 }` when still. */
export const time = { press: 0.1, fast: 0.15, enter: 0.2, morph: 0.3 } as const;
export const ease = { out: [0.23, 1, 0.32, 1], inOut: [0.77, 0, 0.175, 1] } as const;

/* ── swap, don't overlap (MOTION, Always) ──────────────────
   When one thing replaces another, the old leaves in --mu-fast
   and the new arrives 70ms later in --mu-enter, both ease-out,
   so two are never legible at once. */
export const swap = {
  leave: { duration: time.fast, ease: ease.out },
  arrive: { duration: time.enter, delay: 0.07, ease: ease.out },
} as const;

type Spring = (typeof spring)[keyof typeof spring] | ReturnType<typeof tuned>;

/* The transition to hand to motion: instant when still, otherwise
   the tuned spring for a number (tuned(50) is the shipped feel) or
   the named spring itself. */
export const settle = (still: boolean, how: number | Spring = 50) =>
  still ? ({ duration: 0 } as const) : typeof how === "number" ? tuned(how) : how;

/* ── canvas colours ────────────────────────────────────────
   A canvas can't read CSS variables while it paints. This keeps
   the named variables of an element in a ref, read once on mount
   and again whenever the theme changes (a class, data-theme or
   style on <html>, or the system scheme), so paint calls stay
   cheap and still follow light and dark. */
export function useCssVars<T extends string>(el: RefObject<Element | null>, names: readonly T[]) {
  const out = useRef({} as Record<T, string>);
  const key = names.join(" ");
  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const list = key.split(" ") as T[];
    const read = () => {
      const cs = getComputedStyle(node);
      for (const n of list) out.current[n] = cs.getPropertyValue(n).trim();
    };
    read();
    const watch = new MutationObserver(read);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", read);
    return () => {
      watch.disconnect();
      scheme.removeEventListener("change", read);
    };
  }, [el, key]);
  return out;
}

/* ── the latest value, for loops and timers ────────────────
   A frame loop or timer needs the newest prop or handler without
   restarting. The ref is updated after each render (never during
   it, which React's lint forbids), before any effect runs. */
export function useLatest<T>(value: T) {
  const ref = useRef(value);
  useLayoutEffect(() => {
    ref.current = value;
  });
  return ref;
}

/* ── a duration token, in ms ───────────────────────────────
   Reads a timing variable (--mu-fast, --mu-morph…) as the element
   sees it, so a timer can end with the CSS transition it follows,
   including 0ms under reduced motion, when no transitionend fires. */
export function durationOf(el: Element | null, name: string, fallback = 0) {
  if (!el) return fallback;
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  const n = parseFloat(v) * (/[^m]s$/.test(v) ? 1000 : 1); // "0.3s" is seconds; "300ms" and a bare number are ms
  return Number.isFinite(n) ? n : fallback;
}
