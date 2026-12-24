"use client";
// @mu-release 1.0.0

/* ══ Figure ════════════════════════════════════════════════
   The one engine every figure stands on, the way every system chart
   stands on core-chart: a figure item is a small file that names its
   parts, its rest pose, its answer and how it is built (FigureDef), and
   renders <Figure def={…} />.

   What the engine owns, once for all of them:
   - the scene (./scene): one isometric camera, solids, lines, the fit;
   - the look (./paint, ./tones): soft matter, every colour a mix of the
     ink, the ground and one accent (a second one only for a figure with a
     real second part);
   - the rest pose painted on the server, so nothing shifts and the still
     is the picture before any script runs;
   - one frame loop for the page, asleep off screen and stopped when
     every figure has settled;
   - the hand: the pointer is tested against the rest pose's parts,
     never the moving one, so a still pointer never flickers;
   - the keys: arrows walk the parts, Home and End the ends, Esc back to
     rest; the part is said as the slider's value;
   - the part as a wiring trio (part / defaultPart / onPartChange), so an
     app can drive a figure from its own state;
   - the accent (`accent`, any CSS colour, the charts' first series when
     left out), the second accent (`accent2`, for a figure whose def names
     its `second` part; the accent when left out) and a status tone
     (`tone`), which wins over both so a failure stays cherry;
   - reduced motion (the OS or an app's data-mu-motion): a still rest
     pose; a part picked by a key or the app lands without travel;
   - the export (./svg): toSVG and toReact make the rest pose as static
     code in a chosen colour and theme, from the same painter.

   Motion (the figures' motion study): one idea per figure, answering
   the hand. Every pose value rides one of the core springs from
   ../motion: glide, no overshoot, for travel and for anything that
   shows a measure; pop, one small overshoot, for the values a figure
   names in `pops` (a body that seats, hops or clicks home). Each value
   starts after its own delay, the figure's spread from the hand.
   - `intro`: once, when half in view, every part answers together in
     part order and comes home: about a second, a greeting, never a
     loop;
   - `play`: an opt-in idle loop of the figure's one idea (its `play`
     part), slow, only while in view and untouched;
   - reduced motion: neither; the rest pose is the picture. */

import "../tokens.css";
import "./figure.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { composing } from "../input";
import type { Tone } from "../key/Key";
import { useWords } from "../language";
import { spring, stillAt, useLatest, watchHooks } from "../motion";
import { type ChristmasHue, type FigureDef, type Pose, poseOf, sceneOf, viewOf } from "./def";
import { defs, paint } from "./paint";
import { H, inside, type P2, partsOf, W } from "./scene";
import type { Role } from "./tones";

export * from "./def";
export * from "./scene";

/** What every figure says at its rest pose; a figure's name and its parts' words are its own item's. */
export const FIGURE_LABELS = { rest: "at rest" };

/** A figure's own props, beside its root's (a figure item types its root as a div's props and these). */
export type FigureOwnProps = {
  /** How far it answers, 0..100; 50 is the shipped feel and both ends are composed. */
  reach?: number;
  /** The part that answers now (controlled); null is the rest pose. */
  part?: string | null;
  defaultPart?: string | null;
  onPartChange?: (part: string | null) => void;
  /** The accent, any CSS colour (a preset from FIGURE_ACCENTS, or a buyer's own); the charts' first series when left
   *  out. Every shade is made from it. A status tone wins over it. */
  accent?: string;
  /** The second accent, for a figure with a real second part (its def's `second`), any CSS colour; the accent when
   *  left out, so the figure stays one colour. A status tone wins over it too. */
  accent2?: string;
  /** A status tone for this use (ok, fail, ask, work, info), over the figure's own. */
  tone?: Tone;
  /** The accessible name; the figure's own when left out. */
  label?: string;
  /** Words the figure says: `rest`, and a part's name by its word. */
  labels?: Readonly<Record<string, string | undefined>>;
  /** Greets once when half in view: every part answers in order and comes home, about a second; never a loop. */
  intro?: boolean;
  /** Loops the figure's one idea, slowly, while it is in view and untouched; off by default, and never under reduced
   *  motion. */
  play?: boolean;
  /** A picture beside words that already say it (an empty state's heading): hidden from a screen reader and out of
   *  the tab order; it still answers a pointer. */
  decorative?: boolean;
  /** Its drawn width in px; the column's when left out (the height is three quarters of it). */
  size?: number;
};
export type FigureProps = Omit<ComponentPropsWithoutRef<"div">, "children" | "defaultValue"> & FigureOwnProps;

