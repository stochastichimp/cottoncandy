"use client";
// @mu-release 1.0.0

/* ══ Line chart ═════════════════════════════════════════════
   How something moves over time, one line a series: hover or step along it to read a day.

   One look in every light (owner, 7 Dec): the core card, a hairline grid, the neon hues held to 3:1 (--mu-chart-*),
   flat 1.75 lines over a soft wash, 20% of the line's colour fading to none at the base (--mu-chart-wash-line), and the
   one live mark, the last series' newest reading, with its light growing as --mu-bloom does (core/chart.css). A missing
   reading is a gap: the line and its wash break there.

   Numbers. The plot is 168 tall (a layout number); 40 at its end for the axis words and 8 of air before them (layout
   numbers); 8 above and below the readings so a 5 head never meets the card's edge. The scale is fitted to the readings
   (a line's height is its level, not its size), with round ticks (core/chart scale). The live mark's light is as wide
   as 1.25 --mu-bloom (the head and its ring at calm, 4.5) and blurred by a fifth of its width (1.8 at calm).

   Built on the core: Card, and the chart core (core/chart: the scale, the curves, the numbers, the trios, the head with
   its range, the figures, the legend, the axes, the reading and the motion on a data change). Style a part only through
   its root class, its data-slot and the --mu-* tokens.

   Live: readings pushed by `subscribe` land after the given ones, the last `span` shown, the live mark on the newest; a
   reading lands as it is, with no slide, and the axis words change in place (nothing moves at rest). On any other data
   change (a range, a series switched) the lines travel on --mu-grow and the figures and axis words swap (core/chart). A
   lone reading between two gaps draws its dot.

   Expected (`expected`, the first reading still to come): the line goes on past the newest real reading in the quiet
   grey, its wash with it, the live mark stays on the newest real one, and the legend names the two. A reading there
   says it is expected. Left out, nothing changes.

   Changed (`change`, the reading where something changed): an upright on it with what changed over it, its day under
   it, and the line after it in red where the change made things worse, with the card's one light where it falls (until
   the change is taken back) and none on the newest reading. With `answer` the card says so in a sentence, with where it
   stands and one change under the plot (core/answer-card), in place of its head. Left out, nothing changes.

   Bare (`bare`): the plot alone, for a card of your own that says what it is and gives the figure: a stronger line, no
   card, no head, no legend. Named days (`marks`): an upright each with its word at its side, quieter than a change.
   Before (a series' `before`): what the others are held against, dotted and grey, with no wash and no live mark.

   Not here yet: mirror, a table under the plot and the tile size. */

