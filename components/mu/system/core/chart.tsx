"use client";
// @mu-release 1.0.0

/* ══ Chart: the system charts' shared core ═════════════════════
   One core for every system chart: one chart family, one look in every light (owner, 7 Dec), one markup.
   It holds what every chart shares and nothing a chart draws: the scale, the curves, the numbers, the trios, the
   head with its range, the figures, the legend, the axes, the reading under the hand and its pill, and the motion on a
   data change. A chart draws its own plot in SVG (the on-core rule: no canvas of its own) and reads its colours from
   chart.css's aliases of the core tokens (--mu-plot-*, each with its value as the fallback on an older tokens file);
   the light level reaches only the live mark's light (chart.css).

   Ported, not imported, from the neon charts' base (registry/mu/charts at ceb2c367; the sides never share a file):
   - the scale (`scale`): three to five round steps, a tick on each end; the fewest for a chart that starts at 0,
     the tightest for a line (owner, 7 Dec: the boards' 0–600K, 0–30K and 250–1000);
   - the curves (`linePath`, `runs`): smooth (the board's monotone cubic, so it never overshoots a reading),
     straight, step and ease-step, as SVG paths drawn forwards or backwards (trace.ts path), split at a gap; every
     curve passes through its readings, so a head dot at a reading sits on the line at the reading's own height;
   - the numbers (`formatter`, `fill`, `axisWord`, `readWords`), written through the core's one locale (core/format);
   - the trios (`useTrio`, `useHidden`): onXChange fires for a person's change, never as an echo (anatomy.tsx);
   - the reading (`useReading`, `Reading`): the nearest part under the pointer, Home, End and the arrows from the
     keyboard, Escape to close, and its pill above the part, beside it with no room above, clamped inside the card,
     covering any word it lies over (Chart.tsx);
   - the motion (`useTravel`, `useFlip`): on a data change only, the marks travel on --mu-grow and --mu-ease-travel
     and the figures and axis words swap on --mu-swap-leave, --mu-swap-arrive and --mu-enter (the calm recipe, 6).
     Nothing draws in on first paint, nothing moves at rest, a live reading lands as it is, and under reduced motion
     everything lands at once (core/motion: useStill, durationOf).
   It composes the core's parts for what every chart shows the same way (the header with the segmented range, the
   chips for a figure's key and change, the legend's keys and the pill, the swap slot for a figure), with this core's
   classes; each chart composes the card and draws its plot. */

import "./tokens.css";
import "./chart.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { CardHeader } from "./card-header/CardHeader";
import { Chip } from "./chip/Chip";
import { formatNumber } from "./format";
import { composing } from "./input";
import { useLocale } from "./locale";
import { durationOf, stillAt, useLatest, useStill } from "./motion";
import { Segmented } from "./segmented/Segmented";
import { SwapSlot } from "./swap-slot/SwapSlot";

/** a layout effect in the browser, an effect on the server (no warning on a server render) */
export const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
// a bundler's build flag (Next.js, Vite and webpack write process.env.NODE_ENV in, as text): said only while you build
declare const process: { env: { NODE_ENV?: string } };

/* ── types ── */
export type Direction = "up" | "down";
export type Curve = "smooth" | "straight" | "step" | "ease-step";
/** One of the five series colours (--mu-chart-1..5). */
export type ChartTone = 1 | 2 | 3 | 4 | 5;
/** A series: its name and one reading per category; a missing reading is null. `"fail"` draws it in the failed red
    (a loss the app marks bad: split bars' and the waterfall's down, owner 7 Dec); `"was"` in a quiet grey: the period
    before, or a second series that only sets off the first; `"ink"` in the ink: the key of a series whose marks each
    wear a colour of their own. */
export type Series = { name: string; values: (number | null)[]; tone?: ChartTone | "fail" | "was" | "ink" };
/** A figure: its words as they read, the change's size, which way it went and which way is good. */
export type Kpi = {
  label: string;
  value: string;
  delta?: string;
  trend?: Direction;
  deltaGood?: Direction;
  note?: string;
  /** The series it names: a key before its label, and a press that hides or shows that series. */
  series?: number;
};
type Options = NonNullable<Parameters<typeof formatNumber>[1]>;
export type Format = string | Options | ((v: number) => string);

/** a series' colour: its tone, else its place among the five (chart.css's alias of --mu-chart-N) */
export const toneOf = (s: Pick<Series, "tone">, j: number) =>
  s.tone === "fail" ? "var(--mu-cherry)" : `var(--mu-plot-${s.tone ?? (j % 5) + 1})`;
/** an axis tick's words in a unit: a template round the bare number ("£{v}k" is £30k, and −£5k under 0), so a chart in
    thousands says so on its axis; {k} is the tick compact, as in a format. 0 is 0 in every unit; left out, the bare number (AxisY's own) */
export const axisUnit = (unit: string | undefined, at?: string) =>
  unit === undefined
    ? undefined
    : (n: number) =>
        n
          ? `${n < 0 ? "−" : ""}${fill(unit, { v: axisWord(Math.abs(n), at), k: formatter("{k}", at)(Math.abs(n)) })}`
          : axisWord(0, at);

/* ── numbers (format.ts, through the core's one locale: core/format) ── */
/** fill a template's {name} slots */
export const fill = (s: string, o: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => o[k] ?? "");
/** the fraction digits an axis tick may show: ticks are round steps of six figures at most */
const TICK = 9;
/** a list's keys from its words: each word itself, a word that comes again with its count after it ("Mon", "Mon 2"),
    so two parts under one word never share a key */
export function keysOf(words: readonly string[]) {
  const seen = new Map<string, number>();
  return words.map((w) => {
    const n = (seen.get(w) ?? 0) + 1;
    seen.set(w, n);
    return n > 1 ? `${w} ${n}` : w;
  });
}
const NBSP = "\u00a0";
/** a chart's formatter: a template ({v} grouped, {k} compact), Intl options, or a function; compact on request. `at`
    is a locale of its own (a chart passes useLocale()'s); left out, the page's */
export function formatter(format?: Format, at?: string) {
  if (format && typeof format === "object")
    return (n: number, compact?: boolean, d = 1) =>
      formatNumber(
        n,
        compact ? { ...format, notation: "compact", minimumFractionDigits: 0, maximumFractionDigits: d } : format,
        at,
      );
  return (n: number, compact?: boolean, d = 1) =>
    typeof format === "function"
      ? format(n)
      : fill(format ?? "{v}", {
          v: formatNumber(n, { ...(compact ? { notation: "compact" as const } : {}), maximumFractionDigits: d }, at),
          k: formatNumber(n, { notation: "compact", maximumFractionDigits: 1 }, at),
        });
}
/** an axis tick's words: the bare number, grouped (1,000), compact from 10,000 (12K), as the neon axis reads (in `at`,
    a locale of its own; left out, the page's) */
export const axisWord = (n: number, at?: string) =>
  formatNumber(
    n,
    Math.abs(n) >= 1e4 ? { notation: "compact", maximumFractionDigits: 1 } : { maximumFractionDigits: TICK },
    at,
  );
/** a reading's words, as the board writes them: the category, then each shown series by the `value` template
    ("{name} {v}"), its figure set semibold, or `missing` where it has no reading there; and the same as plain words,
    for the slider's value */
export function readWords(
  category: string,
  rows: [name: string, v: string | null][],
  value: string,
  missing: string,
): [node: ReactNode, words: string] {
  // the template's own spaces and a value's (459 ms) are no-break, so a name and its value never part at a line's end
  // ("Ops" then "2.4K"); a line breaks only between two series, at their " · "
  const [a = "", b = ""] = value.replace(/ /g, NBSP).split("{v}");
  return [
    <>
      {category}
      {rows.map(([name, v]) => (
        <span key={name}>
          {" · "}
          {fill(a, { name })}
          {v == null ? missing : <b>{v.replace(/ /g, NBSP)}</b>}
          {fill(b, { name })}
        </span>
      ))}
    </>,
    [category, ...rows.map(([name, v]) => fill(value, { name, v: v ?? missing }))].join(" · "),
  ];
}

