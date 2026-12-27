"use client";
// @mu-release 1.0.0

/* ══ Progress ══════════════════════════════════════════════
   Uploads, imports, syncs, a quota. The bar is 4 tall in a pill: an ink
   9% track and an ink-2 fill, its figures 13/18 tabular above it on the
   right and its words on the left. The ring is 16 (r 7), 20 (r 9) or 34
   (r 16), stroke 2, round caps, an ink 12% track, its arc from 12 o'clock:
   the 16 in a row's lead, the 20 in a card header, the 34 round a mark in
   its middle (a rail's meter, `middle`). `kind="progress"` is work
   (role progressbar); `kind="meter"` an amount, such as a quota (role
   meter); `valueText` says it in words ("4 of 9 files"; the percent
   by default). Figures are written in the page's locale (../format).
   A max of 0 (0 of 0 files) is an empty bar at 0%, never "NaN%".

   A meter warns in words before colour: near its limit (90% by default,
   `nearAt`) it says what is left ("2 left") beside its figure, the fill
   still ink; full, "Full" and an amber fill (a person must act); over,
   "2 over" in the fail ink, the fill stopping 2 short of the limit and
   the excess after it in cherry, measured against the whole amount. A max
   of Infinity is unlimited ("Unlimited": the fill stands at 62% of a
   track that fades out at its end); a max of null is unknown (the figure
   alone over an empty track). Over, unlimited or unknown it is a picture
   named by its words, since a meter can't pass its max.

   States: determinate; indeterminate (`value={null}`: a 32% segment
   travels, a quarter of the ring turns at --mu-turn); queued (0); done
   (100, then the host swaps in the done mark); paused (an ink-3 fill);
   failed or stopped (`state="failed"`: the fill keeps its ink up to the
   break, only its last 2px and one line under it turn cherry, beside the
   host's Retry key).

   The value lands exactly, with no bounce (--mu-morph, ease-out). At calm
   nothing rides the fill. At the expressive level a 2px lilac front with a
   24px lilac tail rides the fill's end (the segment's leading edge, the
   ring's head) only while the value moves; at rest it is gone. Reduced
   motion shows the value, and an indeterminate segment stands still.

   The bar reads the way the page does: right to left it fills from the
   right, its front and its failed end on the left.

   The ring ends where it stands: at its max it closes into a whole ring
   and its tick draws inside it (a ring that mounts done shows the tick at
   once); failed, its arc holds where it broke and a cherry dot sits on
   its head. Either ending waits until the ring has been busy `minBusy`
   (400ms), so a quick job never flashes its turn.

   `shape="square"`, opt-in, is an allowance's meter round a mark: a
   rounded-square track at the tile's radius (6 at 20, 8 at 34), its arc
   what is LEFT, from the top centre clockwise, so it drains as the
   amount is used. It has no done ending; failed (signed out) shows the
   track alone and the cherry dot at the top centre; with nothing left
   the whole track turns cherry (out), where the round ring stays amber
   at its max. Reduced motion shows the level, with no drain. */

import "../tokens.css";
import "./progress.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { formatNumber, formatPercent } from "../format";
import { useWords } from "../language";
import { useLocale } from "../locale";
import type { RunState } from "../marks/Marks";
import { durationOf } from "../motion";

/** Where its work is: running or failed (the run states a bar draws; done is its value at max), or paused, a bar's own. */
export type ProgressState = Extract<RunState, "running" | "failed"> | "paused";
type Shared = {
  /** 0 to max; null is indeterminate. */
  value: number | null;
  /** 100 by default. A meter's Infinity is unlimited and its null unknown. */
  max?: number | null;
  /** progress (work, role progressbar) or meter (an amount, role meter). */
  kind?: "progress" | "meter";
  /** The value in words, for a screen reader ("4 of 9 files"). */
  valueText?: string;
  state?: ProgressState;
  /** `blue`: our blue (a chart's first colour) while it runs, so the one still moving stands out among the done. */
  tone?: "blue";
};

/** While the value moves (a change lands over --mu-morph), the element carries data-move: the expressive front
    shows only then. Set on the element itself, so a change costs no second render. */
