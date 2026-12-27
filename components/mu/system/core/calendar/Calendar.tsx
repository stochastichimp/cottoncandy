"use client";
// @mu-release 1.0.0

/* ══ Calendar ══════════════════════════════════════════════
   A month as a grid of days: a head (the title, a key, and the two keys
   that step a month), the weekday names on 24, then six weeks always, so
   the box never changes height between months. A day is 32 at a desk, 44
   to a finger and 50 on a phone. The marks: today a thin ink ring, the
   pick solid, an off day faded and struck through, a day with something
   on it a small dot, the keyboard's place the core focus ring (so it is
   never read as today's; both can sit on one day).

   `select="range"` takes two days. The first press is one end, the
   second the other (an earlier one swaps them); between the two the
   stretch previews under the pointer or the keys, and Escape drops the
   first end and keeps the old range. A range is one band, round at its
   ends and where a week or the month breaks; the faded days of the
   months either side carry none. `panes={2}` shows two months side by
   side (one on a phone), with one Tab stop between them.

   The title is a key: a press turns the same box into the year's twelve
   months, again into twelve years; a pick steps back in, and so does
   Escape. One day is in the Tab order. The arrows move a day or a week
   (the side arrows swap right to left), Page Up and Page Down a month
   (with Shift, a year), Home and End go to the week's ends. They land
   on off days too, so the place never jumps: only the pick is refused,
   and the line at the foot says why. A day is named in full for a
   screen reader ("Friday, December 18, 2026"), today as today, a dotted
   day as having items, and the title is said when the month changes.

   Every word is the locale's own (core/format.ts): the month, the
   weekdays, the week's first day and the figures; a title puts the year
   first where the locale does. */

import "../tokens.css";
import "../key/Key"; // first, so the title key's type (in calendar.css) comes after the key's own rules
import "./calendar.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import {
  addDays,
  addMonths,
  clampDay,
  type Day,
  daysBetween,
  inSpan,
  monthName,
  monthOf,
  monthRows,
  sameMonth,
  today,
  type Weekday,
  weekdayNames,
  weekOf,
} from "../dates";
import { type DateOptions, dayWords, rangeWords, useToday } from "../day-words";
import { usePhone, useValue } from "../float";
import { formatNumber, type Plural, plural, weekStartOf } from "../format";
import { ChevronDown, ChevronLeft, ChevronRight } from "../icon/icons";
import { composing, focusBy } from "../input";
import { Key } from "../key/Key";
import { Keycap } from "../keycap/Keycap";
import { fill, useWords } from "../language";
import { useLocale } from "../locale";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Two days and every day between them, the earlier first. */
export type DayRange = { from: Day; to: Day };

export type CalendarLabels = {
  previousMonth: string;
  nextMonth: string;
  previousYear: string;
  nextYear: string;
  previousYears: string;
  nextYears: string;
  /** After a day's name, for a screen reader. */
  today: string;
  hasItems: string;
  thisMonth: string;
  thisYear: string;
  /** Why a day can't be picked, when `off` gives no words (and for a day past `min` or `max`). */
  off: string;
  /** Why a step key is off at `min` or `max`. */
  noEarlier: string;
  noLater: string;
  /** A range's line: before the first press, and before the second. */
  first: string;
  last: string;
  /** How long a range is, by the plural rule, with `{count}`. */
  days: Plural;
  /** What Escape does while one end is taken, one sentence with `{esc}` where its keycap sits; and the cap's legend. */
  keeps: string;
  esc: string;
  /** Two days of a range, `{from}` and `{to}`; and a day's or a tile's name with one more word after it, `{day}` and
   *  `{mark}` (today, has items, this month). */
  range: string;
  marked: string;
};

const LABELS: CalendarLabels = {
  previousMonth: "Previous month",
  nextMonth: "Next month",
  previousYear: "Previous year",
  nextYear: "Next year",
  previousYears: "Previous twelve years",
  nextYears: "Next twelve years",
  today: "today",
  hasItems: "has items",
  thisMonth: "this month",
  thisYear: "this year",
  off: "That day can't be picked.",
  noEarlier: "Nothing earlier can be picked.",
  noLater: "Nothing later can be picked.",
  first: "Pick the first day",
  last: "Now pick the last day",
  days: { one: "{count} day", other: "{count} days" },
  keeps: "{esc} keeps the old dates",
  esc: "Esc",
  range: "{from} – {to}",
  marked: "{day}, {mark}",
};

