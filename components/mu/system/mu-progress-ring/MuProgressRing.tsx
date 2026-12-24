"use client";
// @mu-release 1.0.0

/* ══ Progress ring ══════════════════════════════════════════
   How much of a limit is used: one arc round a quiet track, the share in its middle and the figures in rows under it.

   One look in every light (owner, 7 Dec): the core card, a 168 ring with an 8 stroke (--mu-space-2) on a track at
   --mu-chip, the share 16/22 semibold over its word, and rows 32 tall (--mu-row-sm) on a hairline. The arc is one
   colour for where it stands (the calm board, charts.js ring, which keeps the neon arc's warming as a meaning): under
   50% --mu-chart-1, under 75% -2, under 90% -4, and past 90% the needs-you mark, --mu-ask-mark (a mark held to 3:1;
   --mu-amber is for words). Past 100% the arc is full and the words say the real share (130%). Along its length the arc
   runs from its colour mixed --mu-chart-arc-ink (28%) toward the ink at its start to full at its head, every stop 3:1
   on the card. No plate, no glow, no coloured words.

   Numbers. The ring is 168 square and its radius 78 (half of 168, less half the stroke and 2 of air for the round
   caps): layout numbers. The gradient is drawn as SEGMENTS short arcs, each overlapping the next by OVERLAP degrees so
   no seam shows (each is opaque, its colour mixed over the card).

   Built on the core: Card and the chart core (core/chart: the trios, the head with its range, and the motion on a data
   change: the arc travels to its new share on --mu-grow, the share and the rows swap). Style a part only through its
   root class, its data-slot and the --mu-* tokens. */

import "../core/tokens.css";
import "./mu-progress-ring.css";
import { type ComponentProps, type CSSProperties, useRef } from "react";
import { cn } from "@/lib/utils";
import { Card } from "../core/card/Card";
import { ChartHead, keysOf, Rows, Swap, useTravel, useTrio } from "../core/chart";
import { formatPercent } from "../core/format";
import { useWords } from "../core/language";
import { useLocale } from "../core/locale";

/** A row under the ring: its name, and its value as it reads. */
export type RingRow = { name: string; value: string };
export type MuProgressRingLabels = {
  /** The range control's name. */
  ranges: string;
  /** The word under the share. */
  used: string;
};
export const MU_PROGRESS_RING_LABELS: MuProgressRingLabels = {
  ranges: "Range",
  used: "used",
};

export type MuProgressRingProps = Omit<ComponentProps<"figure">, "children" | "title"> & {
  title: string;
  /** How much is used. */
  value: number;
  /** The limit; the share is value / max (the arc held to a full turn; the words say the real share, 130%). */
  max?: number;
  /** The words in the ring's middle; left out, the share as a percent. */
  centre?: string;
  /** The figures under the ring, one row each. */
  rows?: RingRow[];
  /** The span on a screen, whose page holds the one range ("14 days"); shown when there is no range control. */
  meta?: string;
  ranges?: string[];
  /** The range control's form name. */
  rangeName?: string;
  range?: string;
  defaultRange?: string;
  onRangeChange?: (range: string) => void;
  labels?: Partial<MuProgressRingLabels>;
};

const S = 168; // the ring's square
const R = 78; // its radius: S / 2 − half the 8 stroke − 2 of air
const SEGMENTS = 48; // short arcs that carry the gradient along the arc
const OVERLAP = 0.6; // degrees each segment runs into the next, so no seam shows

/** the arc's colour for where it stands */
export function ringTone(p: number): string {
  if (p >= 0.9) return "var(--mu-ask-mark)";
  if (p >= 0.75) return "var(--mu-plot-4)";
  if (p >= 0.5) return "var(--mu-plot-2)";
  return "var(--mu-plot-1)";
}

const f2 = (n: number) => Math.round(n * 100) / 100;
/** a point on the ring at an angle from 12 o'clock, clockwise */
const at = (deg: number) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return `${f2(S / 2 + R * Math.cos(a))} ${f2(S / 2 + R * Math.sin(a))}`;
};

export function MuProgressRing({
  title,
  value,
  max = 100,
  centre,
  rows = [],
  meta,
  ranges,
  rangeName,
  range,
  defaultRange,
  onRangeChange,
  labels,
  className,
  ref,
  ...rest
}: MuProgressRingProps) {
  const W = useWords("mu-progress-ring", MU_PROGRESS_RING_LABELS, labels);
  // React keys from the rows' names: two rows of one name are counted, never shared
  const rk = keysOf(rows.map((r) => r.name));
  const [rangeV, setRange] = useTrio(range, defaultRange ?? ranges?.[0] ?? "", onRangeChange);
  // the real share (130% past the limit) in the words; the arc held to one turn
  const share = Math.max(0, max > 0 && Number.isFinite(value) ? value / max : 0);
  const p = Math.min(1, share);
  const tone = ringTone(share);
  const loc = useLocale();
  const words = centre ?? formatPercent(share, loc);
  // the arc travels to a new share on a data change (core/chart)
  const dial = useRef<HTMLDivElement>(null);
  const [drawn = p] = useTravel([[p]], dial)[0] ?? [];
  const sweep = Math.min(1, Math.max(0, drawn)) * 360;
  const n = Math.max(1, Math.ceil((SEGMENTS * sweep) / 360));
  const step = sweep / n;
  const level = share >= 0.9 ? "past" : share >= 0.75 ? "near" : share >= 0.5 ? "over-half" : "under-half";

  return (
    <figure
      data-slot="mu-progress-ring"
      {...rest}
      ref={ref}
      data-mu-system
      data-range={rangeV || undefined}
      data-level={level}
      className={cn("mu-chart mu-ring-chart", className)}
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
        <div className="mu-ring-chart-dial" ref={dial} role="img" aria-label={`${title}: ${words} ${W.used}`}>
          <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} aria-hidden="true">
            <circle className="mu-ring-chart-track" cx={S / 2} cy={S / 2} r={R} />
            {sweep > 0 && (
              <g style={{ "--mu-c": tone } as CSSProperties}>
                {Array.from({ length: n }, (_, k) => {
                  const a0 = k * step;
                  const a1 = Math.min(sweep, (k + 1) * step + (k < n - 1 ? OVERLAP : 0));
                  const end = k === 0 || k === n - 1;
                  return (
                    <path
                      key={a0}
                      className="mu-ring-chart-arc"
                      data-mark=""
                      data-end={end ? "" : undefined}
                      style={{ "--mu-t": f2((k + 0.5) / n) } as CSSProperties}
                      d={`M${at(a0)}A${R} ${R} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${at(a1)}`}
                    />
                  );
                })}
              </g>
            )}
          </svg>
          <span className="mu-ring-chart-mid" aria-hidden="true">
            <Swap className="mu-chart-n">{words}</Swap>
            <span className="mu-ring-chart-cap">{W.used}</span>
          </span>
        </div>
        <Rows
          className="mu-ring-chart-rows"
          rowClassName="mu-ring-chart-row"
          rows={rows.map((r, i) => ({ id: rk[i] ?? String(i), name: r.name, value: r.value }))}
        />
      </Card>
    </figure>
  );
}
