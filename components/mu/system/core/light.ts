"use client";
// @mu-release 1.0.0

/* ══ cottoncandy core: the light engine ═══════════════════
   Installed once, at components/mu/system/core/light.ts. The drawn light of
   the agent kit, shared: one canvas drawn at the device's pixel
   ratio, its colours read from the --mu-* tokens where it sits (on
   mount, and again on a theme or light change), its frame loop
   running only while something works or still eases, and only on
   screen. A component keeps what it draws (engraved light or the
   pixel field, and what each colour means); the engine keeps the
   set-up, the clock and the light level.

   The light level is --mu-light (tokens.css): 1 expressive, 0.6 calm
   (the default), 0 still. At 1 a bloom is drawn as designed; below
   it, its radius is base × level held in 24–64 and its alpha scales
   by the level; still draws the 2px front with no bloom. One front
   per view (each [data-mu-light] host, or the page): when several
   canvases there are live, the newest carries the bloom and the others
   draw their edge alone. Every canvas on the page shares one watch on
   the theme and the light. */

import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLatest, watchHooks } from "./motion";

export type RGB = [number, number, number];
export const WHITE: RGB = [255, 255, 255];
/* the material, twins of tokens.css: the same values */
export const PITCH = 3; // px: one engraved line per 3px
export const CELL = 3; // px: a pixel-field cell
export const STEP = 4; // px: its pitch
export const FRONT = 2; // px: the one white front

/* a colour read from a token: any CSS colour (hex, rgb(), hsl(), oklch(), a named one), drawn once on a 1×1
   canvas and read back, cached by its string; one the canvas can't read is black */
