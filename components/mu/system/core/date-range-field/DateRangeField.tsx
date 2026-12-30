"use client";
// @mu-release 1.0.0

/* ══ Date range field ══════════════════════════════════════
   A start and an end in one field: two halves with a dash between, and
   the calendar key at the end. Each half is typed the way the date
   field's is (figures in the person's own order, "today", "next fri",
   the field's own words) and taken on Enter or on leaving it; the line
   under the field says the day Enter takes while it is typed. What the
   two days share is written once ("Dec 12 – 18, 2026"). An end typed
   with no year, before the start, is the first such day after the
   start; an end before the start stays as typed and the line says so.

   The calendar key hangs two months side by side 6 under the field
   (one month in a sheet on a phone) with quick picks beside them (Next
   7 days, Next 14 days, This month, Next month, Clear dates). The first
   press takes one end, the band follows the pointer or the keys, the
   second press takes the other (an earlier one swaps them), and the
   line at the months' foot says what comes next and how many days.
   Escape keeps the old dates. There is no clear key in the field: two
   dates and two keys don't fit one; "Clear dates" is the last quick pick.

   It wears the core field's frame (label, hint, error, required, a held
   reason), and with a `name` its form sends "2026-12-12/2026-12-18". */

import "../tokens.css";
import "../date-field/DateField"; // first, so the well's two halves (in date-range-field.css) come after the field's rules
import "./date-range-field.css";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { Calendar, type CalendarProps, type DayRange } from "../calendar/Calendar";
import { type DateFieldLabels, DateLayer } from "../date-field/DateField";
import { addDays, addMonths, type Day, dateOf, isDay, monthOf, parseDay, today, type Weekday } from "../dates";
import { dayWords, fill, rangeWords, readDay, useToday, whyDayOff, whyNoDay } from "../day-words";
import { FieldError, FieldHint, FieldLabel, type FieldProps } from "../field/Field";
import { useOpen, usePhone, useValue } from "../float";
import { dayOrderOf, plainDigits } from "../format";
import { composing, focusBy, useLetGo } from "../input";
import { useWords } from "../language";
import { useLocale } from "../locale";

/** A quick pick: its words and the range it takes (`null` clears the dates). */
export type RangeOffer = { label: string; range: DayRange | null };

export type DateRangeFieldLabels = Omit<
  DateFieldLabels,
  "clear" | "today" | "tomorrow" | "nextMonday" | "inAWeek" | "inAMonth"
> & {
  /** The two halves' names. */
  start: string;
  end: string;
  /** An end before the start, with `{start}`. */
  endFirst: string;
  next7: string;
  next14: string;
  thisMonth: string;
  nextMonth: string;
  clear: string;
  /** An offer's two days, `{from}` and `{to}`. */
  range: string;
};

export const RANGE_LABELS: DateRangeFieldLabels = {
  // the date field's words a range reads, spelled out so a pack holds them for this field too
  open: "Open calendar",
  takes: "Enter takes {day}.",
  noDay: "There's no {month} {day}. Try {example}.",
  unread: "That isn't a date. Try {example}.",
  tooEarly: "Pick {day} or later.",
  tooLate: "Pick {day} or earlier.",
  offers: "Quick picks",
  next: "next",
  off: "That day can't be picked.",
  placeholder: { mdy: "mm/dd/yyyy", dmy: "dd/mm/yyyy", ymd: "yyyy/mm/dd" },
  calendar: {},
  start: "Start",
  end: "End",
  endFirst: "The end comes before the start. Pick an end after {start}.",
  next7: "Next 7 days",
  next14: "Next 14 days",
  thisMonth: "This month",
  nextMonth: "Next month",
  clear: "Clear dates",
  range: "{from} – {to}",
};