function useMoving(value: number | null, el: RefObject<Element | null>) {
  const was = useRef(value);
  useEffect(() => {
    const node = el.current;
    if (was.current === value || !node) return;
    was.current = value;
    const t = durationOf(node, "--mu-morph");
    if (!t) return;
    node.setAttribute("data-move", "");
    const off = setTimeout(() => node.removeAttribute("data-move"), t);
    return () => clearTimeout(off);
  }, [value, el]);
}

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
/* the share of the track: 0 for nothing to measure against (0 of 0 files), never NaN */
const share = (value: number | null, max: number | null = 100) =>
  max && max > 0 ? Math.min(1, Math.max(0, (value ?? 0) / max)) : 0;
const aria = (
  { value, max = 100, valueText }: Shared & { max: number },
  labelledby?: string,
  describedby?: string,
  loc?: string,
) => ({
  "aria-labelledby": labelledby,
  "aria-describedby": describedby,
  "aria-valuemin": 0,
  "aria-valuemax": max,
  "aria-valuenow": value ?? undefined,
  // in words: the host's ("4 of 9 files"), else the percent in the page's locale
  "aria-valuetext": valueText ?? (value == null ? undefined : formatPercent(share(value, max), loc)),
});

export type ProgressProps = Omit<ComponentPropsWithoutRef<"div">, "children"> &
  Shared & {
    /** The words above the bar, on the left ("Uploading 4 of 9 files"). */
    label?: ReactNode;
    /** The figures above it on the right: the percent by default; false for none. */
    figure?: ReactNode | false;
    /** With state="failed": one line under the bar saying what happened and what to do. */
    error?: ReactNode;
    /** On the error line's end: a real Retry key. */
    action?: ReactNode;
    /** A meter's share of its max from which it says what is left ("2 left"): 0.9 by default. */
    nearAt?: number;
    /** A meter's words: `left` ("{n} left"), `full` ("Full"), `over` ("{n} over"), `unlimited` ("Unlimited"). */
    labels?: { left?: string; full?: string; over?: string; unlimited?: string };
  };

/** Where a meter stands against its max, written as data-meter. */
export type MeterState = "near" | "full" | "over" | "unlimited" | "unknown";
const meterOf = (value: number | null, max: number | null, nearAt: number): MeterState | undefined => {
  if (max == null) return "unknown";
  if (max === Number.POSITIVE_INFINITY) return "unlimited";
  if (value == null || !(max > 0)) return undefined;
  if (value > max) return "over";
  if (value === max) return "full";
  return value / max >= nearAt ? "near" : undefined;
};
/* a meter's amount in its words: whole, or to one place (2.6 left) */
const amount = (n: number, loc?: string) => formatNumber(n, { maximumFractionDigits: 1 }, loc);

/** A meter's words, for a language pack ("core-progress"). */
export const PROGRESS_LABELS = { left: "{n} left", full: "Full", over: "{n} over", unlimited: "Unlimited" };

