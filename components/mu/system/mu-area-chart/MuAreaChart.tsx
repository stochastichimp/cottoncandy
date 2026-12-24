"use client";
// @mu-release 1.0.0

/* ══ Area chart ═════════════════════════════════════════════
   How a whole is made over time, one band a series stacked into it: hover or step along it to read a day.

   One look in every light (owner, 7 Dec): the core card, a hairline grid from 0, each band a soft wash of its colour,
   26% under its flat 1.75 line fading to none at the base (--mu-chart-wash-top), the neon hues held to 3:1
   (--mu-chart-*), a dot at each band's newest reading, and the one live mark, the top band's, with its light at
   --mu-bloom (core/chart.css). The figures carry no keys; the legend under them does, and switches a band (the rest
   close up over it).

   Numbers. The plot is 168 tall (a layout number); 40 at its end for the axis words and 8 of air before them (layout
   numbers); 8 above and below so a head never meets the card's edge. The scale starts at 0 (an area's height is its
   size), three to five round steps, the fewest (core/chart scale). A missing reading stacks as 0. The live mark's light
   is as wide as 1.25 --mu-bloom (the head and its ring at calm, 4.5) and blurred by a fifth of its width (1.8 at calm).

   Built on the core: Card, and the chart core (core/chart: the scale, the curves, the numbers, the trios, the head with
   its range, the figures, the legend, the axes, the reading and the motion on a data change: the bands travel on
   --mu-grow, a switched band closing to nothing as the rest close up over it, and the figures and axis words swap).
   Style a part only through its root class, its data-slot and the --mu-* tokens.

   Not here yet: mirror, a table under the plot and the tile size; live readings are left out (the design note). */

import "../core/tokens.css";
import "./mu-area-chart.css";
import { type ComponentProps, type CSSProperties, useId, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";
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
  type Series,
  Stats,
  scale,
  toneOf,
  useHidden,
  useReading,
  useTravel,
  useTrio,
  useWidth,
} from "../core/chart";
import { useWords } from "../core/language";
import { useLocale } from "../core/locale";

export type { ChartTone, Curve, Direction, Format, Kpi, Series } from "../core/chart";
/** A limit band across the plot, from one value to another. */
export type Band = { from: number; to: number };
export type MuAreaChartLabels = {
  /** The range control's name. */
  ranges: string;
  /** A plot with no readings. */
  empty: string;
  /** A missing reading. */
  missing: string;
  /** One series in a reading: {name} and its figure, {v}. */
  value: string;
};
export const MU_AREA_CHART_LABELS: MuAreaChartLabels = {
  ranges: "Range",
  empty: "No data yet",
  missing: "No reading",
  value: "{name} {v}",
};

export type MuAreaChartProps = Omit<ComponentProps<"figure">, "children" | "title"> & {
  title: string;
  /** One word under each reading, along the x axis. */
  categories?: string[];
  series?: Series[];
  /** The figures under the plot (the whole's: now, peak); the legend under them carries the series' keys. */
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
  /** The band whose newest reading is the one live mark (its faint light); null for none. Default: the top one. */
  live?: number | null;
  format?: Format;
  /** The axis' unit, a template round each tick: "£{v}k" for a chart in thousands of pounds. */
  axis?: string;
  /** The plot's height in px, its axis words not counted (`168`): less, for a chart on a page that has to end in a laptop's window. */
  height?: number;
  labels?: Partial<MuAreaChartLabels>;
};

const PLOT = 168; // the plot's height, left out
const YW = 40; // the axis words' column at the plot's end
const AIRX = 8; // between the plot and its axis words
const PAD = 8; // above the top and under the floor, so the head's ring stays inside

