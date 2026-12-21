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

   Not here yet: mirror, a table under the plot and the tile size. */

import "../core/tokens.css";
import "./mu-line-chart.css";
import { type ComponentProps, type CSSProperties, useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Card } from "../core/card/Card";
import {
  AxisX,
  AxisY,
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
import { useLocale } from "../core/locale";
import { useLatest } from "../core/motion";

export type { ChartTone, Curve, Direction, Format, Kpi, Series } from "../core/chart";
/** A limit band across the plot, from one value to another. */
export type Band = { from: number; to: number };
export type MuLineChartLabels = {
  /** The range control's name. */
  ranges: string;
  /** A plot with no readings. */
  empty: string;
  /** A missing reading. */
  missing: string;
  /** One series in a reading: {name} and its figure, {v}. */
  value: string;
};
export const MU_LINE_CHART_LABELS: MuLineChartLabels = {
  ranges: "Range",
  empty: "No data yet",
  missing: "No reading",
  value: "{name} {v}",
};

export type MuLineChartProps = Omit<ComponentProps<"figure">, "children" | "title"> & {
  title: string;
  /** One word under each reading, along the x axis. */
  categories?: string[];
  series?: Series[];
  /** The figures under the plot; one that names a series (`series`) carries its key and hides or shows it. */
  kpis?: Kpi[];
  curve?: Curve;
  band?: Band;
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
  labels?: Partial<MuLineChartLabels>;
};

const H = 168; // the plot's height
const YW = 40; // the axis words' column at the plot's end
const AIRX = 8; // between the plot and its axis words
const PAD = 8; // above the top and under the floor, so the head's ring stays inside

/* ── live readings: the line chart's own (only it takes `subscribe`), out of the shared core ── */
/** Live readings: called once, push one reading a series as it arrives, with its word on the x axis; return a stop.
    Keep it stable (module scope or useCallback): a new function subscribes again. */
export type Subscribe = (push: (reading: (number | null)[], category?: string) => void) => () => void;
const KEEP = 1000; // pushed readings held at most
type Pushed = { r: (number | null)[]; c: string }[];
const NONE: Pushed = [];

/** the live window: the given readings and the pushed ones after them, the last `span` (as many as were given, when
    left out, or every push up to 1,000 when none were; the given ones are cut to it too). New readings given (a new
    range) start the window again, so no push is drawn after the wrong readings. `quiet` counts the pushes: a change
    that comes with a new count is a push, which lands as it is (useTravel, useFlip and the axes take it), so nothing
    moves at rest; any other change (a series switched, a new range) travels. Name the series even before any reading
    arrives (`values: []`): a push fills them */
function useLive(categories: string[], series: Series[], subscribe?: Subscribe, span?: number) {
  // the given readings' signature, read only where readings arrive live
  const sig = subscribe ? JSON.stringify(series) : "";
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
  const pushed = subscribe && more.from === subscribe && more.of === sig ? more.list : NONE;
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
  labels,
  className,
  ref,
  ...rest
}: MuLineChartProps) {
  const W = { ...MU_LINE_CHART_LABELS, ...labels };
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
    return scale(band ? [...vals, band.from, band.to] : vals);
  }, [series, off, band]);
  const pw = Math.max(0, w - YW - AIRX);
  const x = (i: number) => (n > 1 ? (pw * i) / (n - 1) : pw / 2);
  const y = (v: number) => PAD + (H - 2 * PAD) * (1 - (v - sc.lo) / (sc.hi - sc.lo || 1));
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
  const lines = series.map((_, j) => runs(drawn[j + 1] ?? [], x));
  const liveJ = live === undefined ? series.length - 1 : live;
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
          categories[reading] ?? "",
          series.flatMap((s, j) => {
            const v = s.values[reading];
            return shown[j] ? [[s.name, v == null ? null : fmt(v)] as [string, string | null]] : [];
          }),
          W.value,
          W.missing,
        );
  // the x words: five, evenly picked, the first and the last among them, each under its own reading
  const xw = n > 1 ? [...new Set([0, 1, 2, 3, 4].map((k) => Math.floor(((n - 1) * k) / 4)))] : [0];
  // the legend, when the figures don't name every series (each line is named and can be switched)
  const legend = unnamed(kpis, series.length);
  const [bandTop = 0, bandFoot = 0] = drawn[0] ?? [];

  return (
    <figure
      data-slot="mu-line-chart"
      {...rest}
      ref={ref}
      data-mu-system
      data-range={rangeV || undefined}
      data-active={reading ?? undefined}
      data-hidden={off.length ? off.join(" ") : undefined}
      data-state={empty ? "empty" : "ready"}
      className={cn("mu-chart mu-line-chart", className)}
    >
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
        <div className="mu-chart-plot" ref={plot}>
          {empty ? (
            <div className="mu-chart-empty mu-line-chart-empty">{W.empty}</div>
          ) : (
            <>
              <svg width="100%" height={H} aria-hidden="true">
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
                </defs>
                {w > 0 && (
                  <>
                    <AxisY ticks={sc.ticks} y={y} width={w} plot={pw} quiet={quiet} />
                    {band && (
                      <rect
                        className="mu-line-chart-band"
                        x={0}
                        width={pw}
                        y={bandTop}
                        height={Math.max(0, bandFoot - bandTop)}
                      />
                    )}
                    {series.map((s, j) =>
                      shown[j] ? (
                        <g key={s.name} style={{ "--mu-c": toneOf(s, j) } as CSSProperties}>
                          <linearGradient id={`${uid}w${j}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0" className="mu-chart-wash-top" />
                            <stop offset="1" className="mu-chart-wash-end" />
                          </linearGradient>
                          {lines[j]?.map((p) =>
                            p.length > 1 ? (
                              <path
                                key={p[0]?.[0]}
                                className="mu-chart-wash"
                                fill={`url(#${uid}w${j})`}
                                d={`${linePath(p, curve)}L${p[p.length - 1]?.[0] ?? 0} ${H - PAD}L${p[0]?.[0] ?? 0} ${H - PAD}Z`}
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
                                data-mark=""
                                style={{ "--mu-c": toneOf(s, j) } as CSSProperties}
                                d={linePath(p, curve)}
                              />
                            ) : (
                              // a run of one reading (a gap on both sides) draws its dot, so sparse readings show
                              <circle
                                key={`${s.name}@${p[0]?.[0]}`}
                                className="mu-chart-dot"
                                data-mark=""
                                style={{ "--mu-c": toneOf(s, j) } as CSSProperties}
                                cx={p[0]?.[0] ?? 0}
                                cy={p[0]?.[1] ?? 0}
                              />
                            ),
                          )
                        : null,
                    )}
                    {series.map((s, j) => {
                      const rs = lines[j] ?? [];
                      const last = rs[rs.length - 1]?.at(-1);
                      if (!shown[j] || !last) return null;
                      // the head: the newest reading's, or the read one's where it has a reading (every curve
                      // passes through its readings, so the dot sits on the line at the reading's own height)
                      const at = reading != null && s.values[reading] != null ? reading : null;
                      const hy = at == null ? undefined : drawn[j + 1]?.[at];
                      const [cx, cy] = at != null && hy != null && Number.isFinite(hy) ? [x(at), hy] : last;
                      const lit = j === liveJ && at == null;
                      return (
                        <g key={s.name} style={{ "--mu-c": toneOf(s, j) } as CSSProperties}>
                          {lit && <circle className="mu-chart-live" filter={`url(#${uid}l)`} cx={cx} cy={cy} />}
                          <circle className="mu-chart-dot" data-mark="" cx={cx} cy={cy} />
                        </g>
                      );
                    })}
                  </>
                )}
              </svg>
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
        {legend && <Legend series={series} shown={shown} toggle={toggle} />}
      </Card>
    </figure>
  );
}