import "../core/tokens.css";
import "./mu-line-chart.css";
import {
  type ComponentProps,
  type CSSProperties,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { Answered, type ChartAnswer } from "../core/answer-card/AnswerCard";
import { Card } from "../core/card/Card";
import {
  AxisX,
  AxisY,
  axisUnit,
  ChartHead,
  type Curve,
  type Direction,
  type Format,
  formatter,
  type Kpi,
  Legend,
  linePath,
  nearX,
  Reading,
  readWords,
  runs,
  type Series,
  Stats,
  scale,
  toneOf,
  unnamed,
  useHidden,
  useReading,
  useTravel,
  useTrio,
  useWidth,
} from "../core/chart";
import { useWords } from "../core/language";
import { useLocale } from "../core/locale";
import { useLatest } from "../core/motion";

export type { ChartAnswer } from "../core/answer-card/AnswerCard";
export type { ChartTone, Curve, Direction, Format, Kpi, Series } from "../core/chart";
/** A limit band across the plot, from one value to another. */
export type Band = { from: number; to: number };
/** The reading where something changed: what stands before it is as it was, the line after it is what came of it. */
export type LineChange = {
  /** The reading's index: the last one before it shows. */
  at: number;
  /** What changed ("New instructions"). Left out when nobody knows: the day is still marked. */
  what?: string;
  /** It made things worse: a lone line is red from here on. */
  worse?: boolean;
};
/** A day with a name: an upright on a reading, and its word beside it. */
export type LineMark = { at: number; what: string };
/** `before`: how it was before, or last year: dotted and grey, never the live one. */
export type LineSeries = Series & { before?: boolean };
export type MuLineChartLabels = {
  /** The range control's name. */
  ranges: string;
  /** A plot with no readings. */
  empty: string;
  /** A missing reading. */
  missing: string;
  /** One series in a reading: {name} and its figure, {v}. */
  value: string;
  /** With `expected`: the readings that came in, and those still to come. */
  actual: string;
  expected: string;
  /** With `answer`: takes its change back, and said when the change didn't go through. */
  undo: string;
  refused: string;
};
export const MU_LINE_CHART_LABELS: MuLineChartLabels = {
  ranges: "Range",
  empty: "No data yet",
  missing: "No reading",
  value: "{name} {v}",
  actual: "So far",
  expected: "Expected",
  undo: "Undo",
  refused: "That didn’t go through. Nothing was changed.",
};

export type MuLineChartProps = Omit<ComponentProps<"figure">, "children" | "hidden" | "title"> & {
  title: string;
  /** One word under each reading, along the x axis. */
  categories?: string[];
  series?: LineSeries[];
  /** The figures under the plot; one that names a series (`series`) carries its key and hides or shows it. */
  kpis?: Kpi[];
  curve?: Curve;
  band?: Band;
  /** The index of the first reading that hasn't happened yet: from the one before it the line is drawn in grey. */
  expected?: number;
  /** Something changed on a reading: the day is marked, and the line after it is red where it made things worse. */
  change?: LineChange;
  /** Days that have a name ("New sign-up page"); two or three at the most. */
  marks?: LineMark[];
  /** The plot alone, with no card, head or legend: it stands in a card of yours that has them. */
  bare?: boolean;
  /** A word under every so many readings, from the first one, and under the last (7 for weeks of days). */
  every?: number;
  /** The chart in a sentence, with where it stands and one change to make: it takes the head's place, the ranges too. */
  answer?: ChartAnswer;
  /** Which way is good for every figure's change (a cost: "down"); left out, a change is never coloured. */
  deltaGood?: Direction;
  /** The span on a screen, whose page holds the one range ("30 days"); shown when there is no range control. */
  meta?: string;
  ranges?: string[];
  /** The range control's form name. */
  rangeName?: string;
  range?: string;
  defaultRange?: string;
  onRangeChange?: (range: string) => void;
  /** The reading open: a category's index, or null. */
  active?: number | null;
  defaultActive?: number | null;
  onActiveChange?: (index: number | null) => void;
  /** The series switched off, by index. */
  hidden?: number[];
  defaultHidden?: number[];
  onHiddenChange?: (hidden: number[]) => void;
  /** The series whose newest reading is the one live mark (its faint light at calm); null for none. Default: the last. */
  live?: number | null;
  /** Live readings: called once with a push for each new reading (one value a series, and its x word); returns a stop.
      Keep it stable. Each reading lands after the given ones, the oldest leaving past `span`. */
  subscribe?: Subscribe;
  /** Live: how many readings show; left out, as many as were given. */
  span?: number;
  format?: Format;
  /** The axis' unit, a template round each tick: "£{v}k" for a chart in thousands of pounds. */
  axis?: string;
  /** The plot's height in px, its axis words not counted (`168`): less, for a chart on a page that has to end in a laptop's window. */
  height?: number;
  labels?: Partial<MuLineChartLabels>;
};

const PLOT = 168; // the plot's height, left out
const YW = 40; // the axis words' column at the plot's end
const AIRX = 8; // between the plot and its axis words
const BARE = 44; // both of them, on the bare one
const WHAT = 24; // over the plot, for what changed: its line and the air under it
const WORD = 22; // a named day's word and the line's own width under it, from the plot's top
const FALL = 30; // the light where a line falls: its reach
const PAD = 8; // above the top and under the floor, so the head's ring stays inside

/* ── live readings: the line chart's own (only it takes `subscribe`), out of the shared core ── */
/** Live readings: called once, push one reading a series as it arrives, with its word on the x axis; return a stop.
    Keep it stable (module scope or useCallback): a new function subscribes again. */
export type Subscribe = (push: (reading: (number | null)[], category?: string) => void) => () => void;
const KEEP = 1000; // pushed readings held at most
type Pushed = { r: (number | null)[]; c: string }[];
const NONE: Pushed = [];

/** the live window: the given readings and the pushed ones after them, the last `span` (as many as were given, when
    left out, or every push up to 1,000 when none were; the given ones are cut to it too). New readings or
    words given (a new range) start the window again for good, so no push is drawn after the wrong readings. `quiet`
    counts the pushes: a change that comes with a new count is a push, which lands as it is (useTravel, useFlip and the
    axes take it), so nothing moves at rest; any other change (a series switched, a new range) travels. Name the series
    even before any reading arrives (`values: []`): a push fills them */
function useLive(categories: string[], series: LineSeries[], subscribe?: Subscribe, span?: number) {
  // the given readings' signature, read only where readings arrive live
  const sig = subscribe ? JSON.stringify([categories, series]) : "";
  const given = useLatest(sig);
  const [more, setMore] = useState<{ from?: Subscribe; of?: string; list: Pushed; count: number }>({
    list: NONE,
    count: 0,
  });
  useEffect(
    () =>
      subscribe?.((r, c = "") =>
        setMore((m) => {
          const of = given.current;
          const kept = m.from === subscribe && m.of === of ? m.list : NONE;
          return { from: subscribe, of, list: [...kept, { r, c }].slice(-KEEP), count: m.count + 1 };
        }),
      ),
    [subscribe, given],
  );
  const mine = more.from === subscribe && more.of === sig;
  // another range's: let go, so the way back to that range doesn't bring them back
  if (more.list.length && !mine) setMore((m) => ({ ...m, list: NONE }));
  const pushed = subscribe && mine ? more.list : NONE;
  const out = useMemo(() => {
    const n = Math.max(0, ...series.map((s) => s.values.length));
    const from = Math.max(0, n + pushed.length - (span ?? (n || KEEP)));
    if (!pushed.length && !from) return { categories, series };
    const words = [...Array.from({ length: n }, (_, i) => categories[i] ?? ""), ...pushed.map((m) => m.c)];
    return {
      categories: words.slice(from),
      series: series.map((s, j) => ({
        ...s,
        values: [
          ...Array.from({ length: n }, (_, i) => s.values[i] ?? null),
          ...pushed.map((m) => m.r[j] ?? null),
        ].slice(from),
      })),
    };
  }, [categories, series, pushed, span]);
  return { ...out, quiet: more.count };
}

export function MuLineChart({
  title,
  categories: given = [],
  series: readings = [],
  kpis = [],
  curve = "smooth",
  band,
  expected,
  change,
  marks: named = [],
  bare,
  every,
  answer,
  deltaGood,
  meta,
  ranges,
  rangeName,
  range,
  defaultRange,
  onRangeChange,
  active,
  defaultActive = null,
  onActiveChange,
  hidden,
  defaultHidden = [],
  onHiddenChange,
  live,
  subscribe,
  span,
  format,
  axis,
  height: H = PLOT,
  labels,
  className,
  ref,
  ...rest
}: MuLineChartProps) {
  const own = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => own.current as HTMLElement, []);
  const W = useWords("mu-line-chart", MU_LINE_CHART_LABELS, labels);
  // the readings given, and any that arrive live after them (the last span)
  const { categories, series, quiet } = useLive(given, readings, subscribe, span);
  const uid = useId().replace(/[^\w-]/g, "");
  const [rangeV, setRange] = useTrio(range, defaultRange ?? ranges?.[0] ?? "", onRangeChange);
  const [act, setAct] = useTrio<number | null>(active, defaultActive, onActiveChange);
  const [off, toggle] = useHidden(hidden, defaultHidden, onHiddenChange);
  const plot = useRef<HTMLDivElement>(null);
  const w = useWidth(plot);
  const n = Math.max(0, ...series.map((s) => s.values.length));
  const loc = useLocale();
  const fmt = useMemo(() => formatter(format, loc), [format, loc]);
  const shown = series.map((_, j) => !off.includes(j));
  const sc = useMemo(() => {
    const vals = series.flatMap((s, j) => (off.includes(j) ? [] : s.values)).filter((v): v is number => v != null);
    // what is likely is weighed against what came in, by eye: it stands on 0
    return scale(band ? [...vals, band.from, band.to] : vals, expected != null);
  }, [series, off, band, expected]);
  const pw = Math.max(0, w - (bare ? BARE : YW + AIRX));
  const x = (i: number) => (n > 1 ? (pw * i) / (n - 1) : pw / 2);
  const down = (v: number) => PAD + (H - 2 * PAD) * (1 - (v - sc.lo) / (sc.hi - sc.lo || 1)); // under the plot's top
  // a named day's word stands after its upright; before it where there is no room for it, or the line would run through it
  const crossed = (from: number, to: number) =>
    from < 0 ||
    to > pw ||
    series.some(
      ({ values }, j) =>
        shown[j] && values.some((v, i) => v != null && x(i) > from - 4 && x(i) < to + 4 && down(v) < WORD),
    );
  let taken = 0; // where the day before it ends
  let crowded = false; // one would be cut, or stand on another
  const spots = [...named]
    .sort((a, b) => a.at - b.at)
    .map((day) => {
      const at = x(day.at);
      const wide = [...day.what].reduce((px, c) => px + (c > "\u2e7f" ? 12 : 6.8), 7);
      const flips = at - wide >= taken && crossed(at, at + wide) && !crossed(at - wide, at);
      const from = flips ? at - wide : at;
      if (pw > 0 && (from < taken || from + wide > pw)) crowded = true;
      taken = from + wide;
      return { day, wide, flips, from };
    });
  // then they have a row of their own over the plot, each as near its upright as the next one lets it
  if (crowded)
    spots.reduceRight((end, spot) => {
      spot.from = Math.max(0, Math.min(x(spot.day.at), end - spot.wide));
      return spot.from;
    }, pw);
  const top = change?.what || crowded ? WHAT : 0;
  const y = (v: number) => top + down(v);
  const empty = !n || !series.length;
  // the band's edges, then each line's heights (a gap where a reading is missing): they travel on a data change. The
  // band's row comes first, so a series that arrives (the first data, or a third beside a band) has no past and lands;
  // an empty plot has no rows, so its first data lands too
  const drawn = useTravel(
    empty
      ? []
      : [
          band ? [y(Math.max(band.from, band.to)), y(Math.min(band.from, band.to))] : [],
          ...series.map((s) =>
            Array.from({ length: n }, (_, i) => (s.values[i] == null ? Number.NaN : y(s.values[i] ?? 0))),
          ),
        ],
    plot,
    quiet,
  );
  // where what came in ends: the newest real reading's place, when some are still to come
  const until = expected !== undefined && expected > 0 && expected < n ? expected - 1 : null;
  // the change is on a reading with one after it; it turns a lone line red
  const turn = change && change.at >= 0 && change.at < n - 1 ? change.at : null;
  const worse = turn !== null && change?.worse && series.length === 1 && (until === null || turn < until) ? turn : null;
  const lines = series.map((_, j) => runs(drawn[j + 1] ?? [], x));
  // the line through a run; a change is a corner: the curve comes to it on one side and leaves it anew on the other
  const path = (p: [number, number][]) => {
    const at = turn === null ? 0 : p.findIndex(([px]) => px === x(turn));
    if (at < 1) return linePath(p, curve);
    return linePath(p.slice(0, at + 1), curve) + linePath(p.slice(at), curve).replace(/^M[^A-Z]*/, "");
  };
  const liveJ = live === undefined ? series.findLastIndex((s) => !s.before) : live;
  const reading = act != null && act >= 0 && act < n ? act : null;
  const read = useReading(n, nearX(n, x), reading, setAct);
  // the reading's anchor: its category's x, at the highest mark shown there
  const marks =
    reading == null
      ? []
      : series.flatMap((s, j) => (shown[j] && s.values[reading] != null ? [y(s.values[reading] ?? 0)] : []));
  const [said, words] =
    reading == null
      ? [null, ""]
      : readWords(
          [
            categories[reading] ?? "",
            ...(reading === turn && change?.what ? [change.what] : []),
            ...named.flatMap((m) => (m.at === reading ? [m.what] : [])),
          ].join(", "),
          series.flatMap((s, j) => {
            const v = s.values[reading];
            const name = until !== null && reading > until ? W.expected : s.name;
            return shown[j] ? [[name, v == null ? null : fmt(v)] as [string, string | null]] : [];
          }),
          W.value,
          W.missing,
        );
  // the x words, each under its own reading: four steps at most, every one as long, counted back from the last so the
  // newest has its word
  const step = Math.max(1, Math.ceil((n - 1) / 4));
  // (with a change: the first, its own, and the newest)
  const xw = Array.from({ length: n }, (_, i) => i).filter((i) =>
    every
      ? i === n - 1 || (i % every === 0 && n - 1 - i > every / 2)
      : turn === null
        ? (n - 1 - i) % step === 0
        : !i || i === turn || i === n - 1,
  );
  // the legend, when the figures don't name every series (each line is named and can be switched)
  const legend = unnamed(kpis, series.length);
  // the line's stretches: what came in, in its colour, what came after a change for the worse, in red, and what is still
  // to come, in grey, each clipped to its side
  const turns: [number, string][] = [
    ...(worse === null ? [] : [[worse, "var(--mu-cherry)"] as [number, string]]),
    ...(until === null ? [] : [[until, "var(--mu-line-chart-next)"] as [number, string]]),
  ];
  const parts = [undefined, ...turns].map((t, i) => ({
    id: turns.length ? "abc".charAt(i) : "",
    ink: t?.[1],
    from: t ? x(t[0]) : -PAD,
    to: turns[i] ? x(turns[i][0]) : pw + PAD,
  }));
  const inkOf = (s: LineSeries, j: number, ink?: string) =>
    ({ "--mu-c": s.before ? "var(--mu-plot-was)" : (ink ?? toneOf(s, j)) }) as CSSProperties;
  /** a reading's colour: its stretch's */
  const inkAt = (i: number) => turns.findLast(([from]) => i > from)?.[1];
  // the one light stands where the line falls, until the change is taken back
  const [fallA, fallB] = worse === null ? [] : [drawn[1]?.[worse], drawn[1]?.[worse + 1]];
  const falls = worse !== null && !answer?.act?.done && Number.isFinite(fallA) && Number.isFinite(fallB);
  const [bandTop = 0, bandFoot = 0] = drawn[0] ?? [];

  const picture = (
    <>
      <div className="mu-chart-plot" ref={plot}>
        {empty ? (
          <div className="mu-chart-empty mu-line-chart-empty">{W.empty}</div>
        ) : (
          <>
            <svg width="100%" height={top + H} aria-hidden="true">
              <defs>
                {/* the light's blur, a fifth of its width (1.8 at calm), so it grows with the light */}
                <filter
                  id={`${uid}l`}
                  x="-200%"
                  y="-200%"
                  width="500%"
                  height="500%"
                  primitiveUnits="objectBoundingBox"
                >
                  <feGaussianBlur stdDeviation="0.2" />
                </filter>
                {parts.map(
                  ({ id, from, to }) =>
                    id && (
                      <clipPath key={id} id={`${uid}c${id}`}>
                        <rect x={from} y={0} width={Math.max(0, to - from)} height={top + H} />
                      </clipPath>
                    ),
                )}
                {falls && (
                  <radialGradient id={`${uid}f`}>
                    <stop offset="0" className="mu-line-chart-fall" data-at="0" />
                    <stop offset="0.55" className="mu-line-chart-fall" data-at="1" />
                    <stop offset="1" className="mu-line-chart-fall" />
                  </radialGradient>
                )}
              </defs>
              {/* nothing is drawn until the plot has room: readings on one spot give a path no numbers */}
              {pw > 0 && (
                <>
                  <AxisY ticks={sc.ticks} y={y} width={w} plot={pw} word={axisUnit(axis, loc)} quiet={quiet} />
                  {band && (
                    <rect
                      className="mu-line-chart-band"
                      x={0}
                      width={pw}
                      y={bandTop}
                      height={Math.max(0, bandFoot - bandTop)}
                    />
                  )}
                  {falls && (
                    <circle
                      r={FALL}
                      fill={`url(#${uid}f)`}
                      cx={x((worse ?? 0) + 0.5)}
                      cy={((fallA ?? 0) + (fallB ?? 0)) / 2}
                    />
                  )}
                  {turn !== null && (
                    <line className="mu-line-chart-turn" x1={x(turn)} x2={x(turn)} y1={top} y2={top + H - PAD} />
                  )}
                  {named.map((m) => (
                    <line
                      key={m.at}
                      className="mu-line-chart-mark"
                      x1={x(m.at)}
                      x2={x(m.at)}
                      y1={top + PAD}
                      y2={top + H - PAD}
                    />
                  ))}
                  {parts.map(({ id, ink }) => (
                    <g key={id} clipPath={id ? `url(#${uid}c${id})` : undefined}>
                      {series.map((s, j) =>
                        shown[j] && !s.before ? (
                          <g key={s.name} style={inkOf(s, j, ink)}>
                            <linearGradient id={`${uid}w${j}${id}`} x1="0" y1="0" x2="0" y2="1">
                              <stop offset="0" className="mu-chart-wash-top" />
                              <stop offset="1" className="mu-chart-wash-end" />
                            </linearGradient>
                            {lines[j]?.map((p) =>
                              p.length > 1 ? (
                                <path
                                  key={p[0]?.[0]}
                                  className="mu-chart-wash"
                                  fill={`url(#${uid}w${j}${id})`}
                                  d={`${path(p)}L${p[p.length - 1]?.[0] ?? 0} ${top + H - PAD}L${p[0]?.[0] ?? 0} ${top + H - PAD}Z`}
                                />
                              ) : null,
                            )}
                          </g>
                        ) : null,
                      )}
                      {series.map((s, j) =>
                        shown[j]
                          ? lines[j]?.map((p) =>
                              p.length > 1 ? (
                                <path
                                  key={`${s.name}@${p[0]?.[0]}`}
                                  className="mu-chart-line"
                                  data-before={s.before || undefined}
                                  data-mark=""
                                  style={inkOf(s, j, ink)}
                                  d={path(p)}
                                />
                              ) : (
                                // a run of one reading (a gap on both sides) draws its dot, so sparse readings show
                                <circle
                                  key={`${s.name}@${p[0]?.[0]}`}
                                  className="mu-chart-dot"
                                  data-mark=""
                                  style={inkOf(s, j, ink)}
                                  cx={p[0]?.[0] ?? 0}
                                  cy={p[0]?.[1] ?? 0}
                                />
                              ),
                            )
                          : null,
                      )}
                    </g>
                  ))}
                  {series.map((s, j) => {
                    const rs = lines[j] ?? [];
                    const end = rs[rs.length - 1]?.at(-1);
                    // the live mark is the newest real reading's: what is expected ends in a quiet dot of its own
                    const now = until === null ? undefined : drawn[j + 1]?.[until];
                    const last = until !== null && now !== undefined && Number.isFinite(now) ? [x(until), now] : end;
                    // what it is held against ends with its line: a head only where it is read
                    if (!shown[j] || !last || !end || (s.before && reading == null)) return null;
                    // the head: the newest reading's, or the read one's where it has a reading (every curve
                    // passes through its readings, so the dot sits on the line at the reading's own height)
                    const at = reading != null && s.values[reading] != null ? reading : null;
                    const hy = at == null ? undefined : drawn[j + 1]?.[at];
                    const [cx = 0, cy = 0] = at != null && hy != null && Number.isFinite(hy) ? [x(at), hy] : last;
                    const lit = j === liveJ && at == null && worse === null;
                    return (
                      <g key={s.name} style={inkOf(s, j, inkAt(at ?? until ?? n - 1))}>
                        {until !== null && at === null && last !== end && (
                          <circle
                            className="mu-chart-dot"
                            style={inkOf(s, j, "var(--mu-line-chart-next)")}
                            cx={end[0] ?? 0}
                            cy={end[1] ?? 0}
                          />
                        )}
                        {lit && <circle className="mu-chart-live" filter={`url(#${uid}l)`} cx={cx} cy={cy} />}
                        <circle className="mu-chart-dot" data-mark="" cx={cx} cy={cy} />
                      </g>
                    );
                  })}
                </>
              )}
            </svg>
            {turn !== null && change?.what && w > 0 && (
              <span
                className="mu-line-chart-what"
                data-mu-word=""
                aria-hidden="true"
                style={{ "--mu-line-chart-at": `${x(turn)}px`, "--mu-line-chart-plot": `${pw}px` } as CSSProperties}
              >
                {change.what}
              </span>
            )}
            {pw > 0 &&
              spots.map(({ day, flips, from }) => (
                <span
                  key={day.at}
                  className="mu-line-chart-name"
                  data-side={crowded ? "over" : flips ? "before" : undefined}
                  data-mu-word=""
                  aria-hidden="true"
                  style={
                    {
                      "--mu-line-chart-at": `${crowded ? from : x(day.at)}px`,
                      "--mu-line-chart-plot": `${pw}px`,
                    } as CSSProperties
                  }
                >
                  {day.what}
                </span>
              ))}
            <AxisX
              words={xw.map((i) => [categories[i] ?? "", n > 1 ? i / (n - 1) : 0.5] as [string, number])}
              width={pw}
              ends
              quiet={quiet}
            />
            <div
              className="mu-chart-hit"
              role="slider"
              tabIndex={0}
              aria-valuenow={reading ?? 0}
              aria-label={title}
              aria-valuetext={words || title}
              {...read}
            />
            <Reading anchor={reading == null || !w || !marks.length ? null : [x(reading), Math.min(...marks)]} rule>
              {said}
            </Reading>
          </>
        )}
      </div>
      <Stats kpis={kpis} series={series} shown={shown} toggle={toggle} good={deltaGood} quiet={quiet} />
      {until !== null && series.length === 1 ? (
        <Legend
          keys={[
            { tone: toneOf(series[0] ?? {}, 0), words: W.actual },
            { tone: "var(--mu-line-chart-next)", words: W.expected },
          ]}
        />
      ) : (
        legend && !bare && <Legend series={series} shown={shown} toggle={toggle} />
      )}
    </>
  );
  return (
    <figure
      data-slot="mu-line-chart"
      {...rest}
      ref={own}
      data-mu-system
      data-range={rangeV || undefined}
      data-active={reading ?? undefined}
      data-hidden={off.length ? off.join(" ") : undefined}
      data-state={empty ? "empty" : "ready"}
      data-answer={answer ? "" : undefined}
      data-bare={bare || undefined}
      className={cn("mu-chart mu-line-chart", className)}
    >
      {answer ? (
        <Answered
          title={meta ? `${title} · ${meta}` : title}
          answer={answer}
          undo={W.undo}
          refused={W.refused}
          root={own}
        >
          {picture}
        </Answered>
      ) : bare ? (
        picture
      ) : (
        <Card>
          <ChartHead
            title={title}
            meta={meta}
            ranges={ranges}
            range={rangeV}
            onRange={setRange}
            label={W.ranges}
            name={rangeName}
          />
          {picture}
        </Card>
      )}
    </figure>
  );
}