export type FigureHandle = { root: HTMLDivElement | null };

/** The preset accents: our palette, never a status colour (amber and cherry keep their meaning). `x` names its day
 *  colour as hex for an export (`--mu-figure-x-<x>`, read by svg.ts exportColours). */
export const FIGURE_ACCENTS = [
  { name: "Blue", value: "var(--mu-chart-1)", x: "blue" },
  { name: "Lilac", value: "var(--mu-lilac)", x: "lilac" },
  { name: "Violet", value: "var(--mu-chart-2)", x: "violet" },
  { name: "Mint", value: "var(--mu-mint)", x: "mint" },
  { name: "Magenta", value: "var(--mu-chart-4)", x: "magenta" },
  { name: "Graphite", value: "color-mix(in oklab, var(--mu-ink) 72%, var(--mu-card))", x: "graphite" },
] as const;
/** The Christmas colours, for either accent: pine green, Christmas red (never on a figure whose def says `christmas.red:
 *  false`, nor on a part that could read as a failure) and a champagne gold (greyer than the amber of "needs you", so
 *  the two never meet). Each is named once as hex in figure.css (`--mu-figure-<hue>`). */
export const FIGURE_CHRISTMAS = [
  { name: "Pine green", hue: "pine", value: "var(--mu-figure-pine)" },
  { name: "Christmas red", hue: "red", value: "var(--mu-figure-red)" },
  { name: "Gold", hue: "gold", value: "var(--mu-figure-gold)" },
] as const;
const XMAS = (hue: ChristmasHue) => `var(--mu-figure-${hue})`;
/** A figure's Christmas colours (its def's `christmas`), as accents for the live figure, for a page that shows the shelf
 *  at Christmas; none for a figure with a status tone. */
export function christmasOf(def: Pick<FigureDef, "christmas">): { accent: string; accent2?: string } | undefined {
  const c = def.christmas;
  if (!c) return undefined;
  return { accent: XMAS(c.accent), ...(c.accent2 ? { accent2: XMAS(c.accent2) } : null) };
}

/* ── the springs ───────────────────────────────────────── */

/** A core spring (how it feels: its look and its overshoot) as the stiffness and damping a frame loop steps, the same
 *  way the motion package reads `visualDuration` and `bounce`. */
type Feel = { visualDuration: number; bounce: number };
export type Springy = { stiff: number; damp: number };
const springOf = ({ visualDuration, bounce }: Feel): Springy => {
  const stiff = ((2 * Math.PI) / (visualDuration * 1.2)) ** 2;
  return { stiff, damp: 2 * (1 - bounce) * Math.sqrt(stiff) };
};
/** Travel, and anything that shows a measure: lands exactly. */
export const GLIDE = springOf(spring.glide);
/** A body that seats, hops or clicks home: one small overshoot, then still. */
export const POP = springOf(spring.pop);
/** A value has landed under this (units, degrees or a stage's share) and this speed. */
const LANDED = 0.002;
/** A finger lifting keeps the answer this long, so a tap reads as a look (ms). */
const TOUCH_HOLD = 1200;
/** The intro: each part starts this long after the one before (ms), the whole stagger held under INTRO_SPAN, and the
 *  answer is held INTRO_HOLD before it comes home: about a second in all, a greeting. */