/* ── the trios (anatomy.tsx) ── */
/** x / defaultX / onXChange: onXChange fires for a person's change, never as an echo of the prop */
export function useTrio<T>(value: T | undefined, initial: T, on?: (v: T) => void) {
  const [mine, setMine] = useState(initial);
  const v = value === undefined ? mine : value;
  return [
    v,
    (n: T) => {
      if (n === v) return;
      setMine(n);
      on?.(n);
    },
  ] as const;
}
const list = (v: unknown) => (Array.isArray(v) ? v.filter(Number.isInteger) : []) as number[];
/** the hidden trio: whatever a host hands it reads as a list of whole indexes; and a switch for one series */
export function useHidden(value: number[] | undefined, initial: number[], on?: (v: number[]) => void) {
  const given = useMemo(() => (value === undefined ? value : list(value)), [value]);
  const [v, set] = useTrio(given, list(initial), on);
  return [v, (j: number) => set(v.includes(j) ? v.filter((k) => k !== j) : [...v, j])] as const;
}

/* ── the scale (engine.ts scene) ── */
export type Scale = { lo: number; hi: number; ticks: number[] };
const STEPS = [1, 2, 2.5, 5, 10, 20, 25, 50]; // round steps, as multiples of a power of ten under a quarter of the range
/** the scale over some values: three to five round steps, a tick on each end. `zero`: from 0 (a bar's or a band's
    height is its size), the fewest steps, so the tallest mark leaves the pill room above it; else fitted to the
    readings (a line's height is its level), the tightest. A flat run is widened about its value, so it never lies on
    the plot's foot */
export function scale(values: number[], zero = false): Scale {
  const on = values.filter(Number.isFinite);
  let top = on.length ? Math.max(...on, ...(zero ? [0] : [])) : 1;
  let bot = on.length ? Math.min(...on, ...(zero ? [0] : [])) : 0;
  if (top === bot) {
    const d = Math.abs(top) / 10 || 1;
    top += d;
    if (!zero || bot !== 0) bot -= d;
  }
  const e = 10 ** Math.floor(Math.log10((top - bot) / 4));
  let best: [s: number, lo: number, hi: number, k: number] | null = null;
  for (const m of STEPS) {
    const s = m * e;
    const lo = Math.floor(bot / s + 1e-9) * s;
    const hi = Math.ceil(top / s - 1e-9) * s;
    const k = Math.round((hi - lo) / s);
    if (k < 3 || k > 5) continue;
    const [, l0 = 0, h0 = 0, k0 = 0] = best ?? [];
    if (!best || (zero ? k < k0 || (k === k0 && hi - lo < h0 - l0) : hi - lo < h0 - l0)) best = [s, lo, hi, k];
  }
  // no round step lands three to five times: four steps of its own size
  const [s, lo, hi] = best ?? [(top - bot) / 4, bot, top];
  const ticks: number[] = [];
  for (let v = lo; v <= hi + s / 2; v += s) ticks.push(+v.toPrecision(6));
  return { lo, hi, ticks };
}

/* ── the curves (trace.ts path) ── */
const HOLD = 0.4; // ease-step: the share of a gap a reading holds flat before it eases to the next
const f1 = (n: number) => Math.round(n * 10) / 10;
const P = (x: number, y: number) => `${f1(x)} ${f1(y)}`;
/** each point's slope for the smooth curve: a monotone cubic (Fritsch–Carlson, the board's), so it never overshoots a
    reading and a run of readings rises as one smooth line */
function slopes(pts: [number, number][]) {
  const n = pts.length;
  const m = pts.slice(1).map(([x, y], i) => {
    const [px = 0, py = 0] = pts[i] ?? [];
    return (y - py) / (x - px || 1);
  });
  return pts.map(([x], i) => {
    if (!i) return m[0] ?? 0;
    if (i === n - 1) return m[n - 2] ?? 0;
    const a = m[i - 1] ?? 0;
    const b = m[i] ?? 0;
    if (a * b <= 0) return 0;
    const da = x - (pts[i - 1]?.[0] ?? 0);
    const db = (pts[i + 1]?.[0] ?? 0) - x;
    return (3 * (da + db)) / ((2 * db + da) / a + (db + 2 * da) / b);
  });
}
/** the SVG path through the points, by curve; `back`, the same line drawn from its last point to its first (a band's
    foot under its wash: a step holds the earlier reading either way) */
export function linePath(pts: [number, number][], curve: Curve = "smooth", back = false) {
  const t = curve === "smooth" ? slopes(pts) : [];
  const seg = pts.slice(1).map(([cx, cy], k) => {
    const [px = cx, py = cy] = pts[k] ?? [];
    const a = curve === "ease-step" ? px + (cx - px) * HOLD : px;
    const m = (a + cx) / 2;
    const h = (cx - px) / 3;
    if (curve === "straight") return back ? `L${P(px, py)}` : `L${P(cx, cy)}`;
    if (curve === "step") return back ? `L${P(cx, py)}L${P(px, py)}` : `L${P(cx, py)}L${P(cx, cy)}`;
    if (curve === "smooth") {
      const c1 = P(px + h, py + (t[k] ?? 0) * h);
      const c2 = P(cx - h, cy - (t[k + 1] ?? 0) * h);
      return back ? `C${c2} ${c1} ${P(px, py)}` : `C${c1} ${c2} ${P(cx, cy)}`;
    }
    return back
      ? `C${P(m, cy)} ${P(m, py)} ${P(a, py)}L${P(px, py)}`
      : `L${P(a, py)}C${P(m, py)} ${P(m, cy)} ${P(cx, cy)}`;
  });
  const [x0 = 0, y0 = 0] = (back ? pts[pts.length - 1] : pts[0]) ?? [];
  return `M${P(x0, y0)}${(back ? seg.reverse() : seg).join("")}`;
}
/** a line's points split at each gap (a missing reading, NaN), one run a stretch: a line is never bridged */
export function runs(ys: number[], x: (i: number) => number) {
  const out: [number, number][][] = [];
  let run: [number, number][] = [];
  ys.forEach((y, i) => {
    if (Number.isFinite(y)) run.push([x(i), y]);
    else if (run.length) {
      out.push(run);
      run = [];
    }
  });
  if (run.length) out.push(run);
  return out;
}

/* ── the motion on a data change (the calm recipe, 6) ── */
/** --mu-ease-travel as the element reads it, as a function of time (0–1); the token's own numbers when it can't */
function easeOf(el: Element | null) {
  const v = el ? getComputedStyle(el).getPropertyValue("--mu-ease-travel") : "";
  const [x1 = 0.22, y1 = 1, x2 = 0.36, y2 = 1] = (v.match(/-?[\d.]+/g) ?? []).map(Number);
  const at = (a: number, b: number, t: number) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
  return (k: number) => {
    let [lo, hi] = [0, 1];
    for (let j = 0; j < 20; j++) {
      const mid = (lo + hi) / 2;
      if (at(x1, x2, mid) < k) lo = mid;
      else hi = mid;
    }
    return at(y1, y2, (lo + hi) / 2);
  };
}
const mix = (a: number, b: number, e: number) => (Number.isFinite(a) && Number.isFinite(b) ? a + (b - a) * e : b);
/** a row read at another length: each point sampled at its share of the way along the old one */
const resample = (from: number[], n: number) =>
  from.length === n || from.length < 2
    ? from
    : Array.from({ length: n }, (_, i) => {
        const f = n > 1 ? (i * (from.length - 1)) / (n - 1) : 0;
        const a = from[Math.floor(f)] ?? Number.NaN;
        const b = from[Math.ceil(f)] ?? a;
        return mix(a, b, f - Math.floor(f));
      });
