"use client";
// @mu-release 1.0.0

/* ══ Tick bar ════════════════════════════════════════════════
   How far an amount has come toward its end, as a row of fine ticks:
   the used and the left read at a glance, and a card or a table row
   stays quiet round it.

   The ticks. Each is 2 wide and 14 tall with round ends. The bar measures
   the room beside its end column, then sets every tick on its own whole
   pixel across it (no tick between device pixels), never closer than a
   --mu-space-1 gap, at most MOST of them. A small whole count (max 10 or
   less, no target, no `ticks`) draws one 6-tall segment per step instead.

   The colours. What is `done` takes the first series colour; the rest of
   the value is grey; an empty tick is the hairline's ink. Leave `done`
   out and the whole value is done. A `target` short of the scale's end
   stands as one taller ink tick. A tick counts as filled once the value
   covers half of it, and the ends stay honest: above zero always fills
   one, short of the end always leaves one.

   The end column always keeps a slot for a mark, so nothing moves when
   one comes: a mint check once a goal is reached; past a `limit`, an
   amber bang instead (a limit reached is no news, only one passed). The
   `figure`, if given, follows in a column of its own. A limit with `warn`
   is a cap's use, not progress: the used ticks rest grey (ink-2) and take
   the asking amber from WARN of the cap on, the figure too once the cap is
   reached (data-band: under, near, at, over).

   The rise. When the value grows, a wave runs left to right (the reading
   direction: right to left on such a page) through the new ticks,
   --mu-stagger apart: each lifts and takes its colour, and the wave runs
   on for RIPPLE empty ticks, smaller each time, before it dies. A goal
   just reached lifts its tick and pops the check in after the wave.
   Reduced motion: no wave, no pop.

   Reading it. The strip is one stop, a meter: hover or focus opens the
   core tooltip ("Seats: 84%"); to a finger a tap writes the reading under
   the bar instead. The percent is always of the end, so past it the bar
   says 130%, and past a limit the reading, the tooltip and the value
   text all say so in words. A goal reached or a limit passed is said
   once, politely, or handed to `onReach`. The run word `done` is on
   data-state once the goal is reached; data-tone="ask" past a limit. */