const INTRO_STEP = 90;
const INTRO_SPAN = 240;
const INTRO_HOLD = 320;
/** The idle loop (`play`): the answer held, then the rest held, each turn (ms). Slow: the picture stays a picture. */
const PLAY_HOLD = 1100;
const PLAY_REST = 2600;
/** Where a figure that follows the hand looks when its part is picked by a key or by the app, with no hand: ahead and
 *  a little to the right, so the answer reads the same as a hand's. */
const NO_HAND: P2 = [0.6, -0.2];
/** Under this drawn width the small made parts go (ART "Detail by size"). */
const SMALL = 160;

/** One pose value on its spring: where it is, its speed, its target, when (ms) it may start toward the target, and its
 *  spring (glide when left out). */
export type Value = { x: number; v: number; t: number; at: number; s?: Springy };

/** Moves a value one frame (dt seconds, at `now` ms) on the figure spring: four semi-implicit Euler steps, so a long
 *  frame never overshoots. Returns whether it is still moving. Pure, so a film can run the same spring on its own
 *  held clock. */
export function stepValue(v: Value, dt: number, now: number): boolean {
  if (now < v.at) return v.x !== v.t;
  if (v.x === v.t && v.v === 0) return false;
  const { stiff, damp } = v.s ?? GLIDE;
  const h = dt / 4;
  for (let i = 0; i < 4; i++) {
    v.v += (-stiff * (v.x - v.t) - damp * v.v) * h;
    v.x += v.v * h;
  }
  if (Math.abs(v.x - v.t) < LANDED && Math.abs(v.v) < LANDED * 10) {
    v.x = v.t;
    v.v = 0;
    return false;
  }
  return true;
}

/** The live colours: each role is the figure's own CSS variable (figure.css mixes it from the tokens). */
export const cssColour = (r: Role) => `var(--mu-figure-${r})`;
/** A figure's id for its gradients, from React's useId: letters and digits only. */
const uidOf = (id: string) => `mf${id.replace(/[^a-zA-Z0-9]/g, "")}`;

/* ── drawing a frame: only what changed ────────────────── */

/** A painted frame as its elements: paint writes flat, self-closed elements (`<tag a="…" …/>`), nothing nested, no
 *  text and no `/>` or `&` inside a value, so the frame splits on `/>`. Null when a piece breaks that shape. */
function elementsOf(html: string): string[] | null {
  const els = html.split("/>");
  if (els.pop() !== "") return null;
  for (const e of els) if (e[0] !== "<" || e.includes("&")) return null;
  return els;
}
const tagOf = (el: string) => el.slice(1, el.indexOf(" "));
const ATTR = / ([\w:-]+)="([^"]*)"/g;
const attrsOf = (el: string) => new Map(Array.from(el.matchAll(ATTR), (m) => [m[1] as string, m[2] as string]));

/** Brings the layer from the frame it shows (`was`, its elements, in order) to the next one: each element whose markup
 *  changed has its changed attributes set and its gone ones removed, and the rest are left alone. When the list
 *  itself changes (a face turning out of view, a corner line appearing), the layer is painted again whole. Returns
 *  the elements now shown. Either way the layer ends up as the markup would parse, so the picture is the same. */
function patch(g: SVGGElement, was: string[] | null, html: string): string[] | null {
  const now = elementsOf(html);
  const nodes = g.children;
  if (!was || !now || was.length !== now.length || nodes.length !== now.length) {
    g.innerHTML = html;
    return now;
  }
  const changed: number[] = [];
  for (let i = 0; i < now.length; i++) {
    if (now[i] === was[i]) continue;
    if (tagOf(now[i] as string) !== tagOf(was[i] as string)) {
      g.innerHTML = html;
      return now;
    }
    changed.push(i);
  }
  for (const i of changed) {
    const el = nodes[i] as Element;
    const before = attrsOf(was[i] as string);
    for (const [k, v] of attrsOf(now[i] as string)) {
      if (before.get(k) !== v) el.setAttribute(k, v);
      before.delete(k);
    }
    for (const k of before.keys()) el.removeAttribute(k);
  }
  return now;
}