/** where a change starts: each row as it was drawn, at the new row's length (a row with no past lands) */
type Stretch = boolean | ((was: number[] | undefined, row: number[], i: number) => number[]);
const begin = (drawn: number[][], to: number[][], stretch: Stretch) =>
  to.map((r, i) => {
    const a = drawn[i];
    if (typeof stretch === "function") return stretch(a, r, i);
    const s = a && stretch ? resample(a, r.length) : a;
    return s && s.length === r.length ? s : r;
  });
/** the same rows to 0.01px, read number by number (no string, no hash: a gap, NaN, is equal only to a gap) */
const sameRows = (a: number[][], b: number[][]) =>
  a.length === b.length &&
  a.every((r, i) => {
    const s = b[i];
    return s?.length === r.length && r.every((v, j) => Object.is(Math.round(v * 100), Math.round((s[j] ?? 0) * 100)));
  });
/** quiet as a change reads it: true, or a count (a live chart's pushes) that moved since the last change it saw */
export type Quiet = boolean | number;
const hushed = (quiet: Quiet, seen: Quiet) => quiet === true || (quiet !== false && quiet !== seen);
const NO_SPEED: number[][] = [];
const LEAVE = 0.4; // of a change's time: what goes leaves, then what is new comes
/** The marks' geometry as it travels: rows of numbers (a line's heights, a part's top and foot, a ring's share) go
    from where they were drawn to where the data puts them, on --mu-grow and --mu-ease-travel as `el` reads them. Never
    on first paint, never on a `quiet` change (a resize, or a live reading: the pushes' count), and at once under reduced
    motion. With `keeps` a change midway goes on from there with the speed it has, and what sinks to
    nothing is gone before what is new comes. A row with no past (a new series) lands; one of another length is read along the old one (`stretch`), or
    lands at once; or `stretch` says where each row starts, from what was drawn */
export function useTravel(
  rows: number[][],
  el: RefObject<Element | null>,
  quiet: Quiet = false,
  stretch: Stretch = true,
  keeps = false,
) {
  const still = useStill(el);
  // the target's key: a count that moves when the rows differ from the last target (state adjusted while rendering; a
  // caller's new arrays of the same numbers keep it)
  const [last, setLast] = useState({ rows, key: 0 });
  if (last.rows !== rows && !sameRows(last.rows, rows)) setLast({ rows, key: last.key + 1 });
  const key = last.key;
  const target = useLatest(rows);
  // what is drawn: the rows at the last frame (state, for the render; the ref, for the effect)
  const drawn = useRef(rows);
  // and how fast each number went there, a ms: nothing at rest
  const speed = useRef<number[][]>(NO_SPEED);
  const [frame, setFrame] = useState<{ key: number; rows: number[][]; q: Quiet }>({ key, rows, q: quiet });
  const hush = hushed(quiet, frame.q);
  // a new key is a new target; the rows themselves are read as they are (target)
  useIso(() => {
    const to = target.current;
    const ms = still || hush ? 0 : durationOf(el.current, "--mu-grow");
    const a = begin(drawn.current, to, stretch);
    if (!ms || sameRows(drawn.current, to) || a.every((r, i) => r === to[i])) {
      drawn.current = to;
      setFrame({ key, rows: to, q: quiet });
      return;
    }
    const ease = easeOf(el.current);
    const t0 = performance.now();
    const v0 = speed.current;
    speed.current = NO_SPEED;
    // with `keeps`, what goes to nothing is gone before what comes from nothing starts
    const at = (k: number, from: number, v: number) =>
      !keeps || from === v
        ? k
        : v === 0
          ? Math.min(1, k / LEAVE)
          : from === 0
            ? Math.max(0, (k - LEAVE) / (1 - LEAVE))
            : k;
    let [raf, last] = [0, 0];
    const tick = (now: number) => {
      const k = Math.min(1, (now - t0) / ms);
      const all = ease(k);
      const step = (from: number, v: number, speed: number) => {
        const its = at(k, from, v);
        // how far the speed it had still takes it
        return mix(from, v, its === k ? all : ease(its)) + speed * ms * k * (1 - its) ** 3;
      };
      const cur = k < 1 ? to.map((r, i) => r.map((v, j) => step(a[i]?.[j] ?? v, v, v0[i]?.[j] ?? 0))) : to;
      const [was, dt] = [drawn.current, now - t0 - last];
      last = now - t0;
      speed.current =
        keeps && k < 1 && dt > 0 ? cur.map((r, i) => r.map((v, j) => (v - (was[i]?.[j] ?? v)) / dt)) : NO_SPEED;
      drawn.current = cur;
      setFrame({ key, rows: cur, q: quiet });
      if (k < 1) raf = requestAnimationFrame(tick);
    };
    setFrame({ key, rows: a, q: quiet });
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [key, still, hush, quiet, el, target, stretch, keeps]);
  // a running change at its frame (or landed); one not yet begun where it starts (its effect runs before the paint)
  if (frame.key === key) return frame.rows;
  if (still || hush) return rows;
  return begin(frame.rows, rows, stretch);
}
/** Two places that take turns, for a figure or an axis's words: a new value goes in the place that is off and turns it
    on, so the old leaves (--mu-swap-leave) and the new arrives a beat later (--mu-swap-arrive, over --mu-enter), the
    core swap slot's own timing. The first value is on from the first paint: nothing arrives. On a `quiet` change (a
    live reading) the new value takes the place that is on, in place */
export function useFlip<T>(value: T, key: string, quiet: Quiet = false) {
  const [s, set] = useState({ a: value, b: value, ka: key, kb: key, on: 0, q: quiet });
  const same = (s.on ? s.kb : s.ka) === key;
  if (same && s.q === quiet) return s;
  // the place the value goes in and turns on: the one that is on for the same value or a quiet change, else the other
  const on = same || hushed(quiet, s.q) ? s.on : 1 - s.on;
  const next = on ? { ...s, b: value, kb: key, on, q: quiet } : { ...s, a: value, ka: key, on, q: quiet };
  set(next);
  return next;
}

/* ── the reading surface: one tab stop over the plot, a slider along the parts (its element says role="slider",
   tabIndex 0 and aria-valuenow) ── */
const CLOSE = 160; // ms a pointer may leave the plot before the reading closes (a pass between two parts keeps it)
const GAP = 6; // px from the part to the pill (--mu-space-1-5)
const AIR = 2; // px around the pill inside which a word counts as under it (--mu-space-0-5)
/** where a reading's part sits in the plot: its x, and the y of its highest mark */
export type Anchor = [x: number, y: number];

/** the part nearest the pointer along x: `at` is each part's x in the plot's own px */
export const nearX = (n: number, at: (i: number) => number) => (e: PointerEvent<HTMLElement>) => {
  if (!n) return null;
  const b = e.currentTarget.getBoundingClientRect();
  const z = b.width / (e.currentTarget.offsetWidth || 1) || 1;
  const x = (e.clientX - b.left) / z;
  let best = 0;
  for (let i = 1; i < n; i++) if (Math.abs(at(i) - x) < Math.abs(at(best) - x)) best = i;
  return best;
};
/** The reading surface's handlers. `pick` names the part under a pointer (or none); `move` the part a key goes to
    from the open one (c, or -1 when none reads), undefined for a key it leaves to the rest: ← → ↑ ↓ a part, Home and
    End the ends, Escape closes. Any key, a blur and the chart's leaving clear the close's timer */
export function useReading(
  n: number,
  pick: (e: PointerEvent<HTMLElement>) => number | null,
  active: number | null,
  set: (i: number | null) => void,
  move?: (key: string, c: number) => number | null | undefined,
) {
  const timer = useRef(0);
  const stop = () => window.clearTimeout(timer.current);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const go = (e: PointerEvent<HTMLElement>) => {
    const to = pick(e);
    stop();
    if (to != null) set(to);
  };
  return {
    "aria-orientation": "horizontal" as const,
    "aria-valuemin": 0,
    "aria-valuemax": Math.max(0, n - 1),
    onPointerMove: go,
    onPointerDown: (e: PointerEvent<HTMLElement>) => e.pointerType === "touch" && go(e),
    onPointerLeave: (e: PointerEvent<HTMLElement>) => {
      if (e.pointerType === "touch") return;
      stop();
      timer.current = window.setTimeout(() => set(null), CLOSE);
    },
    onBlur: () => {
      stop();
      set(null);
    },
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
      if (composing(e)) return;
      stop();
      const c = active ?? -1;
      const k = e.key;
      let to = move?.(k, c);
      if (to === undefined) {
        // Escape closes an open reading; with none open it is left to what holds the chart (a dialog closes)
        if (k === "Escape") {
          if (c < 0) return;
          to = null;
        } else if (k === "Home") to = 0;
        else if (k === "End") to = n - 1;
        else if (k === "ArrowRight" || k === "ArrowUp") to = c < 0 ? 0 : Math.min(n - 1, c + 1);
        else if (k === "ArrowLeft" || k === "ArrowDown") to = c < 0 ? n - 1 : Math.max(0, c - 1);
      }
      if (to === undefined) return;
      e.preventDefault();
      set(to);
    },
  };
}