export const Progress = forwardRef<HTMLDivElement, ProgressProps>(function Progress(
  {
    value,
    max = 100,
    kind,
    valueText,
    state = "running",
    tone,
    label,
    figure,
    error,
    action,
    nearAt = 0.9,
    labels,
    className,
    style,
    ...rest
  },
  ref,
) {
  const id = useId();
  const loc = useLocale();
  const track = useRef<HTMLDivElement>(null);
  useMoving(value, track);
  const meter = kind === "meter" ? meterOf(value, max, nearAt) : undefined;
  const L = useWords("core-progress", PROGRESS_LABELS, labels);
  const v =
    meter === "over"
      ? (max as number) / (value as number)
      : meter === "unlimited"
        ? value
          ? 0.62
          : 0
        : share(value, max);
  // near says what is left, over what is past the max; "unknown" has no words
  const words = (L as Partial<Record<string, string>>)[meter === "near" ? "left" : (meter as string)]?.replace(
    "{n}",
    amount(Math.abs((max ?? 0) - (value ?? 0)), loc),
  );
  const plain = meter === "unlimited" || meter === "unknown";
  const shown = figure ?? (value == null ? null : plain ? amount(value, loc) : formatPercent(share(value, max), loc));
  // a meter can't pass its max, nor have none: over, unlimited or unknown it is a picture named by its words
  const picture = meter === "over" || plain;
  const named = [label != null && `${id}-l`, words && `${id}-w`, shown && `${id}-f`].filter(Boolean).join(" ");
  return (
    <div
      data-slot="progress"
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-state={state}
      data-tone={v < 1 ? tone : undefined}
      data-meter={meter}
      className={cn("mu-progress", className)}
      style={{ "--mu-progress-v": v, ...style } as CSSProperties}
    >
      {(label != null || shown || words) && (
        <div className="mu-progress-head">
          <span id={`${id}-l`}>{label}</span>
          {(shown || words) && (
            <span className="mu-progress-end">
              {words && (
                <span id={`${id}-w`} className="mu-progress-words">
                  {words}
                </span>
              )}
              {shown && (
                <span id={`${id}-f`} className="mu-progress-fig">
                  {shown}
                </span>
              )}
            </span>
          )}
        </div>
      )}
      <div
        {...(picture
          ? {
              role: "img",
              "aria-labelledby": valueText ? undefined : named || undefined,
              "aria-label": valueText,
            }
          : {
              role: kind === "meter" ? "meter" : "progressbar",
              ...aria(
                { value, max: max ?? 100, valueText },
                label != null ? `${id}-l` : undefined,
                state === "failed" && error ? `${id}-e` : words ? `${id}-w` : undefined,
                loc,
              ),
            })}
        ref={track}
        data-slot="track"
        className="mu-progress-track"
        data-indeterminate={value == null || undefined}
        data-moving={(value == null && state === "running") || undefined}
      >
        <i className="mu-progress-fill" data-slot="indicator">
          <i className="mu-progress-front" />
        </i>
        {meter === "over" && <i className="mu-progress-over" />}
      </div>
      {state === "failed" && error && (
        <div className="mu-progress-error">
          <span id={`${id}-e`}>{error}</span>
          {action}
        </div>
      )}
    </div>
  );
});

export type ProgressRingProps = Omit<ComponentPropsWithoutRef<"svg">, "children"> &
  Shared & {
    /** The ring's own size, a glyph's and not a control's height (so not a `Step`): 16 in a row's lead, 20 in a card
     * header, 28 beside a line of bold words, 34 round a mark (`middle`) in a rail. */
    size?: 16 | 20 | 28 | 34;
    /** What stands in the ring's middle, still while the ring turns: a provider's or an agent's 16 or 20 mark (at 34).
     *  Given, the ring and its middle share a box (the ref stays on the ring, the className goes to the box), and done
     *  closes the ring with no tick, so the mark stays. */
    middle?: ReactNode;
    /** Its name, when nothing beside it says what it is. */
    label?: string;
    /** The least time it shows busy before an ending (done or failed) shows, in ms: a quick job never flashes. */
    minBusy?: number;
    /** A meter's warning point (0 to 1), opt-in: at or past it the arc turns amber, and at its max too (a person must
     * act soon), with no words, since a rail's ring has no room for them; say the amount in `valueText`. Left out,
     * the arc keeps its ink. */
    nearAt?: number;
    /** `square`, opt-in: a meter's arc is what is left, round a rounded-square track from the top centre (an
     *  allowance round a provider's mark); with nothing left its whole track turns cherry. Left out, it is round. */
    shape?: "square";
  };

/** An indeterminate ring turns a quarter. */
const QUARTER = 0.25;