/* ── one loop for the page ─────────────────────────────── */

type Runner = { tick(dt: number, now: number): boolean; seen: boolean };
const running = new Set<Runner>();
let frame = 0;
let last = 0;
function loop(now: number) {
  const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
  last = now;
  // a figure off screen or settled leaves the loop; the loop stops when none is left. A figure that throws leaves it
  // too, its error raised after the frame, so one broken figure never stops the others on the page.
  for (const r of running) {
    try {
      if (!r.seen || !r.tick(dt, now)) running.delete(r);
    } catch (e) {
      running.delete(r);
      queueMicrotask(() => {
        throw e;
      });
    }
  }
  frame = running.size ? requestAnimationFrame(loop) : 0;
}
function wake(r: Runner) {
  running.add(r);
  if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(loop);
  }
}

/** Each value of a figure to its target in the pose, after its delay, and the figure back on the loop. */
function playPose(rt: { values: Map<string, Value>; runner: Runner }, target: Pose, delayOf: (key: string) => number) {
  const now = performance.now();
  for (const [k, v] of rt.values) {
    const t = target[k];
    if (t === undefined) continue;
    v.t = t;
    v.at = now + delayOf(k);
  }
  wake(rt.runner);
}

/* ── the part ──────────────────────────────────────────── */

const reachOf = (reach: number | undefined) =>
  (reach !== undefined && Number.isFinite(reach) ? Math.min(100, Math.max(0, reach)) : 50) / 100;

