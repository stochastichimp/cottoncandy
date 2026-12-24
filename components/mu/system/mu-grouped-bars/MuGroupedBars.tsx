"use client";
// @mu-release 1.0.0

/* ══ Grouped bars ═══════════════════════════════════════════
   Series side by side in each period, one bar a series: hover or step along it to read a period.

   One look in every light, the hybrid (owner, 7 Dec, locked): the calm board (charts2.js grouped) plus a soft gradient
   on fills only. The core card, a hairline grid from 0, one bar a series side by side in each period, each in its
   series' colour, the neon hues held to 3:1 (--mu-chart-*), its top corners at --mu-r-mark; each bar's body runs from
   full colour at its top to that colour mixed --mu-chart-bar-ink (28%) toward the ink at its foot, every stop 3:1 on
   the card. No plate, no glow, no live mark (meta.light "none"), no coloured words. A figure that names a series
   carries its key, which switches that series (the board's); with none, the legend under the figures does.

   Numbers. The plot is 168 tall (a layout number); 40 at its end for the axis words and 8 of air before them; 8 above
   and below. A bar is at most 14 wide (the board's), else its share of a group that takes 60% of its slot; 4 between
   two bars of a group (--mu-space-1). The scale starts at 0, three to five round steps, the fewest (core/chart scale).
   A missing or negative reading draws no bar (the reading says it). The top corners come from a clip whose rect reads
   --mu-plot-corner, so the bottom corners stay square on the base line (the stacked bars').

   Built on the core: Card and the chart core (core/chart: the scale, the numbers, the trios, the head with its range,
   the figures, the legend, the axes, the reading and the motion on a data change: the bars travel on --mu-grow, a
   switched series closing to nothing as the rest widen, and the figures and axis words swap). Style a part only
   through its root class, its data-slot and the --mu-* tokens. */