type Half = "from" | "to";
type Part = { from?: Day; to?: Day };
// a range as its form sends it
const keyOf = (range: DayRange | null | undefined) => (range ? `${range.from}/${range.to}` : "");
// a well's group of two fields is a group to a screen reader, named by the field's label
const group = (name?: string, by?: string) => ({ role: "group", "aria-label": name, "aria-labelledby": by }) as const;
// a day some years on, if that year has it (Feb 29 may not)
const yearsOn = (day: Day, n: number) => {
  const next = `${+day.slice(0, 4) + n}${day.slice(4)}`;
  return isDay(next) ? next : day;
};

export type DateRangeFieldProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "value" | "defaultValue" | "onChange" | "type" | "size" | "min" | "max"
> &
  Pick<FieldProps, "label" | "hint" | "error" | "reason" | "size"> & {
    /** The range, when you hold it (with onValueChange); `null` is none. */
    value?: DayRange | null;
    defaultValue?: DayRange | null;
    /** Told the range taken (typed, picked, a quick pick), or `null` when it is cleared or one half is. */
    onValueChange?: (range: DayRange | null) => void;
    /** The first and the last day it takes. */
    min?: Day;
    max?: Day;
    /** A day neither end can be: why, in words (or `true`). */
    off?: CalendarProps["off"];
    /** A day with something on it: a dot in the month. */
    dots?: CalendarProps["dots"];
    /** The quick picks; left out, Next 7 days, Next 14 days, This month, Next month and Clear dates. `false` for
        none. */
    offers?: RangeOffer[] | false;
    /** The months side by side at a desk; a phone shows one. */
    panes?: 1 | 2;
    /** The week's first day, 0 Sunday … 6 Saturday; left out, the locale's. */
    weekStart?: Weekday;
    /** "Today", fixed (the server and the browser alike); left out, the reader's own. */
    now?: Date | number;
    /** Its words' locale; left out, the app's. */
    locale?: string;
    /** The layer, when you hold it (with onOpenChange). */
    open?: boolean;
    defaultOpen?: boolean;
    onOpenChange?: (open: boolean) => void;
    labels?: Partial<DateRangeFieldLabels>;
  };