export const Figure = forwardRef<FigureHandle, FigureProps & { def: FigureDef }>(function Figure(
  {
    def,
    reach,
    part,
    defaultPart = null,
    onPartChange,
    accent,
    accent2,
    tone,
    label,
    labels,
    intro = false,
    play = false,
    decorative = false,
    size,
    className,
    style,
    onKeyDown,
    onPointerMove,
    onPointerDown,
    onPointerLeave,
    ...rest
  },
  ref,
) {
  const root = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const layer = useRef<SVGGElement>(null);
  useImperativeHandle(ref, () => ({ root: root.current }), []);
  const r = reachOf(reach);
  const uid = uidOf(useId());

  const view = useMemo(() => viewOf(def), [def]);
  // the rest pose: the server's picture, and the parts' hit areas (each part's outline, at rest, at this reach)
  const restPose = useMemo(() => poseOf(def, null, r, null), [def, r]);
  const restScene = useMemo(() => sceneOf(def, restPose), [def, restPose]);
  const restPaint = useMemo(() => paint(restScene, view, uid, cssColour), [restScene, view, uid]);
  const hits = useMemo(() => [...partsOf(restScene, view)], [restScene, view]);

  // the part: controlled or not, never echoed back
  const [own, setOwn] = useState<string | null>(defaultPart);
  const controlled = part !== undefined;
  const current = controlled ? (part ?? null) : own;
  const change = useLatest(onPartChange);
  const pick = useCallback(
    (next: string | null) => {
      if (next === current) return;
      if (!controlled) setOwn(next);
      change.current?.(next);
    },
    [controlled, current, change],
  );

  // the runtime: springs on every pose value; each frame painted into the figure's layer
  const aim = useRef<P2 | null>(null);
  const runtime = useRef<{ values: Map<string, Value>; runner: Runner } | null>(null);
  const live = useLatest({ def, view, r, current, uid });

  // the part the values last set out for: a spread from the hand starts only when the part changes, never on a move
  const setOutFor = useRef<string | null | undefined>(undefined);
  type Aim = { def: FigureDef; r: number; current: string | null };
  const retarget = useCallback(
    (now: number, { def, r, current }: Aim = live.current) => {
      const rt = runtime.current;
      const el = root.current;
      if (!rt || !el) return;
      const still = stillAt(el);
      const looking = aim.current ?? (current !== null && def.follows ? NO_HAND : null);
      // still: no travel, but a part picked by a key or the app still shows, landed at once
      const target: Pose = poseOf(def, current, r, def.follows || current ? looking : null);
      const fresh = setOutFor.current !== current;
      setOutFor.current = current;
      for (const key of Object.keys(def.rest)) {
        const v = rt.values.get(key);
        if (!v) continue;
        const t = target[key] ?? v.t;
        if (still) {
          v.x = t;
          v.v = 0;
          v.t = t;
          continue;
        }
        if (t !== v.t) {
          v.t = t;
          if (fresh) v.at = now + (def.spread?.(current, key) ?? 0);
        }
      }
      wake(rt.runner);
      // a figure that cannot move draws once, now, without waiting for a frame
      if (still) rt.runner.tick(0, now);
    },
    [live],
  );

  useEffect(() => {
    const el = root.current;
    const g = layer.current;
    if (!el || !g) return;
    const values = new Map<string, Value>();
    const pops = new Set<string>(def.pops ?? []);
    for (const [k, x] of Object.entries(restPose))
      values.set(k, { x, v: 0, t: x, at: 0, s: pops.has(k) ? POP : GLIDE });
    // what the layer shows, as markup and as its elements; unknown until the first frame paints it whole
    let drawn = "";
    let shown: string[] | null = null;
    const runner: Runner = {
      seen: true,
      tick(dt, now) {
        let moving = false;
        const pose: Pose = {};
        for (const [k, v] of values) {
          if (stepValue(v, dt, now)) moving = true;
          pose[k] = v.x;
        }
        const { def, view, uid } = live.current;
        const next = paint(sceneOf(def, pose), view, uid, cssColour);
        if (next !== drawn) {
          drawn = next;
          shown = patch(g, shown, next);
        }
        return moving;
      },
    };
    runtime.current = { values, runner };
    // off screen: asleep; back in view: carries on from where it was
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          runner.seen = e.isIntersecting;
          if (runner.seen) wake(runner);
        }
      },
      { rootMargin: "64px" },
    );
    io.observe(el);
    // reduced motion turning on mid-answer lands it at rest at once
    const unwatch = watchHooks(() => retarget(performance.now()));
    return () => {
      io.disconnect();
      unwatch();
      running.delete(runner);
      runtime.current = null;
    };
  }, [restPose, retarget, live, def]);

  // a new part, reach or def retargets from wherever the values are
  useEffect(() => {
    retarget(performance.now(), { def, r, current });
  }, [current, r, def, retarget]);

  // a pose played without picking a part (the intro, the idle loop): each value to its target after its delay
  const playTo = useCallback((target: Pose, delayOf: (key: string) => number) => {
    const rt = runtime.current;
    if (rt) playPose(rt, target, delayOf);
  }, []);
  // what the hand is doing: a played pose gives way to it at once
  const touched = () => current !== null || aim.current !== null;

  // the intro: once, when half in view, every part's answer together, staggered in part order, then home
  const introRun = useRef<{ stop(): void } | null>(null);
  useEffect(() => {
    const el = root.current;
    if (!intro || !el || !def.parts.length) return;
    const timers: number[] = [];
    let done = false;
    const stop = () => {
      if (done) return;
      done = true;
      for (const t of timers) window.clearTimeout(t);
      retarget(performance.now());
    };
    const io = new IntersectionObserver(
      (es) => {
        if (done || !es.some((e) => e.intersectionRatio >= 0.5)) return;
        io.disconnect();
        if (stillAt(el)) {
          done = true;
          return;
        }
        // every part's answer at this reach, each value from the part that moves it most, in that part's turn
        const rest = poseOf(def, null, live.current.r, null);
        const full: Pose = { ...rest };
        const turnOf: Record<string, number> = {};
        def.parts.forEach((p, i) => {
          const a = poseOf(def, p, live.current.r, def.follows ? NO_HAND : null);
          for (const k of Object.keys(rest)) {
            const d = Math.abs((a[k] ?? 0) - (rest[k] ?? 0));
            if (d > Math.abs((full[k] ?? 0) - (rest[k] ?? 0))) {
              full[k] = a[k] ?? 0;
              turnOf[k] = i;
            }
          }
        });
        const step = Math.min(INTRO_STEP, INTRO_SPAN / Math.max(1, def.parts.length - 1));
        // each part's own spread from the hand still plays inside its turn
        const delayOf = (k: string) => {
          const i = turnOf[k] ?? 0;
          return i * step + (def.spread?.(def.parts[i] ?? null, k) ?? 0);
        };
        playTo(full, delayOf);
        const last = Math.max(0, ...Object.keys(full).map(delayOf));
        timers.push(
          window.setTimeout(() => {
            if (done) return;
            done = true;
            playTo(rest, delayOf);
          }, last + INTRO_HOLD),
        );
      },
      { threshold: [0.5] },
    );
    io.observe(el);
    introRun.current = { stop };
    return () => {
      done = true;
      for (const t of timers) window.clearTimeout(t);
      io.disconnect();
    };
  }, [intro, def, playTo, retarget, live]);

  // the idle loop: the figure's one idea, slowly, while in view and untouched; never when still
  const touchedNow = useLatest(touched);
  useEffect(() => {
    const el = root.current;
    if (!play || !el || !def.parts.length) return;
    const part = def.play ?? def.parts[0] ?? null;
    let seen = false;
    let timer = 0;
    // the turn that comes next: the answer after a rest, the rest after an answer
    let due = true;
    const turn = (answering: boolean) => {
      due = !answering;
      if (!stillAt(el) && !touchedNow.current()) {
        const pose = poseOf(def, answering ? part : null, reachOf(undefined), def.follows ? NO_HAND : null);
        playTo(pose, (k) => (answering ? (def.spread?.(part, k) ?? 0) : 0));
      }
      timer = window.setTimeout(() => turn(due), answering ? PLAY_HOLD : PLAY_REST);
    };
    // the clock runs only while the figure is in view and its tab is shown; asleep, no timer fires, and it carries on
    // with the turn that was due, after that turn's wait
    const run = () => {
      window.clearTimeout(timer);
      timer = 0;
      if (seen && !document.hidden) timer = window.setTimeout(() => turn(due), due ? PLAY_REST : PLAY_HOLD);
    };
    const io = new IntersectionObserver((es) => {
      for (const e of es) seen = e.isIntersecting;
      run();
    });
    io.observe(el);
    document.addEventListener("visibilitychange", run);
    return () => {
      window.clearTimeout(timer);
      io.disconnect();
      document.removeEventListener("visibilitychange", run);
    };
  }, [play, def, playTo, touchedNow]);

  // the hand: the pointer in the box, tested against the rest pose's parts, the last painted first
  const where = (e: ReactPointerEvent<HTMLDivElement>): P2 | null => {
    const b = svg.current?.getBoundingClientRect();
    return b ? [((e.clientX - b.left) / b.width) * W, ((e.clientY - b.top) / b.height) * H] : null;
  };
  const under = (p: P2) => [...hits].reverse().find(([, area]) => inside(area, p))?.[0] ?? null;
  const touchTimer = useRef(0);
  const hand = (p: P2 | null) => {
    if (!p) return;
    introRun.current?.stop();
    window.clearTimeout(touchTimer.current);
    aim.current = [
      Math.max(-1, Math.min(1, (p[0] - W / 2) / (W / 2))),
      Math.max(-1, Math.min(1, (p[1] - H / 2) / (H / 2))),
    ];
    const next = under(p);
    if (next === current && (def.follows || next)) retarget(performance.now());
    pick(next);
  };
  const leave = (touch: boolean) => {
    window.clearTimeout(touchTimer.current);
    const go = () => {
      aim.current = null;
      if (current === null) retarget(performance.now());
      pick(null);
    };
    if (touch) touchTimer.current = window.setTimeout(go, TOUCH_HOLD);
    else go();
  };
  useEffect(() => () => window.clearTimeout(touchTimer.current), []);

  // the keys: a slider over the parts
  const index = current === null ? -1 : def.parts.indexOf(current);
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || decorative || composing(e)) return;
    const n = def.parts.length;
    let next: number | null | undefined;
    // the value is 0 at rest and 1..n on a part; a held Shift or a page key moves ten (so, past a figure's few parts, to
    // an end), Home goes to rest (the least) and End to the last part
    const by = e.shiftKey || e.key === "PageUp" || e.key === "PageDown" ? 10 : 1;
    const to = (v: number) => (v <= 0 ? null : Math.min(n, v) - 1);
    if (e.key === "ArrowRight" || e.key === "ArrowUp" || e.key === "PageUp") next = to(index + 1 + by);
    else if (e.key === "ArrowLeft" || e.key === "ArrowDown" || e.key === "PageDown") next = to(index + 1 - by);
    else if (e.key === "Home") next = null;
    else if (e.key === "End") next = n - 1;
    else if (e.key === "Escape" && current !== null) next = null;
    if (next === undefined) return;
    e.preventDefault();
    introRun.current?.stop();
    aim.current = null;
    pick(next === null ? null : (def.parts[next] ?? null));
  };

  const { rest: atRest } = useWords("core-figure", FIGURE_LABELS, { rest: labels?.rest });
  const sayPart = (p: string | null) => (p === null ? atRest : (labels?.[p] ?? def.say?.[p] ?? p));
  const t = tone ?? def.tone;
  const sized = {
    ...(size !== undefined ? { inlineSize: size } : null),
    ...(accent ? { "--mu-figure-accent": accent } : null),
    ...(accent2 && def.second ? { "--mu-figure-accent-2": accent2 } : null),
  };

  return (
    <div
      data-slot={def.id}
      {...rest}
      ref={root}
      data-mu-system="core"
      // a picture on a shared ground line, not an icon on a plate: the scene places its ink, so it is never centred
      data-optical="centre"
      data-tone={t}
      data-small={size !== undefined && size < SMALL ? "" : undefined}
      data-part={current ?? undefined}
      className={cn("mu-figure", className)}
      style={{ ...(sized as CSSProperties), ...style }}
      // decorative: hidden from a reader and out of the tab order, so its role says nothing; it still answers a pointer
      role="slider"
      tabIndex={decorative ? -1 : 0}
      aria-hidden={decorative || undefined}
      aria-label={label ?? def.label}
      aria-valuemin={0}
      aria-valuemax={def.parts.length}
      aria-valuenow={index + 1}
      aria-valuetext={sayPart(current)}
      aria-orientation="horizontal"
      onKeyDown={keys}
      onPointerMove={(e) => {
        onPointerMove?.(e);
        if (e.pointerType === "mouse" || e.buttons) hand(where(e));
      }}
      onPointerDown={(e) => {
        onPointerDown?.(e);
        if (e.pointerType !== "mouse") e.currentTarget.releasePointerCapture?.(e.pointerId);
        hand(where(e));
      }}
      onPointerLeave={(e) => {
        onPointerLeave?.(e);
        leave(e.pointerType !== "mouse");
      }}
    >
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: the engine's own SVG, built in code from the def; no user input reaches it */}
        <g dangerouslySetInnerHTML={{ __html: defs(uid, cssColour, def.second !== undefined) }} />
        {/* biome-ignore lint/security/noDangerouslySetInnerHtml: the engine's own SVG, built in code from the def; no user input reaches it */}
        <g ref={layer} dangerouslySetInnerHTML={{ __html: restPaint }} />
      </svg>
    </div>
  );
});