/** the pill's place: above its part (beside it with no room above), clamped inside the card, in the plot's own px;
    a word of the card it lies over (data-mu-word) hides while it reads (data-covered), so none peeks out at its edges.
    Placed when its anchor changes (not at every commit: a live chart pays no layout a push), and again when its own
    size does (new words, a font that lands late) */
function usePill(ref: RefObject<HTMLElement | null>, anchor: Anchor | null) {
  const at = useLatest(anchor);
  const was = useRef(false);
  const [ax, ay] = anchor ?? [Number.NaN, Number.NaN];
  useIso(() => {
    const on = !Number.isNaN(ax);
    if (!on && !was.current) return;
    was.current = on;
    if (ref.current) placePill(ref.current, on ? [ax, ay] : null);
  }, [ref, ax, ay]);
  useIso(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => at.current && placePill(el, at.current));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref, at]);
}
/** the pill at its anchor (or closed, null), and the words it covers marked */
function placePill(el: HTMLElement, anchor: Anchor | null) {
  const plot = el.parentElement;
  const card = el.closest<HTMLElement>(".mu-card");
  const words = card ? [...card.querySelectorAll<Element>("[data-mu-word]")] : [];
  const cover = (hit: (r: DOMRect) => boolean) => {
    const r = words.map((w) => hit(w.getBoundingClientRect()));
    words.forEach((w, i) => {
      w.toggleAttribute("data-covered", r[i]);
    });
  };
  if (!plot || !card || !anchor) return cover(() => false);
  const [ax, ay] = anchor;
  const tw = el.offsetWidth;
  const th = el.offsetHeight;
  const b = plot.getBoundingClientRect();
  const c = card.getBoundingClientRect();
  const z = b.width / (plot.offsetWidth || 1) || 1;
  // the card's inner edge, in the plot's own px: the pill keeps half the card's inset from every side, and stays
  // under the head (its title, its range or its span are never under it)
  const pad = parseFloat(getComputedStyle(card).paddingTop) / 2; // a computed padding is always px
  const head = card.querySelector(".mu-chart-head")?.getBoundingClientRect();
  const x0 = (c.left - b.left) / z + pad;
  const x1 = (c.right - b.left) / z - pad - tw;
  const y0 = head ? (head.bottom - b.top) / z + GAP : (c.top - b.top) / z + pad;
  let X = ax - tw / 2;
  let Y = ay - th - GAP;
  if (Y < y0) {
    // no room above: beside the part, on the side with room
    Y = Math.max(y0, ay - th / 2);
    X = ax + 2 * GAP <= x1 ? ax + 2 * GAP : ax - 2 * GAP - tw;
  }
  X = Math.min(Math.max(X, x0), x1);
  // in a card corner (both near insets inside its radius and 4) both take the smaller, never under pad, so the pill
  // sits in the corner evenly and its corner stays concentric with the card's (it moves toward the edges, off its part)
  const rr = parseFloat(getComputedStyle(card).borderRadius) + 4;
  const left = X - x0 < x1 - X;
  const s = (left ? X - x0 : x1 - X) + pad;
  const up = Y - (c.top - b.top) / z;
  const v = Math.min(up, (c.bottom - b.top) / z - Y - th);
  const e = Math.max(Math.min(s, v), pad);
  if (v < rr && s < rr) {
    X += left ? e - s : s - e;
    Y += up === v ? e - v : v - e;
  }
  X = Math.round(X);
  Y = Math.round(Y);
  el.style.translate = `${X}px ${Y}px`;
  const l = b.left + (X - AIR) * z;
  const t = b.top + (Y - AIR) * z;
  const R = l + (tw + 2 * AIR) * z;
  const B = t + (th + 2 * AIR) * z;
  cover((w) => w.left < R && l < w.right && w.top < B && t < w.bottom);
}

/** the plot's width, read as it mounts, before the first paint (the server draws the frame, not the plot), so a chart is
    whole in the first frame it shows; and again when it changes */