type Shared = Omit<ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange"> & {
  /** The month on show (any day of it; the first pane's), when you hold it (with onMonthChange). */
  month?: Day;
  /** The month on show at first; left out, the pick's, else today's. */
  defaultMonth?: Day;
  onMonthChange?: (month: Day) => void;
  /** Months side by side: 1, or 2 for a range at a desk (a phone shows one). */
  panes?: 1 | 2;
  /** The first and the last day that can be picked. */
  min?: Day;
  max?: Day;
  /** A day that can't be picked: why, in words (or `true` for the label's own). It stays in reach of the keys. */
  off?: (day: Day) => string | boolean | undefined;
  /** A day with something on it: a small dot, said as "has items". Opt-in: up to three dots side by side, in order,
   *  each a state's colour or `plain` (a calendar view's day: a state first, the rest plain). */
  dots?: (day: Day) => boolean | readonly CalendarDot[];
  /** How full a day is, 0 to 1: a bar under its number, as long as the day is busy (a small month beside a calendar).
   *  Today is then the solid disc every calendar's own is, and a pick one in ink. */
  bars?: (day: Day) => number;
  /** How full a day is, in three steps (0 has none): the day a round-cornered tile, darker the fuller it is, in today's
   *  blue. A small month beside a day's page: only the weeks the month has, and today the solid tile. Not with `bars`. */
  fills?: (day: Day) => CalendarFill;
  /** A stretch marked behind the days, the week a calendar beside it shows: it picks nothing. */
  marked?: DayRange | null;
  /** The week's first day, 0 Sunday … 6 Saturday; left out, the locale's. */
  weekStart?: Weekday;
  /** "Today", fixed (the server and the browser alike); left out, the reader's own, marked once the page is live. */
  now?: Date | number;
  /** A day lit from outside, as under the pointer (the day a quick pick would take). */
  lit?: Day | null;
  /** More at the end of the line at the foot. */
  foot?: ReactNode;
  /** Nothing can be picked (with `reason`, said at the foot); the keys still move through it. */
  disabled?: boolean;
  reason?: string;
  /** Shown, never changed: a press picks nothing. */
  readOnly?: boolean;
  /** Its words' locale; left out, the app's. */
  locale?: string;
  labels?: Partial<CalendarLabels>;
  /** Put the keyboard on its day once it is on the page (a layer that opens on it). */
  autoFocus?: boolean;
  /** false: no title row, for a host whose own head names the month and steps it; the grid keeps its name. */
  head?: boolean;
};
/** One of a day's dots: a state's colour (done, needs you, failed, running, a note), `plain`, or a colour of yours. */
export type CalendarDot = "ok" | "ask" | "fail" | "work" | "info" | "plain" | { color: string };
const dotOf = (d: CalendarDot) => (typeof d === "object" ? d.color : DOT[d]);
/** How full a day is: nothing, a little, a fair day, a full one. */
export type CalendarFill = 0 | 1 | 2 | 3;
const DOT: Record<Exclude<CalendarDot, object>, string> = {
  ok: "var(--mu-mint)",
  ask: "var(--mu-amber)",
  fail: "var(--mu-cherry)",
  work: "var(--mu-lilac)",
  info: "var(--mu-sky)",
  plain: "var(--mu-dot)",
};
export type CalendarProps = Shared &
  (
    | {
        /** One day (the default), or a range of days. */
        select?: "day";
        value?: Day | null;
        defaultValue?: Day | null;
        onValueChange?: (day: Day) => void;
      }
    | {
        select: "range";
        value?: DayRange | null;
        defaultValue?: DayRange | null;
        onValueChange?: (range: DayRange) => void;
      }
  );
// the two shapes as one, for the part's own reading
type Loose = Shared & {
  select?: "day" | "range";
  value?: Day | DayRange | null;
  defaultValue?: Day | DayRange | null;
  onValueChange?: (value: never) => void;
};