import "../core/tokens.css";
import "./mu-grouped-bars.css";
import { type ComponentProps, type CSSProperties, useId, useMemo, useRef } from "react";
import { cn } from "@/lib/utils";
import { Card } from "../core/card/Card";
import {
  AxisX,
  AxisY,
  axisUnit,
  ChartHead,
  type Direction,
  type Format,
  formatter,
  type Kpi,
  keysOf,
  Legend,
  nearX,
  Reading,
  readWords,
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

export type { ChartTone, Direction, Format, Kpi, Series } from "../core/chart";
export type MuGroupedBarsLabels = {
  /** The range control's name. */
  ranges: string;
  /** A plot with no readings. */
  empty: string;
  /** A missing reading. */
  missing: string;
  /** One series in a reading: {name} and its figure, {v}. */
  value: string;
};
export const MU_GROUPED_BARS_LABELS: MuGroupedBarsLabels = {
  ranges: "Range",
  empty: "No data yet",
  missing: "No reading",
  value: "{name} {v}",
};

export type MuGroupedBarsProps = Omit<ComponentProps<"figure">, "children" | "title"> & {
  title: string;
  /** One word under each group, along the x axis. */
  categories?: string[];
  /** The groups are things side by side (a category, a person), not dates: every one keeps its name, on
      two lines in turn where one has no room; dates name every second or third there. */
  things?: boolean;
  /** One bar a series in every group, side by side in order. */
  series?: Series[];
  /** A colour a group, when the groups are things with colours of their own (a category's): every bar of the group
      wears it, but one whose series is `tone: "was"` stays grey. Left out, each series has its colour. */
  colors?: readonly (string | undefined)[];
  /** The figures under the plot; one that names a series (`series`) carries its key. */
  kpis?: Kpi[];
  /** Which way is good for every figure's change; left out, a change is never coloured. */
  deltaGood?: Direction;
  /** The span on a screen, whose page holds the one range ("30 days"); shown when there is no range control. */
  meta?: string;
  ranges?: string[];
  /** The range control's form name. */
  rangeName?: string;
  range?: string;
  defaultRange?: string;
  onRangeChange?: (range: string) => void;
  /** The reading open: a group's index, or null. */
  active?: number | null;
  defaultActive?: number | null;
  onActiveChange?: (index: number | null) => void;
  /** The series switched off, by index. */
  hidden?: number[];
  defaultHidden?: number[];
  onHiddenChange?: (hidden: number[]) => void;
  format?: Format;
  /** The axis' unit, a template round each tick: "£{v}k" for a chart in thousands of pounds. */
  axis?: string;
  /** The plot's height in px, its axis words not counted (`168`): less, for a chart on a page that has to end in a laptop's window. */
  height?: number;
  labels?: Partial<MuGroupedBarsLabels>;
};

const PLOT = 168; // the plot's height, left out
const YW = 40; // the axis words' column at the plot's end
const AIRX = 8; // between the plot and its axis words
const PAD = 8; // above the top and under the floor
const BW = 14; // a bar's widest (the board's)
const GROUP = 0.6; // a group's share of its slot when the slots are narrow
const GAP = 4; // between two bars of a group (--mu-space-1)
const WORDS = 7; // the most x words shown; past it every k-th (the first among them)
const NO_SERIES: Series[] = []; // the default: one array, so a chart given none renders the same each time
const NO_WORDS: string[] = [];
const NO_KPIS: Kpi[] = [];
const NO_HIDDEN: number[] = [];
const size = (v: number | null | undefined) => (v != null && Number.isFinite(v) ? Math.max(0, v) : 0);

// a bar's body, from its colour to the same taken toward the ink
const Fill = ({ id }: { id: string }) => (
  <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" className="mu-grouped-bars-top" />
    <stop offset="1" className="mu-grouped-bars-base" />
  </linearGradient>
);

export function MuGroupedBars({
  title,
  categories = NO_WORDS,
  things,
  series: given = NO_SERIES,
  colors,
  kpis = NO_KPIS,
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
  defaultHidden = NO_HIDDEN,
  onHiddenChange,
  format,
  axis,
  height: H = PLOT,
  labels,
  className,
  ref,
  ...rest
}: MuGroupedBarsProps) {
  const W = useWords("mu-grouped-bars", MU_GROUPED_BARS_LABELS, labels);
  // a group's own colour is on its bars, so its series' key is plain ink
  const series = useMemo<Series[]>(
    () => (colors ? given.map((s) => (s.tone === "was" ? s : { ...s, tone: "ink" })) : given),
    [given, colors],
  );
  const uid = useId().replace(/[^\w-]/g, "");
  const [rangeV, setRange] = useTrio(range, defaultRange ?? ranges?.[0] ?? "", onRangeChange);
  const [act, setAct] = useTrio<number | null>(active, defaultActive, onActiveChange);
  const [off, toggle] = useHidden(hidden, defaultHidden, onHiddenChange);
  const plot = useRef<HTMLDivElement>(null);
  const w = useWidth(plot);
  const n = Math.max(categories.length, ...series.map((s) => s.values.length));
  // React keys from the words: a repeated word (two weeks of weekdays, two series of one name) is counted, never shared
  const sk = keysOf(series.map((s) => s.name));
  const ck = keysOf(Array.from({ length: n }, (_, i) => categories[i] ?? ""));
  const loc = useLocale();
  const fmt = useMemo(() => formatter(format, loc), [format, loc]);
  const shown = series.map((_, j) => !off.includes(j));
  const k = Math.max(1, shown.filter(Boolean).length);
  const sc = useMemo(
    () =>
      scale(
        series.flatMap((s, j) => (off.includes(j) ? [] : s.values.map(size))),
        true,
      ),
    [series, off],
  );
  const pw = Math.max(0, w - YW - AIRX);
  const slot = n ? pw / n : pw;
  const x = (i: number) => slot * i + slot / 2;
  const y = (v: number) => PAD + (H - 2 * PAD) * (1 - (v - sc.lo) / (sc.hi - sc.lo || 1));
  const y0 = y(0);
  // each bar's place in its group: the shown series in order, centred on the group's x; a switched one keeps its last
  // place and closes to nothing
  const place = series.map((_, j) => shown.slice(0, j).filter(Boolean).length);
  // a bar's width and left from a count of shown series and a place, so both can travel unitless (a new width only
  // redraws them; it never starts a travel)
  const wide = (c: number) => Math.max(1, Math.min(BW, (slot * GROUP - GAP * (c - 1)) / c));
  const left = (i: number, c: number, at: number) => {
    const b = wide(c);
    return x(i) - (c * b + (c - 1) * GAP) / 2 + at * (b + GAP);
  };
  // each bar's top, and each series' place in its group with the count shown: they travel on a data change
  const drawn = useTravel(
    [
      [k],
      ...series.flatMap((s, j) => [
        Array.from({ length: n }, (_, i) => (shown[j] ? y(size(s.values[i])) : y0)),
        [place[j] ?? 0],
      ]),
    ],
    plot,
  );
  const kd = drawn[0]?.[0] ?? k;
  const bd = wide(kd);
  const reading = act != null && act >= 0 && act < n ? act : null;
  const read = useReading(n, nearX(n, x), reading, setAct);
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
  const tallest = (i: number) => Math.min(y0, ...series.flatMap((s, j) => (shown[j] ? [y(size(s.values[i]))] : [])));
  // the x words: at most WORDS (every k-th); the core's axis hides more while two would meet. Things are all named
  const every = things ? 1 : Math.max(1, Math.ceil(n / WORDS));
  const xw = Array.from({ length: n }, (_, i) => i).filter((i) => i % every === 0);
  const empty = !n || !series.length;
  // the legend whenever a series has no figure naming it (the core's rule, the line chart's), so every series drawn
  // has a key with its name and can be switched
  const legend = unnamed(kpis, series.length);

  return (
    <figure
      data-slot="mu-grouped-bars"
      {...rest}
      ref={ref}
      data-mu-system
      data-range={rangeV || undefined}
      data-active={reading ?? undefined}
      data-hidden={off.length ? off.join(" ") : undefined}
      data-state={empty ? "empty" : "ready"}
      className={cn("mu-chart mu-grouped-bars", className)}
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
            <div className="mu-chart-empty mu-grouped-bars-empty">{W.empty}</div>
          ) : (
            <svg width="100%" height={H} aria-hidden="true">
              {w > 0 && (
                <>
                  <AxisY ticks={sc.ticks} y={y} width={w} plot={pw} word={axisUnit(axis, loc)} />
                  {series.map((s, j) => {
                    const tops = drawn[2 * j + 1] ?? [];
                    const at = drawn[2 * j + 2]?.[0] ?? place[j] ?? 0;
                    return (
                      <g
                        key={sk[j]}
                        data-was={s.tone === "was" || undefined}
                        style={{ "--mu-c": toneOf(s, j) } as CSSProperties}
                      >
                        <Fill id={`${uid}g${j}`} />
                        {tops.map((t, i) => {
                          if (y0 - t < 0.5) return null;
                          const bx = left(i, kd, at);
                          const id = `${uid}c${j}x${i}`;
                          const own = s.tone === "was" ? undefined : colors?.[i];
                          return (
                            <g key={ck[i]} style={own ? ({ "--mu-c": own } as CSSProperties) : undefined}>
                              {own && <Fill id={`${uid}g${j}x${i}`} />}
                              <clipPath id={id}>
                                {/* the bar's top corners rounded (rx reads the mark corner); it runs past the base
                                    line so the bottom corners stay square */}
                                <rect className="mu-grouped-bars-cap" x={bx} y={t} width={bd} height={H} />
                              </clipPath>
                              <rect
                                data-mark=""
                                clipPath={`url(#${id})`}
                                fill={`url(#${uid}g${j}${own ? `x${i}` : ""})`}
                                x={bx}
                                y={t}
                                width={bd}
                                height={y0 - t}
                              />
                            </g>
                          );
                        })}
                      </g>
                    );
                  })}
                </>
              )}
            </svg>
          )}
          {!empty && (
            <>
              <AxisX
                steps={things && "all"}
                words={xw.map((i) => [categories[i] ?? "", pw ? x(i) / pw : 0.5] as [string, number])}
                width={pw}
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
              <Reading anchor={reading == null || !w ? null : [x(reading), tallest(reading)]}>{said}</Reading>
            </>
          )}
        </div>
        <Stats kpis={kpis} series={series} shown={shown} toggle={toggle} good={deltaGood} />
        {legend && <Legend series={series} shown={shown} toggle={toggle} />}
      </Card>
    </figure>
  );
}