import "../core/tokens.css";
import {
  type ComponentProps,
  type CSSProperties,
  forwardRef,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import { announce } from "../core/announcer/Announcer";
import { formatPercent } from "../core/format";
import { useWords } from "../core/language";
import { useLocale } from "../core/locale";
import { glyph, Mark } from "../core/marks/Marks";
import { durationOf, useLatest, useStill } from "../core/motion";
import { Tooltip } from "../core/tooltip/Tooltip";
// last, so its rules follow the parts it dresses
import "./tick-bar.css";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/* the most ticks a bar draws; the least gap between two (--mu-space-1); how many empty ticks the wave runs on for */
const MOST = 36;
const GAP_LEAST = 4;
const RIPPLE = 3;
/* a small whole count draws a segment per step up to this many */
const STEPS_MOST = 10;
/* with a limit and warn: the share of the cap from which the used ticks take the asking amber */
const WARN = 0.8;

/* a finger is the main pointer: the reading is written by a tap, never opened as a tooltip over the finger */
const FINGER = "(pointer: coarse)";
const onFinger = (change: () => void) => {
  const q = matchMedia(FINGER);
  q.addEventListener("change", change);
  return () => q.removeEventListener("change", change);
};
const isFinger = () => matchMedia(FINGER).matches;
const noFinger = () => false;

/** Its words, over the English ones: whole sentences with {blanks}. */
export type TickBarLabels = {
  reached: string;
  over: string;
  /** With `warn`: the reading from the warn share on, so the band is said as well as painted. */
  near?: string;
  /** With `warn`: the reading at the cap. */
  full?: string;
};
export const TICK_BAR_LABELS: TickBarLabels = {
  reached: "Goal reached: {readout}",
  over: "Over the limit: {readout}",
  near: "Near the limit: {readout}",
  full: "At the limit: {readout}",
};
/* our bang, on the 14 grid the core marks share: past a limit */
const BANG = glyph(<path d="M7 3.4v4.4M7 10.4v.2" />);

const put = (line: string, readout: string) => line.replace("{readout}", readout);
/* how many of n ticks a value fills on a scale: half a tick counts, and the ends stay honest */
function filledBy(v: number, scale: number, n: number) {
  if (v <= 0 || scale <= 0) return 0;
  if (v >= scale) return n;
  return Math.min(n - 1, Math.max(1, Math.round((v / scale) * n)));
}

export type TickBarProps = Omit<ComponentProps<"span">, "ref" | "children"> & {
  /** The amount, from 0 to max. */
  value: number;
  /** The end of the scale: the target, or past it when the value runs on. */
  max: number;
  /** What it measures, read with the value ("Seats"). */
  label: string;
  /** The part of value that is done, in the series colour; the rest of the value is grey. All of it when left out. */
  done?: number;
  /** Where the goal sits, when the scale runs past it. */
  target?: number;
  /** How the value is read ("18 of 25"); the percent of max when left out. */
  valueText?: string;
  /** The figure, written after the ticks. */
  figure?: ReactNode;
  /** How many ticks (36 by default, fewer when the width can't hold them a gap apart). */
  ticks?: number;
  /** In a table or list row: the filled ticks rest grey and light with the row. */
  row?: boolean;
  /** `max` is a cap, not a goal: reaching it draws no check, and past it the end shows an amber bang. */
  limit?: boolean;
  /** With `limit`: the used ticks rest grey and take the asking amber from this share of the cap on (0.8 when
   *  `true`), and the figure too once the cap is reached; past it the bang as ever. Left out, the series colour. */
  warn?: boolean | number;
  /** The goal was just reached, or a limit just passed: say it yourself (the bar then says nothing). */
  onReach?: () => void;
  /** Its words, over the English ones. */
  labels?: Partial<TickBarLabels>;
};

/* a wave in flight: from the first new tick to the last, whether it ends on news, and which of two runs it is (so a
   wave that follows another restarts its animation) */
type Wave = { from: number; to: number; news: boolean; run: "a" | "b" };
type Seen = { filled: number; count: number; news: boolean; wave: Wave | null };

/** How far toward a target, as a row of ticks. */
export const TickBar = forwardRef<HTMLSpanElement, TickBarProps>(function TickBar(
  {
    value,
    max: end,
    label,
    done,
    target: goalGiven,
    valueText,
    figure,
    ticks: asked,
    row,
    limit,
    warn,
    onReach,
    labels,
    className,
    ...rest
  },
  ref,
) {
  // the scale runs on past its end to the value; the goal then stands where the end was
  const scale = Math.max(end, value);
  const goalAt = goalGiven ?? (value > end ? end : undefined);
  const stepped =
    asked === undefined &&
    goalAt === undefined &&
    scale === end &&
    Number.isInteger(end) &&
    end > 0 &&
    end <= STEPS_MOST;

  // the room the strip has (whole pixels) and a tick's width, read after layout and on every resize
  const strip = useRef<HTMLSpanElement>(null);
  const tail = useRef<HTMLSpanElement>(null);
  const [room, setRoom] = useState<{ w: number; tick: number } | null>(null);
  useIso(() => {
    const el = strip.current;
    const bar = el?.parentElement;
    const after = tail.current;
    if (!el || !bar || !after || typeof ResizeObserver === "undefined") return;
    const measure = () => {
      const gap = Number.parseFloat(getComputedStyle(bar).columnGap) || 0;
      const least = Number.parseFloat(getComputedStyle(el).minWidth) || 0;
      const w = Math.floor(Math.max(least, bar.clientWidth - after.getBoundingClientRect().width - gap));
      const tick = (el.firstElementChild as HTMLElement | null)?.offsetWidth || 2;
      setRoom((was) => (w <= 0 ? null : was && was.w === w && was.tick === tick ? was : { w, tick }));
    };
    const watch = new ResizeObserver(measure);
    watch.observe(bar);
    watch.observe(after);
    return () => watch.disconnect();
  }, []);
  const fits = room ? Math.max(2, Math.floor((room.w + GAP_LEAST) / (room.tick + GAP_LEAST))) : MOST;
  const count = stepped ? end : Math.max(2, Math.min(asked ?? MOST, fits));
  // each tick on its own whole pixel: its start, counted from the strip's start edge
  const startOf = (i: number) => (room && !stepped ? Math.round((i * (room.w - room.tick)) / (count - 1)) : 0);

  const filled = filledBy(value, scale, count);
  const doneTicks = done == null ? filled : Math.min(filled, filledBy(done, scale, count));
  const goal =
    goalAt != null && goalAt < scale && scale > 0
      ? Math.min(count - 1, Math.max(0, Math.round((goalAt / scale) * count) - 1))
      : -1;
  // a goal is news when the value reaches it; a limit only once the value is past it
  const over = !!limit && value > end;
  const reached = !limit && scale > 0 && value >= (goalAt ?? scale);
  const news = reached || over;
  // with a limit and warn, the band the used share is in: grey under warn, amber from it, the figure too at the cap
  const warnAt = warn === true ? WARN : typeof warn === "number" ? warn : undefined;
  const band =
    !limit || warnAt === undefined || end <= 0
      ? undefined
      : over
        ? "over"
        : value >= end
          ? "at"
          : value / end >= warnAt
            ? "near"
            : "under";

  // the reading: the percent of the end (130% past it), or the host's words; past a limit, said so in words
  const words = useWords("tick-bar", TICK_BAR_LABELS, labels);
  const loc = useLocale();
  const amount = valueText ?? formatPercent(end > 0 ? value / end : 0, loc);
  const named = `${label}: ${amount}`;
  // past a limit, and with warn near or at it, the band is said in words too (the colour alone is lost in forced colours)
  const line = over ? words.over : band === "near" ? words.near : band === "at" ? words.full : undefined;
  const valueWords = line ? put(line, amount) : amount;
  const tip = line ? put(line, named) : named;

  // said once, as the goal is reached or the limit passed; never for a bar that arrives already there
  const spoken = useLatest({ onReach, line: put(over ? words.over : words.reached, named) });
  const hadNews = useRef(news);
  useEffect(() => {
    const was = hadNews.current;
    hadNews.current = news;
    if (!news || was) return;
    if (spoken.current.onReach) spoken.current.onReach();
    else if (strip.current) announce(strip.current, spoken.current.line);
  }, [news, spoken]);

  // the rise, worked out as the value changes (so the first frame of the new fill already carries the wave)
  const still = useStill(strip);
  const [seen, setSeen] = useState<Seen>({ filled, count, news, wave: null });
  if (seen.filled !== filled || seen.count !== count || seen.news !== news) {
    const rose = !still && count === seen.count && filled > seen.filled;
    const arrived = !still && news && !seen.news;
    const run = seen.wave?.run === "a" ? "b" : "a";
    setSeen({
      filled,
      count,
      news,
      wave: rose || arrived ? { from: rose ? seen.filled : filled, to: filled, news: arrived, run } : null,
    });
  }
  const wave = seen.wave;
  useEffect(() => {
    if (!wave) return;
    const el = strip.current;
    const beat = durationOf(el, "--mu-stagger", 22);
    const id = setTimeout(
      () => setSeen((s) => (s.wave === wave ? { ...s, wave: null } : s)),
      durationOf(el, "--mu-morph", 300) + (wave.to - wave.from + RIPPLE) * beat + 60,
    );
    return () => clearTimeout(id);
  }, [wave]);
  const riseOf = (i: number): CSSProperties | undefined => {
    if (!wave) return undefined;
    if (i === goal && wave.news)
      return { "--mu-tick-bar-wave": Math.max(0, goal - wave.from), "--mu-tick-bar-lift": 1.3 } as CSSProperties;
    if (i < wave.from || i >= wave.to + RIPPLE) return undefined;
    const past = i - wave.to;
    const lift = past < 0 ? 1.5 : 1.3 - past * 0.1;
    return { "--mu-tick-bar-wave": i - wave.from, "--mu-tick-bar-lift": lift } as CSSProperties;
  };

  // touch has no hover: a tap writes the reading under the bar, another takes it away
  const [shown, setShown] = useState(false);
  const finger = useSyncExternalStore(onFinger, isFinger, noFinger);
  const partOf = (i: number) => (i === goal ? "goal" : i < doneTicks ? "done" : i < filled ? "rest" : undefined);
  const marks = Array.from({ length: count }, (_, i) => i);
  const placed = !!room && !stepped;
  // the strip is a meter a keyboard can reach (a <meter> would draw the browser's own bar, so a span takes the role);
  // its reading never leaves its scale
  const stop = {
    role: "meter",
    tabIndex: 0,
    "aria-label": label,
    "aria-valuemin": 0,
    "aria-valuemax": scale,
    "aria-valuenow": Math.min(scale, Math.max(0, value)),
    "aria-valuetext": valueWords,
    onPointerUp: (e: PointerEvent) => e.pointerType === "touch" && setShown((s) => !s),
    onBlur: () => setShown(false),
  };
  return (
    <span
      {...rest}
      data-mu-system
      data-slot="tick-bar"
      data-state={reached ? "done" : undefined}
      data-tone={over ? "ask" : undefined}
      data-band={band}
      data-row={row || undefined}
      data-steps={stepped || undefined}
      ref={ref}
      className={cn("mu-tick-bar", className)}
    >
      <Tooltip content={tip} open={finger ? false : undefined}>
        {/* a meter drawn in ticks (a <meter> draws the browser's own bar): one stop, its reading never off its scale */}
        <span
          ref={strip}
          {...stop}
          data-placed={placed || undefined}
          style={room ? ({ "--mu-tick-bar-strip": `${room.w}px` } as CSSProperties) : undefined}
          className="mu-tick-bar-ticks"
        >
          {marks.map((i) => {
            const rise = riseOf(i);
            return (
              <i
                key={`t${i}`}
                className="mu-tick-bar-tick"
                data-part={partOf(i)}
                data-rise={rise ? wave?.run : undefined}
                style={
                  placed || rise
                    ? ({ ...(placed ? { "--mu-tick-bar-at": `${startOf(i)}px` } : {}), ...rise } as CSSProperties)
                    : undefined
                }
              />
            );
          })}
        </span>
      </Tooltip>
      <span ref={tail} className="mu-tick-bar-end" data-figure={figure != null || undefined}>
        <span
          aria-hidden
          className="mu-tick-bar-check"
          data-pop={wave?.news ? wave.run : undefined}
          style={wave?.news ? ({ "--mu-tick-bar-wave": wave.to - wave.from } as CSSProperties) : undefined}
        >
          {reached && (
            <span className="mu-tick-bar-reached">
              <Mark mark="done" />
            </span>
          )}
          {over && (
            <span className="mu-tick-bar-over">
              <span className="mu-tick-bar-bang">{BANG}</span>
            </span>
          )}
        </span>
        {figure != null && <span className="mu-tick-bar-figure">{figure}</span>}
      </span>
      {shown && (
        <span aria-hidden className="mu-tick-bar-told">
          {tip}
        </span>
      )}
    </span>
  );
});