/** The ring: its arc from 12 o'clock, 100 units round. */
export const ProgressRing = forwardRef<SVGSVGElement, ProgressRingProps>(function ProgressRing(
  {
    value,
    max = 100,
    kind,
    valueText,
    state = "running",
    tone,
    size = 16,
    label,
    minBusy = 400,
    middle,
    nearAt,
    shape,
    className,
    style,
    ...rest
  },
  ref,
) {
  const own = useRef<SVGSVGElement>(null);
  // a meter near or at its limit (only where nearAt is given): one tone for both, the arc in amber
  const near = kind === "meter" && nearAt != null && value != null && !!max && value / max >= nearAt;
  const loc = useLocale();
  useImperativeHandle(ref, () => own.current as SVGSVGElement);
  useMoving(value, own);
  const c = size / 2;
  const r = c - (size === 28 ? 2 : 1);
  const v = value == null ? QUARTER : share(value, max);
  // its ending: done at its max (while it runs), or failed; neither while it is paused (a square draws no done). An
  // indeterminate ring's v is a quarter, so it never reads as done
  const ending = state === "failed" ? "failed" : state === "running" && v >= 1 ? "done" : undefined;
  // an ending waits until the ring has been busy minBusy; one it mounts with shows at once, and only one that comes
  // later draws in
  const busySince = useRef<number | null>(null);
  const [held, setHeld] = useState(false);
  const [arrived, setArrived] = useState(false);
  useIso(() => {
    if (!ending) {
      busySince.current = performance.now();
      setArrived(false);
      return;
    }
    if (busySince.current == null) return;
    setArrived(true);
    const left = minBusy - (performance.now() - busySince.current);
    if (left <= 0) return;
    setHeld(true);
    const t = setTimeout(() => setHeld(false), left);
    return () => clearTimeout(t);
  }, [ending, minBusy]);
  const shown = held ? undefined : ending;
  // where the arc's head stands (the svg is turned so 0 is 12 o'clock): the failed dot sits on it; the upright square's
  // css puts it at its top centre
  const at = 2 * Math.PI * v;
  // the square is a rect, upright; its css draws it at the tile's radius and starts the arc at the top centre
  const circle = (part: string, slot?: string) =>
    shape ? (
      <rect className={part} data-slot={slot} pathLength={100} />
    ) : (
      <circle className={part} data-slot={slot} cx={c} cy={c} r={r} pathLength={100} />
    );
  const ring = (
    <svg
      data-slot="progress-ring"
      role={kind === "meter" ? "meter" : "progressbar"}
      {...aria({ value, max: max ?? 100, valueText }, undefined, undefined, loc)}
      aria-label={label}
      {...rest}
      ref={own}
      data-mu-system="core"
      data-size={size}
      data-state={shown === "done" ? "done" : state === "failed" && held ? "running" : state}
      data-tone={tone}
      data-arrive={(shown && arrived) || undefined}
      data-meter={near ? "near" : undefined}
      data-indeterminate={value == null || undefined}
      data-moving={(value == null && (state === "running" || held)) || undefined}
      viewBox={`0 0 ${size} ${size}`}
      width={size}
      height={size}
      style={{ "--mu-progress-v": v, ...style } as CSSProperties}
      className={cn("mu-progress-ring", middle == null && className)}
    >
      {circle("mu-progress-ring-track", "track")}
      {circle("mu-progress-ring-arc", "indicator")}
      {circle("mu-progress-ring-front")}
      {shown === "done" && middle == null && (
        // turned back upright inside the turned ring
        <path
          className="mu-progress-ring-tick"
          transform={`rotate(90 ${c} ${c})`}
          d={`M${c - r * 0.42} ${c + r * 0.04}l${r * 0.27} ${r * 0.27} ${r * 0.57} -${r * 0.6}`}
          pathLength={1}
        />
      )}
      {shown === "failed" && (
        <circle
          className="mu-progress-ring-fail"
          cx={c + r * Math.cos(at)}
          cy={c + r * Math.sin(at)}
          r={size === 34 ? 3 : size === 20 ? 2.5 : 2}
        />
      )}
    </svg>
  );
  if (middle == null) return ring;
  // the ring and what stands in its middle share one cell: the ring turns, the middle stays
  return (
    <span data-slot="progress-ring-box" data-mu-system="core" className={cn("mu-progress-ring-box", className)}>
      {ring}
      <span className="mu-progress-ring-mid" aria-hidden="true">
        {middle}
      </span>
    </span>
  );
});