const seen = new Map<string, RGB>();
let pen: CanvasRenderingContext2D | null | undefined;
export const hex = (s: string): RGB => {
  let c = seen.get(s);
  if (!c) {
    pen ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!pen) return [0, 0, 0];
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = "transparent";
    pen.fillStyle = s;
    pen.fillRect(0, 0, 1, 1);
    const d = pen.getImageData(0, 0, 1, 1).data;
    c = [d[0] ?? 0, d[1] ?? 0, d[2] ?? 0];
    seen.set(s, c);
  }
  return c;
};
export const mix = (a: RGB, b: RGB, t: number): RGB => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];
/* a canvas tint of a token's colour */
export const tint = (c: RGB, a: number) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${Math.max(0, Math.min(1, a))})`; // mu-ok: canvas tints a token's colour
/* a seeded hash, so a piece keeps its own field on every render */
export const hash = (a: number, b: number) => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = (h ^ (h >>> 13)) * 1274126177;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
export const seedOf = (s: string) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) | 0, 7);

/* ── the light level ── */
export const levelOf = (el: Element) => {
  const v = Number.parseFloat(getComputedStyle(el).getPropertyValue("--mu-light"));
  return Number.isFinite(v) ? Math.max(0, v) : 0.6;
};
/* a bloom's radius at a level */
export const bloomOf = (r: number, level: number) =>
  level >= 1 ? r : level <= 0 ? 0 : Math.min(64, Math.max(24, r * level));
/* the level's name, for a piece's data-light: what its CSS and its words switch on */
export const lightName = (level: number) => (level >= 1 ? "expressive" : level > 0 ? "calm" : "still");

/* one front per view (a [data-mu-light] host, or the page): the newest live front there carries the bloom */
const fronts = new Map<Element | null, object[]>();
const claim = (view: Element | null, k: object, on: boolean) => {
  const list = fronts.get(view) ?? [];
  const i = list.indexOf(k);
  if (i >= 0) list.splice(i, 1);
  if (on) list.push(k);
  if (list.length) fronts.set(view, list);
  else fronts.delete(view);
  return list.at(-1) === k || !list.includes(k);
};

/* calls back on a theme or light change: the page's one watch (core/motion.ts watchHooks), shared with useStill */
export const watchLight = watchHooks;

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
/* the level where a piece sits, as React state: a piece switches its words and its fold on it */
export function useLight(el: RefObject<Element | null>) {
  const [level, set] = useState(0.6);
  useIso(() => {
    const n = el.current;
    if (!n) return;
    const read = () => set(levelOf(n));
    read();
    return watchLight(read);
  }, [el]);
  return level;
}

/* ── the canvas ── */
export type Scene<C extends string = string> = {
  g: CanvasRenderingContext2D;
  W: number;
  H: number;
  night: boolean;
  level: number;
  /* this canvas carries the view's one bloom */
  lead: boolean;
  well: string;
  ink: Record<C, RGB>;
};
export type Engine<C extends string = string> = {
  /** the --mu-* colours it reads, by name ("mint", "lilac") */
  colors: readonly C[];
  /** move each drawn value toward its target over dt ms (Infinity lands it); true once all have landed */
  ease: (dt: number, s: Scene<C>) => boolean;
  /** paint one frame (t in seconds) */
  draw: (s: Scene<C>, t: number) => void;
  /** a front is live: it claims the view's bloom */
  live?: () => boolean;
};

/* a radial glow over the whole canvas: stops of [offset, colour, alpha] */
export const glow = (s: Scene, x: number, y: number, r: number, stops: [number, RGB, number][]) => {
  if (r <= 0) return;
  const q = s.g.createRadialGradient(x, y, 0, x, y, r);
  for (const [o, c, a] of stops) q.addColorStop(o, tint(c, a));
  s.g.fillStyle = q;
  s.g.fillRect(0, 0, s.W, s.H);
};
/* the front's bloom at the light level: as designed at 1, smaller and dimmer below, none when still or when
   another front in the view carries it */
export const bloom = (s: Scene, x: number, y: number, r: number, stops: [number, RGB, number][]) => {
  const k = Math.min(1, s.level);
  if (s.lead)
    glow(
      s,
      x,
      y,
      bloomOf(r, s.level),
      stops.map(([o, c, a]) => [o, c, a * k]),
    );
};

/* sets the canvas up and runs its clock; returns a stable kick that wakes the loop (each render kicks it too) */
export function useCanvas<C extends string>(
  cv: RefObject<HTMLCanvasElement | null>,
  engine: Engine<C>,
  still: boolean,
) {
  const e = useLatest(engine);
  const kick = useRef(() => {});
  useEffect(() => {
    const c = cv.current;
    const g = c?.getContext("2d");
    if (!c || !g) return;
    const me = {};
    const view = c.closest("[data-mu-light]");
    const s: Scene<C> = { g, W: 0, H: 0, night: false, level: 0.6, lead: true, well: "", ink: {} as Record<C, RGB> };
    const read = () => {
      const cs = getComputedStyle(c);
      // a picture's own colours are its item's (`--future-hills-sky`), the rest are the core's
      const v = (n: string) => (cs.getPropertyValue(`--mu-${n}`) || cs.getPropertyValue(`--${n}`)).trim();
      for (const n of e.current.colors) s.ink[n] = hex(v(n));
      s.well = v("well");
      s.night = v("night") === "1";
      s.level = levelOf(c);
    };
    const paint = (t: number) => {
      s.lead = claim(view, me, !!e.current.live?.());
      if (s.W) e.current.draw(s, t);
    };
    let raf = 0;
    let last = 0;
    let seen = false;
    const tick = (now: number) => {
      raf = 0;
      const rest = e.current.ease(still ? Number.POSITIVE_INFINITY : Math.min(50, now - (last || now - 16)), s);
      last = now;
      paint(now / 1000);
      if (seen && !rest && !still) raf = requestAnimationFrame(tick);
      else last = 0;
    };
    kick.current = () => {
      if (still) tick(0);
      else if (!raf && seen) raf = requestAnimationFrame(tick);
    };
    read();
    e.current.ease(Number.POSITIVE_INFINITY, s); // the first frame lands on the state as given
    const size = () => {
      const r = devicePixelRatio || 1;
      const w = c.clientWidth;
      const h = c.clientHeight;
      if (w !== s.W || h !== s.H || c.width !== Math.round(w * r)) {
        s.W = w;
        s.H = h;
        c.width = Math.round(w * r);
        c.height = Math.round(h * r);
        g.setTransform(r, 0, 0, r, 0, 0);
      }
      paint(performance.now() / 1000);
    };
    const ro = new ResizeObserver(size);
    ro.observe(c);
    const io = new IntersectionObserver(([x]) => {
      seen = !!x?.isIntersecting;
      kick.current();
    });
    io.observe(c);
    const stop = watchLight(() => {
      read();
      e.current.ease(Number.POSITIVE_INFINITY, s);
      paint(performance.now() / 1000);
    });
    return () => {
      cancelAnimationFrame(raf);
      claim(view, me, false);
      ro.disconnect();
      io.disconnect();
      stop();
    };
  }, [cv, still, e]);
  useEffect(() => {
    kick.current();
  });
  const [wake] = useState(() => () => kick.current());
  return wake;
}