export const DateRangeField = forwardRef<HTMLInputElement, DateRangeFieldProps>(function DateRangeField(
  {
    value,
    defaultValue,
    onValueChange,
    min,
    max,
    off,
    dots,
    offers,
    panes = 2,
    weekStart,
    now,
    locale,
    open,
    defaultOpen,
    onOpenChange,
    labels,
    label,
    hint,
    error,
    reason,
    size = 32,
    name,
    id,
    className,
    placeholder,
    disabled,
    readOnly,
    required,
    onKeyDown,
    onBlur,
    "aria-labelledby": by,
    ...rest
  },
  ref,
) {
  const L = useWords("core-date-range-field", RANGE_LABELS, labels);
  const spanWords = (a: Day, b: Day) => {
    const [from = "", to = ""] = rangeWords(a, b, at, false);
    return fill(L.range, { from, to });
  };
  const at = useLocale(locale);
  const order = dayOrderOf(at);
  const phone = usePhone();
  const auto = useId();
  const fid = id ?? auto;
  const [val, set] = useValue<DayRange | null>(value, defaultValue ?? null, onValueChange);
  const [shown, setShown] = useOpen(open, defaultOpen, onOpenChange);
  // one half alone (the other not typed yet, or emptied): kept here until the range is whole again
  const [part, setPart] = useState<Part | null>(null);
  // the words while a half is typed
  const [typed, setTyped] = useState<{ half: Half; text: string } | null>(null);
  const [wrong, setWrong] = useState("");
  const first = useRef<HTMLInputElement>(null);
  const last = useRef<HTMLInputElement>(null);
  // words that are no day keep the form from sending the old one
  useEffect(() => first.current?.setCustomValidity(wrong), [wrong]);
  // a range set from outside, or the form reset, is what the field shows: the words, a half alone and why it was refused go
  const sent = useLetGo(first, keyOf(val), (reset) => {
    setTyped(null);
    setPart(null);
    setWrong("");
    if (reset && value === undefined && keyOf(val) !== keyOf(defaultValue)) set(defaultValue ?? null);
  });
  const setVal = (next: DayRange | null) => {
    sent(keyOf(next));
    set(next);
  };
  useImperativeHandle(ref, () => first.current as HTMLInputElement);
  const base = useToday(now);
  const well = useRef<HTMLDivElement>(null);

  const held = !!(disabled && reason);
  const still = !!disabled || !!readOnly;
  const reading = { at, now, order, weekStart, words: L };
  const cur: Part = part ?? val ?? {};
  const whyOff = (d: Day) => whyDayOff(d, { min, max, off }, L, at);
  /* a half's typed words as a day. Only what is left out is read from the other half: the month and the year where the
     field writes neither, and the year of a day typed with none (it moves with the year it is read in). An end that
     would then fall before the start is the first such day after it (a start after the end, the last such day before
     it); a year, a month or a day that is typed always stands */
  const read = (typed: string, half: Half): Day | null => {
    const other = half === "from" ? cur.to : cur.from;
    const text = plainDigits(typed).trim();
    const figures = text.match(/\d+/g) ?? [];
    const got = readDay(text, reading);
    if (!other || !figures.length || /^[+-]/.test(text)) return got;
    const inYearOf = (now: Day) => readDay(text, { ...reading, now: dateOf(now) });
    // Feb 29 is the next year's, where the other half's has none
    let near = inYearOf(other) ?? inYearOf(addMonths(other, half === "to" ? 12 : -12));
    if (near === inYearOf(addMonths(other, 48))) {
      // a year is typed, or no month is: a day alone, or a day and a year of four figures
      if (near || /\p{L}/u.test(text.replace(/[年月日]/g, ""))) return near;
      const day = figures.find((f) => f.length < 3);
      const year = figures.find((f) => f.length > 3);
      if (!day || figures.length > (year ? 2 : 1)) return null;
      near = parseDay(`${year ?? other.slice(0, 4)}-${other.slice(5, 7)}-${day}`, { order: "ymd", now });
      if (year) return near;
    }
    if (!near) return null;
    return half === "to" ? (near < other ? yearsOn(near, 1) : near) : near > other ? yearsOn(near, -1) : near;
  };
  const got = typed?.text.trim() ? read(typed.text, typed.half) : null;
  const put = (next: Part) => {
    const whole = next.from && next.to ? { from: next.from, to: next.to } : null;
    setPart(whole || (!next.from && !next.to) ? null : next);
    if (whole ? whole.from !== val?.from || whole.to !== val?.to : val) setVal(whole);
  };
  // Enter, or leaving a half: its words become the day, or stay as typed and say what is wrong
  const take = () => {
    if (!typed) return;
    const t = typed.text.trim();
    const next = { ...cur, [typed.half]: got ?? undefined };
    const why = !t
      ? ""
      : !got
        ? whyNoDay(t, cur[typed.half] ?? base ?? today(now), L, reading)
        : whyOff(got) ||
          (next.from && next.to && next.to < next.from ? fill(L.endFirst, { start: dayWords(next.from, at) }) : "");
    setWrong(why);
    if (why) return;
    setTyped(null);
    put(next);
  };
  const pick = (range: DayRange | null, close = true) => {
    setTyped(null);
    setWrong("");
    setPart(null);
    setVal(range);
    if (close) setShown(false);
  };
  const said = error || wrong;
  const preview =
    !said && got && typed
      ? fill(L.takes, { day: dayWords(got, at, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) })
      : undefined;
  const note = held ? reason : said ? undefined : (preview ?? hint);
  const words =
    cur.from && cur.to ? rangeWords(cur.from, cur.to, at) : [cur.from, cur.to].map((d) => (d ? dayWords(d, at) : ""));
  const text = (half: Half) => (typed?.half === half ? typed.text : words[half === "from" ? 0 : 1]);

  const month = base ? monthOf(base) : undefined;
  const list: RangeOffer[] =
    offers === false || !base || !month
      ? []
      : (offers ?? [
          { label: L.next7, range: { from: base, to: addDays(base, 6) } },
          { label: L.next14, range: { from: base, to: addDays(base, 13) } },
          { label: L.thisMonth, range: { from: month, to: addDays(addMonths(month, 1), -1) } },
          { label: L.nextMonth, range: { from: addMonths(month, 1), to: addDays(addMonths(month, 2), -1) } },
          { label: L.clear, range: null },
        ]);
  const title: ReactNode = typeof label === "string" ? label : (rest["aria-label"] ?? L.open);
  const describedby = cn(note != null && `${fid}-hint`, said && `${fid}-error`) || undefined;
  const half = (which: Half, own: RefObject<HTMLInputElement | null>) => (
    <input
      autoComplete="off"
      spellCheck={false}
      {...(which === "from" ? rest : undefined)}
      ref={own}
      id={which === "from" ? fid : undefined}
      data-slot="field"
      data-mu-system="core"
      data-size={size}
      className={cn("mu-field", `mu-range-${which}`)}
      aria-label={which === "from" ? L.start : L.end}
      aria-invalid={said ? true : undefined}
      aria-describedby={describedby}
      aria-disabled={held || undefined}
      disabled={!held && disabled}
      readOnly={held || readOnly}
      required={required}
      placeholder={which === "from" ? (placeholder ?? L.placeholder[order]) : L.placeholder[order]}
      value={text(which)}
      onChange={(e) => {
        setTyped({ half: which, text: e.target.value });
        setWrong("");
      }}
      onBlur={(e) => {
        onBlur?.(e);
        take();
      }}
      onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
        onKeyDown?.(e);
        if (composing(e) || e.defaultPrevented) return;
        if (e.key === "Enter" && !held) take();
        else if (e.key === "Escape" && typed) {
          e.preventDefault();
          e.stopPropagation();
          setTyped(null);
          setWrong("");
        } else if (e.key === "ArrowDown" && e.altKey && !still) {
          e.preventDefault();
          setShown(true);
        }
      }}
    />
  );
  const months = (
    <Calendar
      select="range"
      panes={panes}
      value={val}
      onValueChange={(r) => pick(r, false)}
      min={min}
      max={max}
      off={off}
      dots={dots}
      weekStart={weekStart}
      now={now}
      locale={at}
      labels={L.calendar}
      readOnly={still}
      autoFocus
    />
  );
  return (
    <div data-mu-system="core" className={cn("mu-field-group mu-range", className)}>
      {label != null && (
        <FieldLabel htmlFor={fid} required={required}>
          {label}
        </FieldLabel>
      )}
      <div
        {...group(typeof title === "string" ? title : undefined, by)}
        data-mu-system="core"
        data-slot="field-group"
        data-size={size}
        ref={well}
        className="mu-fbox mu-range-box"
        // a press anywhere on the well (the dash, the padding) puts the caret in the start; a half and the key keep theirs
        onPointerDown={(e) => {
          if ((e.target as Element).closest("input, button, a")) return;
          e.preventDefault();
          focusBy(first.current);
        }}
      >
        {half("from", first)}
        <span className="mu-range-dash" aria-hidden="true">
          –
        </span>
        {half("to", last)}
        <DateLayer
          phone={phone}
          keyLabel={L.open}
          still={still}
          reason={held ? reason : undefined}
          anchor={well}
          name={title}
          open={shown}
          onOpenChange={setShown}
          offersLabel={L.offers}
          offers={list.map((o) => ({
            label: o.label,
            words: o.range ? spanWords(o.range.from, o.range.to) : undefined,
            why: o.range ? whyOff(o.range.from) || whyOff(o.range.to) : "",
            on: !!o.range && o.range.from === val?.from && o.range.to === val?.to,
            take: () => pick(o.range),
          }))}
        >
          {months}
        </DateLayer>
      </div>
      {note != null && <FieldHint id={`${fid}-hint`}>{note}</FieldHint>}
      {/* as the core field's: the line is there with words, or held empty when you pass error="" */}
      {!held && (said || error !== undefined) && <FieldError id={`${fid}-error`}>{said}</FieldError>}
      {name && !disabled && <input type="hidden" name={name} value={keyOf(val)} />}
    </div>
  );
});