export function MuAreaChart({
  title,
  categories = [],
  series = [],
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
  format,
  axis,
  height: H = PLOT,
  labels,
  className,
  ref,
  ...rest
}: MuAreaChartProps) {
  const W = useWords("mu-area-chart", MU_AREA_CHART_LABELS, labels);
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
  // the bands: each series stacked on the ones under it, in order (a missing reading stacks as 0); a switched one
  // keeps its place with no thickness, so it closes to nothing as the rest close up over it
  const stack = useMemo(() => {
    const acc: number[] = Array.from({ length: n }, () => 0);
    return series.map((s, j) => {
      const lo = acc.slice();
      if (!off.includes(j)) for (let i = 0; i < n; i++) acc[i] = (acc[i] ?? 0) + (s.values[i] ?? 0);
      return { lo, hi: acc.slice() };
    });
  }, [series, off, n]);
  const sc = useMemo(() => {
    const tops = stack.flatMap((b) => b.hi);
    return scale([...tops, ...(band ? [band.from, band.to] : [])], true);
  }, [stack, band]);
  const pw = Math.max(0, w - YW - AIRX);
  const x = (i: number) => (n > 1 ? (pw * i) / (n - 1) : pw / 2);
  const y = (v: number) => PAD + (H - 2 * PAD) * (1 - (v - sc.lo) / (sc.hi - sc.lo || 1));
  const empty = !n || !series.length;
  // the limit band's edges, then each band's top and foot: they travel on a data change. The limit band's row comes
  // first, so a series that arrives (the first data, or one more beside a band) has no past and lands; an empty plot
  // has no rows, so its first data lands too
  const drawn = useTravel(
    empty
      ? []
      : [
          band ? [y(Math.max(band.from, band.to)), y(Math.min(band.from, band.to))] : [],
          ...stack.flatMap((b) => [b.hi.map(y), b.lo.map(y)]),
        ],
    plot,
  );
  const pts = series.map((_, j) => (drawn[2 * j + 1] ?? []).map((v, i) => [x(i), v] as [number, number]));
  const floor = series.map((_, j) => (drawn[2 * j + 2] ?? []).map((v, i) => [x(i), v] as [number, number]));
  const [bandTop = 0, bandFoot = 0] = drawn[0] ?? [];
  // a band switched off is drawn until it has closed to nothing (its top on its foot)
  const open = (j: number) =>
    shown[j] || (pts[j] ?? []).some(([, t], i) => Math.abs((floor[j]?.[i]?.[1] ?? t) - t) > 0.5);
  const liveJ = live === undefined ? series.length - 1 : live;
  const reading = act != null && act >= 0 && act < n ? act : null;
  const read = useReading(n, nearX(n, x), reading, setAct);
  // the reading's anchor: its category's x, at the top of the stack there
  const marks = reading == null ? [] : stack.flatMap((b, j) => (shown[j] ? [y(b.hi[reading] ?? 0)] : []));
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
  // the x words, each under its own reading: four steps at most, every one as long, counted back from the last so the
  // newest has its word
  const every = Math.max(1, Math.ceil((n - 1) / 4));
  const xw = Array.from({ length: n }, (_, i) => i).filter((i) => (n - 1 - i) % every === 0);

  return (
    <figure
      data-slot="mu-area-chart"
      {...rest}
      ref={ref}
      data-mu-system
      data-range={rangeV || undefined}
      data-active={reading ?? undefined}
      data-hidden={off.length ? off.join(" ") : undefined}
      data-state={empty ? "empty" : "ready"}
      className={cn("mu-chart mu-area-chart", className)}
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
            <div className="mu-chart-empty mu-area-chart-empty">{W.empty}</div>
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
                    <AxisY ticks={sc.ticks} y={y} width={w} plot={pw} word={axisUnit(axis, loc)} />
                    {band && (
                      <rect
                        className="mu-area-chart-band"
                        x={0}
                        width={pw}
                        y={bandTop}
                        height={Math.max(0, bandFoot - bandTop)}
                      />
                    )}
                    {series.map((s, j) => {
                      const top = pts[j] ?? [];
                      if (!open(j) || top.length < 2) return null;
                      return (
                        <g key={s.name} style={{ "--mu-c": toneOf(s, j) } as CSSProperties}>
                          <linearGradient id={`${uid}w${j}`} x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0" className="mu-chart-wash-top" />
                            <stop offset="1" className="mu-chart-wash-end" />
                          </linearGradient>
                          <path
                            className="mu-chart-wash"
                            fill={`url(#${uid}w${j})`}
                            d={`${linePath(top, curve)}L${linePath(floor[j] ?? [], curve, true).slice(1)}Z`}
                          />
                          <path className="mu-chart-line" data-mark="" d={linePath(top, curve)} />
                        </g>
                      );
                    })}
                    {series.map((s, j) => {
                      const p = pts[j] ?? [];
                      const last = p[p.length - 1];
                      if (!shown[j] || !last) return null;
                      const at = reading != null;
                      const hx = at && reading != null ? x(reading) : last[0];
                      // every curve passes through its readings: the dot sits on the line at the reading's height
                      const hy = reading != null ? (p[reading]?.[1] ?? last[1]) : last[1];
                      const lit = j === liveJ && !at;
                      return (
                        <g key={s.name} style={{ "--mu-c": toneOf(s, j) } as CSSProperties}>
                          {lit && <circle className="mu-chart-live" filter={`url(#${uid}l)`} cx={hx} cy={hy} />}
                          <circle className="mu-chart-dot" data-mark="" cx={hx} cy={hy} />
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
        <Stats kpis={kpis} good={deltaGood} />
        <Legend series={series} shown={shown} toggle={toggle} />
      </Card>
    </figure>
  );
}