export function useWidth(ref: RefObject<HTMLElement | null>) {
  const [w, setW] = useState(0);
  useIso(() => {
    const el = ref.current;
    if (!el) return;
    setW(el.clientWidth);
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, [ref]);
  return w;
}

/* ── labels kept apart: one rule for every chart's words (a waterfall's values, a sankey's labels, a step's words, a
   date's), so no two ever print into each other, whatever the data or the width ── */
/** the least air between two labels, px (--mu-space-1) */
export const APART = 4;
/** the box a label takes, in px: a DOMRect will do */
export type Box = { left: number; right: number; top: number; bottom: number };
/** Which labels stand apart: in their reading order, each that would come within `air` of one kept before it (the
    distance between their boxes, so a value a line above its neighbour keeps its place) is left out (false); a label
    with no box (null) is out too. The first always stays, and the reading still says what a left-out label said */
export function apart(boxes: readonly (Box | null)[], air = APART): boolean[] {
  const kept: Box[] = [];
  return boxes.map((b) => {
    if (!b) return false;
    const meets = kept.some((k) => {
      const dx = Math.max(0, b.left - k.right, k.left - b.right);
      const dy = Math.max(0, b.top - k.bottom, k.top - b.bottom);
      return Math.hypot(dx, dy) < air;
    });
    if (!meets) kept.push(b);
    return !meets;
  });
}
/** a label's box as laid out: its words' em box (its font size tall: a line's leading above and below is air, so two
    values a line apart never count as meeting), across its parts when it has some (a count over its name); null when
    it takes none */
const boxOf = (el: Element): Box | null => {
  const parts = el.children.length ? [...el.children].filter((c) => c.tagName.toLowerCase() !== "title") : [el];
  let box: Box | null = null;
  for (const c of parts) {
    const r = c.getBoundingClientRect();
    if (!r.width && !r.height) continue;
    const t = Math.max(0, (r.height - (Number.parseFloat(getComputedStyle(c).fontSize) || r.height)) / 2);
    const b = { left: r.left, right: r.right, top: r.top + t, bottom: r.bottom - t };
    box = box
      ? {
          left: Math.min(box.left, b.left),
          right: Math.max(box.right, b.right),
          top: Math.min(box.top, b.top),
          bottom: Math.max(box.bottom, b.bottom),
        }
      : b;
  }
  return box;
};
/** Labels placed apart: each at its home, else at the first of its other places (`alts`, px down, so a value
    can take the far end of its bar) that keeps `air` from every label placed before it and from every mark
    (`marks`, the bars), and stays inside `bounds`.
    Only where some label has no such place, every k-th label is shown (k the least for which all of them place), a
    rule a reader sees, never one lone label left out. Returns each label's shift, or null where it is left out */
export function placeApart(
  boxes: readonly (Box | null)[],
  alts: readonly (readonly number[])[] = [],
  air = APART,
  bounds?: Box,
  marks: readonly Box[] = [],
): (number | null)[] {
  const near = (b: Box, k: Box) =>
    Math.hypot(Math.max(0, b.left - k.right, k.left - b.right), Math.max(0, b.top - k.bottom, k.top - b.bottom)) < air;
  const inside = (b: Box) => !bounds || (b.top >= bounds.top && b.bottom <= bounds.bottom);
  for (let k = 1; ; k++) {
    const kept: Box[] = [];
    const plan = boxes.map((b, i) => {
      if (!b || i % k > 0) return null;
      for (const dy of [0, ...(alts[i] ?? [])]) {
        const m = { ...b, top: b.top + dy, bottom: b.bottom + dy };
        if ((dy === 0 || (inside(m) && !marks.some((o) => near(m, o)))) && !kept.some((o) => near(m, o))) {
          kept.push(m);
          return dy;
        }
      }
      return undefined;
    });
    if (!plan.includes(undefined) || k >= boxes.length) return plan.map((v) => v ?? null);
  }
}
/** The labels under `ref` that match `sel` placed apart (`placeApart`), in document order: measured after layout and
    again when the fonts land (while they are still loading). A label's other places are its `data-alt` (px down,
    space-separated), clear of the marks that match `marks`; one moved is
    shifted by `translate`, one left out hidden (visibility). `sig` names what places them (their words and where they
    sit), so they are measured again when it changes. With `group` (a data attribute's name, as `"col"` for
    `data-col`), the labels that share its value are placed on their own, each group its own every k-th (a sankey's
    column), for groups whose labels never meet another group's */
export function useApart(
  ref: RefObject<Element | null>,
  sel: string,
  sig: unknown,
  air = APART,
  marks = "[data-mark]",
  group?: string,
) {
  useIso(() => {
    const root = ref.current;
    if (!root) return;
    let live = true;
    const run = () => {
      if (!live) return;
      const ls = [...root.querySelectorAll<HTMLElement | SVGElement>(sel)];
      for (const l of ls) {
        l.dataset.apart = ""; // the contract's mark: a label this rule places
        l.style.visibility = "";
        l.style.translate = "";
      }
      const alts = ls.map((l) => (l.dataset.alt ?? "").split(" ").filter(Boolean).map(Number));
      const boxes = ls.map(boxOf);
      // a moved label stays inside the drawing (its svg), clear of every mark
      const bounds = (ls[0]?.closest("svg") ?? root).getBoundingClientRect();
      const ms = [...root.querySelectorAll(marks)].map((m) => m.getBoundingClientRect());
      const plan: (number | null)[] = [];
      const groups = new Map<string, number[]>();
      ls.forEach((l, i) => {
        const g = group ? (l.dataset[group] ?? "") : "";
        groups.set(g, [...(groups.get(g) ?? []), i]);
      });
      for (const at of groups.values()) {
        const part = placeApart(
          at.map((i) => boxes[i] ?? null),
          at.map((i) => alts[i] ?? []),
          air,
          bounds,
          ms,
        );
        at.forEach((i, j) => {
          plan[i] = part[j] ?? null;
        });
      }
      ls.forEach((l, i) => {
        const dy = plan[i];
        l.style.visibility = dy == null ? "hidden" : "";
        l.style.translate = dy ? `0 ${dy}px` : "";
      });
    };
    run();
    // once more when the fonts land, only while they are still loading: once they have, the run above is the last
    if (document.fonts && document.fonts.status !== "loaded") document.fonts.ready.then(run);
    return () => {
      live = false;
    };
  }, [ref, sel, sig, air, marks, group]);
}
/** The least a word can be cut to and still read, px: its first word whole and the ellipsis (an em), or all of it
    when that is shorter. A cut never lands inside the first word, where none of it would read */
export function leastOf(el: HTMLElement) {
  const all = el.scrollWidth;
  const t = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() as Text | null;
  const at = t ? t.data.search(/[\s\u00a0]/) : -1;
  if (!t || at < 1) return all;
  const r = document.createRange();
  r.setStart(t, 0);
  r.setEnd(t, at);
  // in layout px, whatever a parent's transform scales it by on screen
  const box = el.getBoundingClientRect().width;
  const scale = box && el.offsetWidth ? box / el.offsetWidth : 1;
  return Math.min(
    all,
    Math.ceil(r.getBoundingClientRect().width / scale + (Number.parseFloat(getComputedStyle(el).fontSize) || 0)),
  );
}
/** A step axis's k (a waterfall's steps, a funnel's stages): each step's word is cut with an ellipsis to its slot
    before any step goes unnamed; only a slot too narrow for a word's least (`leastOf`) names every k-th step, each
    with k slots of room, k the least for which all fit. `least` are the words' least widths, `slot` the px between
    two steps */
export function stepEvery(least: readonly number[], slot: number, air = APART) {
  let k = 1;
  while (k < least.length && least.some((v, i) => i % k === 0 && v > k * slot - air)) k++;
  return k;
}
/** True when a series has no figure naming it: the chart then shows the legend, so every series it draws has a key
    with its name and can be switched (the line chart's rule, for every chart whose figures may name series) */
export const unnamed = (kpis: readonly Kpi[], count: number) => {
  const named = new Set(kpis.map((k) => k.series));
  return Array.from({ length: count }, (_, j) => j).some((j) => !named.has(j));
};

/* ══ the parts every chart shows the same way, composed of the core's ══ */

/** the head: the title, then the range (a standalone chart) or the span (a chart on a screen, whose page holds the
    one range). Five ranges at most: past five, the rest are left out, and said while you build */
export function ChartHead({
  title,
  meta,
  ranges,
  range,
  onRange,
  label,
  name,
}: {
  title: ReactNode;
  meta?: ReactNode;
  ranges?: string[];
  range?: string;
  onRange?: (r: string) => void;
  label: string;
  name?: string;
}) {
  const many = ranges && ranges.length > 1;
  const past = (ranges?.length ?? 0) > 5;
  useEffect(() => {
    if (!past) return;
    try {
      if (process.env.NODE_ENV !== "production") console.warn(`Chart "${label}": five ranges at most`);
    } catch {
      // no bundler wrote the flag in (no process): nothing is said
    }
  }, [past, label]);
  return (
    <CardHeader status={title} meta={many ? undefined : meta} className="mu-chart-head">
      {many && (
        <Segmented
          size={28}
          label={label}
          name={name}
          options={ranges.slice(0, 5).map((r) => ({ value: r, children: r }))}
          value={range}
          onValueChange={onRange}
        />
      )}
    </CardHeader>
  );
}

const ARROW = {
  up: <path d="M6 10V2.5M2.8 5.6L6 2.4l3.2 3.2" />,
  down: <path d="M6 2v7.5M2.8 6.4L6 9.6l3.2-3.2" />,
};
/** a series' key: the chip's dot in its colour and its name; with `toggle`, a quiet pick that hides or shows it (its
    state on aria-pressed; off, the chip greys it out struck through, the board's quiet look, owner 7 Dec). Exported
    for a chart's own keys: a part's share, a step's kind, a ring's limit */
export function Key({
  tone,
  on = true,
  toggle,
  children,
}: {
  tone: string;
  on?: boolean;
  toggle?: () => void;
  children: ReactNode;
}) {
  return (
    <Chip
      className="mu-chart-key"
      style={{ "--mu-chip-tone": tone } as CSSProperties}
      icon={<i className="mu-chip-dot" />}
      {...(toggle ? { quiet: true, pressed: on, onPressedChange: toggle } : {})}
    >
      {children}
    </Chip>
  );
}
/** a figure: its key or its label, the number with its change as a chip (coloured only when the chart knows good from
    bad), a quiet line. The number and its change swap when they change */
function Stat({
  kpi,
  tone,
  shown = true,
  onToggle,
  good,
  quiet,
}: {
  kpi: Kpi;
  tone?: string;
  shown?: boolean;
  onToggle?: () => void;
  good?: Direction;
  quiet?: Quiet;
}) {
  const f = useFlip(kpi, [kpi.value, kpi.delta, kpi.trend, kpi.deltaGood ?? good].join("|"), quiet);
  const fig = (k: Kpi, on: boolean) => {
    const trend = k.trend ?? "up";
    const g = k.deltaGood ?? good;
    const word = on ? "" : undefined;
    return (
      <span className="mu-chart-fig" data-on={on || undefined}>
        <span className="mu-chart-n" data-mu-word={word}>
          {k.value}
        </span>
        {k.delta && (
          <Chip
            className="mu-chart-delta"
            data-mu-word={word}
            tone={g ? (g === trend ? "ok" : "fail") : undefined}
            icon={
              <svg viewBox="0 0 12 12" aria-hidden="true">
                {ARROW[trend]}
              </svg>
            }
          >
            {k.delta}
          </Chip>
        )}
      </span>
    );
  };
  return (
    <div className="mu-chart-stat" data-off={shown ? undefined : ""}>
      {tone ? (
        <Key tone={tone} on={shown} toggle={onToggle}>
          {kpi.label}
        </Key>
      ) : (
        <span className="mu-chart-label" data-mu-word="">
          {kpi.label}
        </span>
      )}
      <SwapSlot className="mu-chart-figs">
        {fig(f.a, !f.on)}
        {fig(f.b, !!f.on)}
      </SwapSlot>
      {kpi.note && (
        <span className="mu-chart-note" data-mu-word="">
          {kpi.note}
        </span>
      )}
    </div>
  );
}
/** words that swap when they change (a figure, a row's value): the old leaves, the new arrives a beat later */
export function Swap({ children, className }: { children: string; className?: string }) {
  const f = useFlip(children, children);
  return (
    <SwapSlot className={className}>
      <span data-on={!f.on || undefined}>{f.a}</span>
      <span data-on={!!f.on || undefined}>{f.b}</span>
    </SwapSlot>
  );
}
/** the figures under the plot; one that names a series carries its key, which hides or shows that series */
export function Stats({
  kpis,
  series = [],
  shown = [],
  toggle,
  good,
  quiet,
}: {
  kpis: Kpi[];
  series?: Series[];
  shown?: boolean[];
  toggle?: (j: number) => void;
  good?: Direction;
  /** a live chart's push count (or true): a figure that changes with it lands in place */
  quiet?: Quiet;
}) {
  if (!kpis.length) return null;
  return (
    <div className="mu-chart-stats">
      {kpis.map((k) => {
        // a figure naming no series reads place -1: no series there, so no key, and shown
        const j = k.series ?? -1;
        const s = series[j];
        return (
          <Stat
            key={k.label}
            kpi={k}
            good={good}
            quiet={quiet}
            tone={s && toneOf(s, j)}
            shown={shown[j] !== false}
            onToggle={s && toggle && series.length > 1 ? () => toggle(j) : undefined}
          />
        );
      })}
    </div>
  );
}
/** a key that names and does not switch (a part's share, a step's kind): its colour and its words */
export type LegendKey = { tone: string; words: string };
/** a key's own width, whole: its box, and the words it cuts with an ellipsis when its column is narrower */
const keyWidth = (k: HTMLElement) => {
  const w = k.querySelector(".mu-chip-words");
  return k.offsetWidth + (w ? Math.max(0, w.scrollWidth - w.clientWidth) : 0);
};
/** The legend's rows: the keys on one line where their own widths and the gaps fit it; where they can't, the fewest
    rows of balanced columns (a grid, filled across, each column as wide as its widest key) whose last row never holds
    a key alone; one column at the worst. So no key ever sits alone on a row, nor runs out of the card. data-rows says
    "2" for two rows and "wrap" past two (the share ring's and share tile's live words), --mu-chart-legend-cols the
    columns; measured again when the row or a key changes size (a width, a font that lands late); `sig` names the
    keys */
function useRows(ref: RefObject<HTMLElement | null>, sig: string) {
  const [lay, setLay] = useState({ rows: 1, cols: 1 });
  useIso(() => {
    const row = ref.current;
    if (!row) return;
    const keys = [...row.children].map((c) => (c.tagName === "LI" ? (c.firstElementChild ?? c) : c) as HTMLElement);
    const fit = () => {
      const gap = Number.parseFloat(getComputedStyle(row).columnGap) || 0;
      const ws = keys.map(keyWidth);
      const n = ws.length;
      const span = (w: number[]) => w.reduce((t, v) => t + v, 0) + gap * Math.max(0, w.length - 1);
      const room = row.clientWidth + 0.5;
      let next = { rows: 1, cols: n };
      if (n > 1 && span(ws) > room)
        for (let c = n - 1; c >= 1; c--) {
          const r = Math.ceil(n / c);
          // balanced (the fewest columns for its rows), and no key alone on the last row
          if (c !== Math.ceil(n / r) || (c > 1 && n - c * (r - 1) === 1)) continue;
          const cols = Array.from({ length: c }, (_, j) => Math.max(0, ...ws.filter((_, i) => i % c === j)));
          next = { rows: r, cols: c };
          if (span(cols) <= room) break;
        }
      setLay((l) => (l.rows === next.rows && l.cols === next.cols ? l : next));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(row);
    for (const k of keys) ro.observe(k);
    return () => ro.disconnect();
  }, [ref, sig]);
  return lay.rows === 1
    ? {}
    : { "data-rows": lay.rows === 2 ? "2" : "wrap", style: { "--mu-chart-legend-cols": lay.cols } as CSSProperties };
}
/** The legend: a key a series, each a press that hides or shows it; or, given `keys`, a list of keys that name (a
    part's share, a step's kind), so a screen reader hears each. Either way its keys are balanced across rows (no key
    alone on a row) and spaced by the core's one set of gaps (chart.css) */
export function Legend({
  series = [],
  shown = [],
  toggle,
  keys,
  className,
}: {
  series?: Series[];
  shown?: boolean[];
  toggle?: (j: number) => void;
  /** Keys that name rather than switch, in place of `series`. */
  keys?: LegendKey[];
  /** The chart's own class for its legend. */
  className?: string;
}) {
  const ref = useRef<HTMLElement>(null);
  const words = keys ? keys.map((k) => k.words) : series.map((s) => s.name);
  const rows = useRows(ref, words.join("|"));
  const cls = className ? `mu-chart-legend ${className}` : "mu-chart-legend";
  if (keys) {
    if (!keys.length) return null;
    const ks = keysOf(words);
    return (
      <ul ref={ref as RefObject<HTMLUListElement | null>} className={cls} {...rows}>
        {keys.map((k, j) => (
          <li key={ks[j]}>
            <Key tone={k.tone}>{k.words}</Key>
          </li>
        ))}
      </ul>
    );
  }
  if (series.length < 2) return null;
  return (
    <div ref={ref as RefObject<HTMLDivElement | null>} className={cls} {...rows}>
      {series.map((s, j) => (
        <Key key={s.name} tone={toneOf(s, j)} on={shown[j] !== false} toggle={toggle && (() => toggle(j))}>
          {s.name}
        </Key>
      ))}
    </div>
  );
}

/** One row of figures under a ring (the progress ring's and the multi-ring's): its name, then its value. The
    value holds its line (never wraps, never squeezed under its width; a value of words past six tenths of the row is
    cut); the name gives way first, cut with an ellipsis (a key cuts its own words). A row 32 tall on a hairline,
    tabular (chart.css) */
export type ChartRow = { id: string; name: ReactNode; value: string; off?: boolean };
/** the rows of figures under a ring, a description list: each row a name and its value (ChartRow) */
export function Rows({
  rows = [],
  className,
  rowClassName,
}: {
  rows?: ChartRow[];
  className?: string;
  rowClassName?: string;
}) {
  if (!rows.length) return null;
  return (
    <dl className={className ? `mu-chart-rows ${className}` : "mu-chart-rows"}>
      {rows.map((r) => (
        <div
          key={r.id}
          className={rowClassName ? `mu-chart-row ${rowClassName}` : "mu-chart-row"}
          data-off={r.off ? "" : undefined}
        >
          <dt>{typeof r.name === "string" ? <span className="mu-chart-row-name">{r.name}</span> : r.name}</dt>
          <dd>
            <Swap className="mu-chart-row-value">{r.value}</Swap>
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** The surface a reading moves on, for a chart that has nothing of its own in it: hand it what useReading gives. */
export function ReadingHand({
  at,
  label,
  words = label,
  ...hand
}: ComponentPropsWithoutRef<"div"> & { at: number | null; label: string; words?: string }) {
  return (
    <div
      className="mu-chart-hit"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={at ?? 0}
      aria-valuetext={words}
      {...hand}
    />
  );
}

/** the reading's pill: the core chip on the float surface, over a hairline at its part (`rule`), placed in the card.
    A tooltip hidden from a screen reader, which hears the same words once, as the slider's value */
export function Reading({ anchor, rule, children }: { anchor: Anchor | null; rule?: boolean; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  usePill(ref, anchor);
  return (
    <>
      {rule && anchor && (
        <span
          aria-hidden="true"
          className="mu-chart-rule"
          style={{ translate: `${Math.round(anchor[0] - 0.5)}px 0` }}
        />
      )}
      <Chip ref={ref} role="tooltip" aria-hidden="true" className="mu-chart-read" data-open={anchor ? "" : undefined}>
        {anchor ? children : null}
      </Chip>
    </>
  );
}

/** a word's box where it comes to rest, read while it is still on its way there */
const restOf = (w: Element) => {
  const b = boxOf(w);
  const { e, f } = new DOMMatrixReadOnly(getComputedStyle(w).transform);
  return b && { left: b.left - e, right: b.right - e, top: b.top - f, bottom: b.bottom - f };
};

/** the words in both of an axis's places go from where they stood to where they stand, on the marks' own clock; the
    others leave first, then the new ones come */
function wordsGo(axis: HTMLElement | null) {
  const ms = durationOf(axis, "--mu-grow");
  const on = axis?.querySelector<HTMLElement>(":scope > [data-on]");
  const off = axis?.querySelector<HTMLElement>(":scope > :not([data-on])");
  const say = (row: Element) => [...row.children].map((w) => w.textContent).join("|");
  // the same words in the same order: a new width laid them out again, and nothing travels for that
  if (!axis || !on || !off || !ms || say(on) === say(off) || stillAt(axis)) return;
  const easing = getComputedStyle(axis).getPropertyValue("--mu-ease-travel") || "ease";
  const were = [...off.children] as HTMLElement[];
  const go = [...on.children].map((w) => {
    const old = were.find((o) => !o.hidden && o.textContent === w.textContent);
    return { w: w as HTMLElement, old, a: old?.getBoundingClientRect(), b: w.getBoundingClientRect() };
  });
  if (!go.some(({ old }) => old)) return;
  const seen = { opacity: 1, visibility: "visible" };
  on.animate([seen, seen], ms);
  for (const { w, old, a, b } of go) {
    if (old && a) {
      const x = a.left + a.width / 2 - b.left - b.width / 2;
      w.animate([{ transform: `translate(${x}px, ${a.top - b.top}px)` }, { transform: "none" }], {
        duration: ms,
        easing,
      });
      old.animate([{ opacity: 0 }, { opacity: 0 }], ms);
    } else w.animate([{ opacity: 0 }, { opacity: 0, offset: LEAVE }, { opacity: 1 }], ms);
  }
}

/** the x axis's words, each at its part's x (its share of the plot's width, f), centred on it; with `ends`, a word at
    an end held to it. They swap on a data change; a quiet one (a live reading) replaces them in place. Read with all of
    them laid out (a word's place never hangs on another's) before the paint, and again when the fonts land, they are
    kept apart (`apart`), so no two words ever print over each other, at any width, whatever a chart hands it:
    - dates (the default): every k-th is kept (counted back from the last, so the newest keeps its word), the smallest
      k for which none come within 4px of another; a skipped date reads from its neighbours;
    - `steps` (a waterfall's steps): each word is cut with an ellipsis to its own slot before any is hidden, as a
      step skipped can't be read from its neighbours; a step may carry a short word (its third, "Sup." for
      "Support"), which stands in for its word where the slot is too narrow for that word's least (a one-word name
      can't be cut; its short word fits); only a slot too narrow even for those names every k-th (`stepEvery`),
      each held inside the plot. With "all" (things side by side, a category's bars) none goes unnamed: where
      they don't all fit on one line they are cut to a wide slot, or take two lines in turn over narrow ones.
    A date is held inside the plot too, so the first one under a thin bar never runs into the card's edge. The words leaving keep theirs while they fade; once off, a row shows all its words again (it rests one way) */
export function AxisX({
  words,
  width,
  ends,
  steps,
  quiet,
  follow,
}: {
  words: [word: string, f: number, short?: string][];
  width: number;
  ends?: boolean;
  /** Each word a step's name, cut to its slot before any is hidden; its short word stands in where that names more.
   *  "all": things side by side, so every one is named, cut only on a wide slot, on two lines in turn on a narrow one. */
  steps?: boolean | "all";
  quiet?: Quiet;
  /** A word that stays goes to its new place with its part (`useTravel`'s `follow`), and doesn't swap for itself. */
  follow?: boolean;
}) {
  const s = useFlip(words, JSON.stringify(words), quiet);
  const ref = useRef<HTMLDivElement>(null);
  // which steps' short words stand in for their words ("1" at each), read before the paint from each word's least
  const [short, setShort] = useState("");
  const turn = useRef(s.on);
  useIso(() => {
    const el = ref.current;
    const sets = [s.a, s.b];
    let wait = 0;
    let timer = 0;
    const thin = () => {
      // the row that is on first: a step row that is off takes its pattern (below)
      const on = { hide: [] as boolean[], room: "", two: false };
      let fading = false;
      const rows = [...(el?.children ?? [])].map((row, ri) => [row, ri] as const);
      rows.sort(([a], [b]) => +b.hasAttribute("data-on") - +a.hasAttribute("data-on"));
      for (const [row, ri] of rows) {
        // a row leaving keeps its words as they read while it fades; once off (its visibility turned) it shows all
        // its words (a step row: the pattern of the one on), so it rests the same however it got there, with motion
        // (the rows take turns) or without (one is replaced in place). Its visibility turns at the end of its fade, at
        // a moment no event marks, so it is read again then
        const gone = getComputedStyle(row).visibility === "hidden";
        if (!row.hasAttribute("data-on") && !gone) {
          const cs = getComputedStyle(row);
          const ms = (v: string) => v.split(",").map((t) => Number.parseFloat(t) * (t.includes("ms") ? 1 : 1000) || 0);
          const ds = ms(cs.transitionDelay);
          wait = Math.max(wait, ...ms(cs.transitionDuration).map((d, i) => d + (ds[i] ?? ds[0] ?? 0)));
          fading = true;
          continue;
        }
        const e = [...row.children] as HTMLElement[];
        row.removeAttribute("data-two");
        for (const w of e) {
          w.hidden = false;
          if (steps) w.style.maxWidth = "";
        }
        if (gone) {
          if (steps)
            e.forEach((w, i) => {
              w.hidden = !!on.hide[i];
              w.style.maxWidth = on.room;
            });
          row.toggleAttribute("data-two", on.two);
          continue;
        }
        if (steps) {
          const set = sets[ri] ?? [];
          const xs = set.map(([, f]) => f * width);
          const slot = xs.length > 1 ? Math.min(...xs.slice(1).map((x, i) => Math.abs(x - (xs[i] ?? 0)))) : width;
          // a step's short word stands in where its slot is too narrow for its own word's least (read whether it is
          // drawn or not: one not drawn on a probe word laid beside it and taken out again)
          if (set.some(([w, , sh]) => sh != null && sh !== w)) {
            const leastAs = (w: HTMLElement, t: string) => {
              const p = w.cloneNode(false) as HTMLElement;
              p.hidden = false;
              p.style.maxWidth = "";
              p.style.visibility = "hidden";
              p.textContent = t;
              w.after(p);
              const v = leastOf(p);
              p.remove();
              return v;
            };
            const want = e
              .map((w, i) => {
                const [word = "", , sh] = set[i] ?? [];
                if (sh == null || sh === word) return "0";
                return (short[i] === "1" ? leastAs(w, word) : leastOf(w)) > slot - APART ? "1" : "0";
              })
              .join("");
            if (want !== short) setShort(want);
          }
          const nat = e.map((w) => w.offsetWidth);
          // things side by side: whole on one line where they clear each other; cut to its slot where a cut one still
          // says what it is (96); else on two lines in turn, a word then having two slots of its own
          const held = nat.map((n, i) => Math.min(Math.max(xs[i] ?? 0, n / 2), width - n / 2));
          const fit = held.every(
            (x, i) => !i || x - (held[i - 1] ?? 0) >= ((nat[i] ?? 0) + (nat[i - 1] ?? 0)) / 2 + APART,
          );
          // (before a width is known nothing fits, and a row marked then would hold two lines' room as it left)
          on.two = steps === "all" && width > 0 && !fit && slot < 96;
          row.toggleAttribute("data-two", on.two);
          const k = steps === "all" ? (on.two ? 2 : fit ? e.length : 1) : stepEvery(e.map(leastOf), slot);
          const room = Math.max(0, Math.floor(k * slot - APART));
          on.room = `${room}px`;
          e.forEach((w, i) => {
            const half = Math.min(nat[i] ?? 0, room) / 2;
            w.hidden = steps !== "all" && i % k > 0;
            w.style.maxWidth = `${room}px`;
            w.style.insetInlineStart = `${Math.round(Math.min(Math.max(xs[i] ?? 0, half), width - half))}px`;
          });
        } else {
          const at = sets[ri] ?? [];
          e.forEach((w, i) => {
            if (w.dataset.end) return;
            const half = w.offsetWidth / 2;
            w.style.insetInlineStart = `${Math.round(Math.min(Math.max((at[i]?.[1] ?? 0) * width, half), width - half))}px`;
          });
          const r = e.map(restOf);
          // counted back from the last, so the newest keeps its word
          const off = (i: number, k: number) => (e.length - 1 - i) % k > 0;
          const clear = (k: number) =>
            apart(r.map((b, i) => (off(i, k) ? null : b))).every((v, i) => v || off(i, k) || !r[i]);
          let k = 1;
          while (k < e.length && !clear(k)) k++;
          e.forEach((w, i) => {
            w.hidden = off(i, k);
          });
        }
        // the net, for any two still within 4px (a slot under a cut word's least, an end word held in): the later is
        // hidden. Steps are placed 4 apart by construction, so their net allows a px for rounding and a transform
        const line = (n: number) =>
          apart(
            e.map((w, i) => (w.hidden || (on.two && i % 2 !== n) ? null : restOf(w))),
            steps ? APART - 1 : APART,
          );
        const lines = [line(0), on.two ? line(1) : []];
        const keep = e.map((_, i) => lines[on.two ? i % 2 : 0]?.[i]);
        e.forEach((w, i) => {
          if (!w.hidden && !keep[i]) w.hidden = true;
        });
        on.hide = e.map((w) => !!w.hidden);
      }
      return fading;
    };
    thin();
    if (follow && s.on !== turn.current) wordsGo(el);
    turn.current = s.on;
    document.fonts?.ready.then(thin);
    // read again once the fade is through; on a busy page its visibility can turn later than its timing says, so
    // again until it has (a few times at most)
    let tries = 0;
    const after = () => {
      if (thin() && ++tries < 10) timer = window.setTimeout(after, 100);
    };
    if (wait) timer = window.setTimeout(after, wait + 50);
    return () => clearTimeout(timer);
  }, [s, width, steps, short, follow]);
  // keyed by the words (a repeated word counted), never by its place, which is the same for all before a width
  const row = (ws: [string, number, string?][], on: boolean, ks = keysOf(ws.map((p) => p[0]))) => (
    <div className="mu-chart-xs" data-on={on || undefined}>
      {ws.map(([w, f, sh], i) => (
        <span
          key={ks[i]}
          data-mu-word={on ? "" : undefined}
          data-end={ends ? (f <= 0 ? "start" : f >= 1 ? "end" : undefined) : undefined}
          style={{ insetInlineStart: Math.round(f * width) }}
        >
          {steps && short[i] === "1" ? (sh ?? w) : w}
        </span>
      ))}
    </div>
  );
  return (
    <SwapSlot ref={ref} className="mu-chart-x" data-steps={steps ? "" : undefined} aria-hidden="true">
      {row(s.a, !s.on)}
      {row(s.b, !!s.on)}
    </SwapSlot>
  );
}
/** the y axis, in the plot's svg: a hairline at each tick (the base line the key's rim) and its word at the plot's
    end. Its two places take turns as the swap slot's do (chart.css), on a new scale; a quiet one lands in place */
export function AxisY({
  ticks,
  y,
  width,
  plot,
  quiet,
  word,
}: {
  ticks: number[];
  y: (v: number) => number;
  width: number;
  plot: number;
  quiet?: Quiet;
  /** a tick's words; left out, the bare number (axisWord) */
  word?: (n: number) => string;
}) {
  const loc = useLocale();
  const say = word ?? ((n: number) => axisWord(n, loc));
  const at = ticks.map((t) => [t, Math.round(y(t))] as [number, number]);
  const s = useFlip(at, JSON.stringify(at), quiet);
  const g = (ts: [number, number][], on: boolean) => (
    <g className="mu-chart-axis" data-on={on || undefined}>
      <g className="mu-chart-grid">
        {ts.map(([t, ty], i) => (
          <line key={t} data-base={i === 0 ? "" : undefined} x1={0} x2={plot} y1={ty + 0.5} y2={ty + 0.5} />
        ))}
      </g>
      {ts.map(([t, ty]) => (
        <text key={t} data-mu-word={on ? "" : undefined} x={width} y={ty + 4} textAnchor="end">
          {say(t)}
        </text>
      ))}
    </g>
  );
  return (
    <>
      {g(s.a, !s.on)}
      {g(s.b, !!s.on)}
    </>
  );
}