type View = { is: "days" | "months" | "years"; pane: number };
const rtlOf = (el: Element) => getComputedStyle(el).direction === "rtl";
const sorted = (a: Day, b: Day): [Day, Day] => (a < b ? [a, b] : [b, a]);
// a month is a grid a person moves through by keys, on the table's own rows and cells (a cell in a grid is a gridcell)
const GRID = { role: "grid" } as const;
const cell = (selected?: boolean) => ({ role: "gridcell", "aria-selected": selected || undefined }) as const;

export const Calendar = forwardRef<HTMLDivElement, CalendarProps>(function Calendar(props, ref) {
  const {
    select = "day",
    value,
    defaultValue,
    onValueChange,
    month,
    defaultMonth,
    onMonthChange,
    panes = 1,
    min,
    max,
    off,
    dots,
    bars,
    fills,
    marked,
    weekStart,
    now,
    lit,
    foot,
    disabled,
    reason,
    readOnly,
    locale,
    labels,
    autoFocus,
    head = true,
    className,
    ...rest
  }: Loose = props;
  const L = useWords("core-calendar", LABELS, labels);
  // one sentence round the Escape cap, {esc} where it sits; a host's words with no {esc} follow the cap, as before
  const [keepsBefore = "", keepsAfter = ""] = (L.keeps.includes("{esc}") ? L.keeps : `{esc}${L.keeps}`)
    .split("{esc}")
    .map((t) => t.trim());
  const at = useLocale(locale);
  const ws = weekStart ?? weekStartOf(at);
  const phone = usePhone();
  // two months where there is room for both, whole; where what holds them would cut the second (a narrow window), one,
  // and two again once the window is wider than it was then
  const [tight, setTight] = useState(0);
  const count = phone || tight ? 1 : panes;
  const range = select === "range";
  const [val, setVal] = useValue<Day | DayRange | null>(value, defaultValue ?? null, onValueChange as never);
  const picked = !range && typeof val === "string" ? val : null;
  const span = range && val && typeof val !== "string" ? val : null;
  // today: fixed by `now`, else the reader's own, known once the page is live (a server can't know it)
  const todayIs = useToday(now);
  const seed = picked ?? span?.from;
  const [shown, setShown] = useValue<Day>(
    month ? monthOf(month) : undefined,
    () => monthOf(defaultMonth ?? seed ?? today(now)),
    onMonthChange,
  );
  const [view, setView] = useState<View>({ is: "days", pane: 0 });
  // the keyboard's place, the first end of a range being taken, the day under the pointer, and a refusal's words
  const [place, setPlace] = useState<Day | null>(null);
  const [tile, setTile] = useState<number | null>(null);
  const [first, setFirst] = useState<Day | null>(null);
  const [hover, setHover] = useState<Day | null>(null);
  const [said, setSaid] = useState("");
  const own = useRef<HTMLDivElement | null>(null);
  useIso(() => {
    const box = own.current?.closest(".mu-float") ?? own.current?.parentElement;
    if (panes < 2 || !box) return;
    const read = () => {
      if (tight ? innerWidth > tight : box.scrollWidth > box.clientWidth + 1) setTight(tight ? 0 : innerWidth);
    };
    read();
    const watch = new ResizeObserver(read);
    watch.observe(box);
    window.addEventListener("resize", read);
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", read);
    };
  }, [panes, tight]);
  // what takes the focus once the next render is on the page (a day in another month, a view's own stop)
  const want = useRef<string | null>(autoFocus ? "[data-day][tabindex='0']" : null);
  useEffect(() => {
    if (!want.current) return;
    const el = own.current?.querySelector<HTMLElement>(want.current);
    want.current = null;
    focusBy(el);
  });

  const months = Array.from({ length: count }, (_, i) => addMonths(shown, i));
  const visible = (day?: Day | null): day is Day => !!day && months.some((m) => sameMonth(m, day));
  const show = (day: Day) => {
    const m = monthOf(day);
    if (m < shown) setShown(m);
    else if (m > addMonths(shown, count - 1)) setShown(addMonths(m, 1 - count));
  };
  // a pick made elsewhere (typed in a field) brings its month into view
  const lastSeed = useRef(seed);
  useEffect(() => {
    if (seed === lastSeed.current) return;
    lastSeed.current = seed;
    if (seed) show(seed);
  });
  const stop =
    (visible(place) ? place : [picked, first, span?.from, span?.to, todayIs].find((d) => visible(d))) ?? shown;
  const whyOff = (day: Day) => {
    if (!inSpan(day, min, max)) return L.off;
    const why = off?.(day);
    return why ? (typeof why === "string" ? why : L.off) : "";
  };
  const go = (day: Day) => {
    const to = clampDay(day, min, max);
    setPlace(to);
    // the keys lead now: the band follows them, not a pointer resting on a day
    setHover(null);
    // on a day that is off the keys still land, and the foot says why before a pick is tried
    setSaid(whyOff(to));
    show(to);
    want.current = `[data-day="${to}"]`;
  };
  const pick = (day: Day) => {
    setPlace(day);
    if (disabled || readOnly) return;
    const why = whyOff(day);
    setSaid(why);
    if (why) return;
    if (!range) return setVal(day);
    if (!first) return setFirst(day);
    const [from, to] = sorted(first, day);
    setFirst(null);
    setVal({ from, to });
  };
  const dayKey = (e: KeyboardEvent<HTMLButtonElement>, day: Day) => {
    if (composing(e)) return;
    const side = rtlOf(e.currentTarget) ? -1 : 1;
    const jump = e.shiftKey ? 12 : 1;
    // each key's day, worked out as a value (a few date steps), so no key's entry is a function
    const to: Record<string, Day> = {
      ArrowLeft: addDays(day, -side),
      ArrowRight: addDays(day, side),
      ArrowUp: addDays(day, -7),
      ArrowDown: addDays(day, 7),
      PageUp: addMonths(day, -jump),
      PageDown: addMonths(day, jump),
      Home: weekOf(day, ws),
      End: addDays(weekOf(day, ws), 6),
    };
    const next = Object.hasOwn(to, e.key) && !e.altKey && !e.metaKey && !e.ctrlKey ? to[e.key] : undefined;
    if (!next) return;
    e.preventDefault();
    go(next);
  };

  // the head's two keys step a month, a year, or twelve years, by the view
  const unit = view.is === "days" ? 1 : view.is === "months" ? 12 : 144;
  const year = (pane: number) => +addMonths(shown, pane).slice(0, 4);
  const yearsFrom = (pane: number) => year(pane) - 6;
  const step = (n: number) => {
    setSaid("");
    setShown(addMonths(shown, n * unit));
  };
  const first0 = shown;
  const lastM = addMonths(shown, count - 1);
  const noPrev =
    !!min &&
    (view.is === "days"
      ? monthOf(min) >= first0
      : view.is === "months"
        ? min.slice(0, 4) >= first0.slice(0, 4)
        : +min.slice(0, 4) >= yearsFrom(view.pane));
  const noNext =
    !!max &&
    (view.is === "days"
      ? monthOf(max) <= lastM
      : view.is === "months"
        ? max.slice(0, 4) <= lastM.slice(0, 4)
        : +max.slice(0, 4) <= yearsFrom(view.pane) + 11);
  const names: Record<View["is"], [string, string]> = {
    days: [L.previousMonth, L.nextMonth],
    months: [L.previousYear, L.nextYear],
    years: [L.previousYears, L.nextYears],
  };

  // the title's jump: twelve tiles (the year's months, or twelve years), three across
  const TILE_STOP = "[data-tile][tabindex='0']";
  const open = (is: View["is"], pane: number) => {
    setView({ is, pane });
    setTile(null);
    setSaid("");
    want.current = is === "days" ? null : TILE_STOP;
  };
  const tileNow = (pane: number) =>
    view.is === "months" ? +addMonths(shown, pane).slice(5, 7) - 1 : year(pane) - yearsFrom(pane);
  const takeTile = (n: number, pane: number) => {
    const m = addMonths(shown, pane);
    if (view.is === "years") {
      setShown(addMonths(`${String(yearsFrom(pane) + n).padStart(4, "0")}${m.slice(4)}`, -pane));
      return open("months", pane);
    }
    const to = `${m.slice(0, 4)}-${String(n + 1).padStart(2, "0")}-01`;
    setShown(addMonths(to, -pane));
    setView({ is: "days", pane });
    const lands = clampDay([picked, span?.from, todayIs].find((d) => d && sameMonth(d, to)) ?? to, min, max);
    setPlace(lands);
    want.current = `[data-day="${lands}"]`;
  };
  const tileKey = (e: KeyboardEvent<HTMLButtonElement>, n: number) => {
    if (composing(e)) return;
    const side = rtlOf(e.currentTarget) ? -1 : 1;
    const by = { ArrowLeft: -side, ArrowRight: side, ArrowUp: -3, ArrowDown: 3, PageUp: -12, PageDown: 12 }[e.key];
    if (!by || e.altKey || e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    let to = n + by;
    // past the twelve: the page before or after, on the same tile
    if (to < 0 || to > 11) {
      step(to < 0 ? -1 : 1);
      to = (to + 12) % 12;
    }
    setTile(to);
    want.current = `[data-tile="${to}"]`;
  };

  // the band: the taken range, or one end taken and the stretch to where the pointer or the keys are
  const tip = hover ?? place;
  const band = first ? (tip && tip !== first ? sorted(first, tip) : null) : span && span.from !== span.to ? span : null;
  const [lo, hi] = Array.isArray(band) ? band : band ? [band.from, band.to] : [];
  const ends = first ? [first] : span ? [span.from, span.to] : picked ? [picked] : [];
  const days = (a: Day, b: Day) => plural(Math.abs(daysBetween(a, b)) + 1, L.days, at);
  // the line at the foot: a refusal, else what a range asks for next or holds
  let line: ReactNode = said;
  let figure = "";
  if (disabled && reason) line = reason;
  else if (!said && range) {
    if (first) {
      line = L.last;
      figure = tip && tip !== first ? days(first, tip) : "";
    } else if (span) {
      const [from, to] = rangeWords(span.from, span.to, at, false);
      line = fill(L.range, { from, to });
      figure = days(span.from, span.to);
    } else line = L.first;
  }
  const footed = range || !!off || !!min || !!max || foot != null || (disabled && !!reason);

  // Escape steps back (years, months, days), then drops a first end; only then is it the layer's. Heard on the root
  // itself, before the page hears it, so a popover round the month stays open for each step
  const back = useRef((_: globalThis.KeyboardEvent) => {});
  useEffect(() => {
    back.current = (e) => {
      if (composing(e) || e.key !== "Escape" || e.defaultPrevented) return;
      if (view.is !== "days") {
        e.stopPropagation();
        const pane = view.pane;
        setView({ is: view.is === "years" ? "months" : "days", pane });
        setTile(null);
        want.current = `[data-pane="${pane}"] .mu-cal-title`;
      } else if (first) {
        e.stopPropagation();
        setFirst(null);
      }
    };
  });
  useEffect(() => {
    const el = own.current;
    const heard = (e: globalThis.KeyboardEvent) => back.current(e);
    el?.addEventListener("keydown", heard);
    return () => el?.removeEventListener("keydown", heard);
  }, []);

  const ks = phone ? 40 : 28;
  return (
    <div
      data-slot="calendar"
      {...rest}
      ref={(el) => {
        own.current = el;
        if (typeof ref === "function") ref(el);
        else if (ref) ref.current = el;
      }}
      data-mu-system="core"
      data-select={select}
      data-phone={phone || undefined}
      data-bars={bars ? "" : undefined}
      data-fills={fills ? "" : undefined}
      data-readonly={readOnly || undefined}
      aria-disabled={disabled || undefined}
      className={cn("mu-cal", className)}
    >
      <div className="mu-cal-panes" onPointerLeave={() => setHover(null)}>
        {months.map((m, pane) => {
          const tiles = view.is !== "days" && view.pane === pane;
          const from = yearsFrom(pane);
          const f = (o: DateOptions, day: Day = m) => dayWords(day, at, o);
          const title = !tiles
            ? f({ month: "long", year: "numeric" })
            : view.is === "months"
              ? f({ year: "numeric" })
              : `${f({ year: "numeric" }, `${from}-01-01`)} – ${f({ year: "numeric" }, `${from + 11}-01-01`)}`;
          const long = weekdayNames(ws, "long", at);
          const short = weekdayNames(ws, "short", at);
          // two letters of a Latin name; a script without them takes its own narrow names
          const wd = short.every((n) => /^\p{Script=Latin}/u.test(n))
            ? short.map((n) => [...n].slice(0, 2).join(""))
            : weekdayNames(ws, "narrow", at);
          const rows = monthRows(m, ws, !fills);
          const inBand = (day?: Day) => !!day && !!lo && !!hi && sameMonth(day, m) && inSpan(day, lo, hi);
          const stepKey = (way: -1 | 1) => {
            const held = way < 0 ? noPrev : noNext;
            return (
              <Key
                size={ks}
                intent="ghost"
                className="mu-cal-step"
                icon={way < 0 ? <ChevronLeft /> : <ChevronRight />}
                label={names[tiles ? view.is : "days"][way < 0 ? 0 : 1]}
                disabled={held}
                reason={held ? (way < 0 ? L.noEarlier : L.noLater) : undefined}
                onClick={() => step(way)}
              />
            );
          };
          return (
            <div className="mu-cal-pane" data-pane={pane} data-view={tiles ? view.is : "days"} key={m}>
              {head && (
                <div className="mu-cal-head">
                  {tiles && view.is === "years" ? (
                    <span className="mu-cal-title" aria-live="polite" aria-atomic="true">
                      {title}
                    </span>
                  ) : (
                    <Key
                      size={ks}
                      intent="ghost"
                      className="mu-cal-title"
                      iconEnd={<ChevronDown />}
                      onClick={() => open(tiles ? "years" : "months", pane)}
                    >
                      <span aria-live={pane === 0 ? "polite" : undefined} aria-atomic="true">
                        {title}
                      </span>
                    </Key>
                  )}
                  {(pane === 0 || tiles) && stepKey(-1)}
                  {(pane === count - 1 || tiles) && stepKey(1)}
                </div>
              )}
              {tiles ? (
                <table className="mu-cal-pick" {...GRID} aria-label={title}>
                  <tbody>
                    {[0, 1, 2, 3].map((r) => (
                      <tr key={r}>
                        {[0, 1, 2].map((c) => {
                          const n = r * 3 + c;
                          const day = `${m.slice(0, 4)}-${String(n + 1).padStart(2, "0")}-01`;
                          const y = from + n;
                          const on = n === tileNow(pane);
                          const [name, says, isNow, isOff] =
                            view.is === "months"
                              ? [
                                  monthName(day, "short", at),
                                  f({ month: "long", year: "numeric" }, day),
                                  !!todayIs && sameMonth(day, todayIs),
                                  (!!min && day < monthOf(min)) || (!!max && day > max),
                                ]
                              : [
                                  f({ year: "numeric" }, `${y}-01-01`),
                                  f({ year: "numeric" }, `${y}-01-01`),
                                  !!todayIs && y === +todayIs.slice(0, 4),
                                  (!!min && y < +min.slice(0, 4)) || (!!max && y > +max.slice(0, 4)),
                                ];
                          return (
                            <td {...cell(on)} key={n}>
                              <button
                                type="button"
                                className="mu-cal-tile mu-hit"
                                data-tile={n}
                                data-on={on || undefined}
                                data-now={isNow || undefined}
                                tabIndex={n === (tile ?? tileNow(pane)) ? 0 : -1}
                                aria-label={
                                  isNow
                                    ? fill(L.marked, {
                                        day: says,
                                        mark: view.is === "months" ? L.thisMonth : L.thisYear,
                                      })
                                    : says
                                }
                                aria-disabled={isOff || undefined}
                                onClick={() => (isOff ? setSaid(L.off) : takeTile(n, pane))}
                                onKeyDown={(e) => tileKey(e, n)}
                                onFocus={() => setTile(n)}
                              >
                                {name}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <table className="mu-cal-days" {...GRID} aria-label={title}>
                  <thead>
                    <tr>
                      {wd.map((n, i) => (
                        <th key={long[i]} scope="col" aria-label={long[i]}>
                          {n}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((week) => (
                      <tr key={week[0]}>
                        {week.map((day, i) => {
                          const figure = formatNumber(+day.slice(8), undefined, at);
                          // the marked stretch runs through the days either side of the month too
                          const under = (d: Day | undefined) => !!d && !!marked && inSpan(d, marked.from, marked.to);
                          const mark = under(day)
                            ? {
                                "data-mark": cn(!under(week[i - 1]) && "start", !under(week[i + 1]) && "end"),
                              }
                            : undefined;
                          // a day of the month beside this one: shown, never pressed
                          if (!sameMonth(day, m))
                            return (
                              <td {...cell()} {...mark} aria-disabled="true" data-out="" key={day}>
                                {figure}
                              </td>
                            );
                          const isEnd = ends.includes(day);
                          const isToday = day === todayIs;
                          const marks = dots?.(day);
                          const few = typeof marks === "object" ? marks.slice(0, 3) : null;
                          const full = Math.min(1, bars?.(day) ?? 0);
                          const step = fills?.(day) || undefined;
                          const dot = few ? few.length > 0 : !!marks || full > 0 || !!step;
                          const why = whyOff(day);
                          const banded = inBand(day);
                          const cap = cn(
                            banded && !inBand(week[i - 1]) && "start",
                            banded && !inBand(week[i + 1]) && "end",
                          );
                          return (
                            <td
                              {...cell(isEnd)}
                              {...mark}
                              key={day}
                              data-band={banded ? (first ? "pre" : "on") : undefined}
                              data-cap={cap || undefined}
                            >
                              <button
                                type="button"
                                className="mu-cal-day mu-hit"
                                data-day={day}
                                // a 1 or an 11, set half a pixel right onto its plate's centre (calendar.css)
                                data-one={/^1{1,2}$/.test(figure) || undefined}
                                data-pick={isEnd || undefined}
                                data-today={isToday || undefined}
                                data-off={why ? "" : undefined}
                                data-dot={(!!marks && !few) || undefined}
                                data-bar={full > 0 || undefined}
                                data-fill={step}
                                // the opt-in's dots are drawn under the figure, never in its words
                                data-dots={few?.length || undefined}
                                style={
                                  few?.length
                                    ? ({
                                        "--mu-cal-da": few[0] && dotOf(few[0]),
                                        "--mu-cal-db": few[1] && dotOf(few[1]),
                                        "--mu-cal-dc": few[2] && dotOf(few[2]),
                                      } as CSSProperties)
                                    : full > 0
                                      ? ({ "--mu-cal-bar": full } as CSSProperties)
                                      : undefined
                                }
                                data-lit={day === lit || undefined}
                                tabIndex={day === stop ? 0 : -1}
                                aria-label={[isToday && L.today, dot && L.hasItems].reduce<string>(
                                  (name, mark) => (mark ? fill(L.marked, { day: name, mark }) : name),
                                  f({ weekday: "long", month: "long", day: "numeric", year: "numeric" }, day),
                                )}
                                aria-current={isToday ? "date" : undefined}
                                aria-disabled={!!why || disabled || undefined}
                                onClick={() => pick(day)}
                                onKeyDown={(e) => dayKey(e, day)}
                                onFocus={() => setPlace(day)}
                                onPointerEnter={(e) => e.pointerType === "mouse" && setHover(day)}
                              >
                                {figure}
                              </button>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          );
        })}
      </div>
      {footed && (
        <p className="mu-cal-foot" role="status">
          <span className="mu-cal-says">{line}</span>
          {figure && <span className="mu-cal-count">{figure}</span>}
          {first && !phone && (
            <span className="mu-cal-esc">
              {keepsBefore || null}
              <Keycap>{L.esc}</Keycap>
              {keepsAfter || null}
            </span>
          )}
          {foot}
        </p>
      )}
    </div>
  );
});
