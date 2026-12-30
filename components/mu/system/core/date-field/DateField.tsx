"use client";
// @mu-release 1.0.0

/* ══ Date field ════════════════════════════════════════════
   A day, typed or picked. Typing takes figures in the person's own order
   (12/18 where the month comes first, 18/12 where the day does, the year
   first where it does) or words ("today", "tomorrow", "next fri"), and
   what the field itself writes ("Dec 18, 2026"). While words are typed a
   line under the field says the day Enter takes, in words, before it is
   taken; Enter or leaving the field takes it and writes it out in words,
   which can't be read the wrong way round. Words that are no day stay as
   typed, and the line says what is wrong with an example.

   Its end keys: clear (only while there is a day) and the calendar. The
   calendar key hangs the month 6 under the field, at its start, with
   quick picks beside it (Today, Tomorrow, Next Monday, In a week, In a
   month), each with its date at the row's end; the pick under the
   pointer or the keys lights its day in the month, and a pick that
   lands on an off day is off and says why. On a phone it opens as a
   sheet from the bottom with the quick picks as chips. A pick takes the
   day and closes the layer; Escape closes it and keeps the day.

   It wears the core field's frame (label, hint, error, required, a held
   reason), and with a `name` its form sends the day as "2026-12-18". */

import "../tokens.css";
import "../field/Field"; // first, so the two end keys' gap (in date-field.css) comes after the field's own rules
import "../popover/Popover"; // and the layer's box after the popover's
import "../list/List"; // and the list, so a quick pick's date (in date-field.css) keeps its whole width
import "./date-field.css";
import {
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { Calendar, type CalendarLabels, type CalendarProps } from "../calendar/Calendar";
import { Chip } from "../chip/Chip";
import { addDays, addMonths, type Day, type DayOrder, today, type Weekday, weekdayOf } from "../dates";
import { type DateOptions, dayWords, fill, readDay, useToday, whyDayOff, whyNoDay } from "../day-words";
import { Field, type FieldProps } from "../field/Field";
import { useOpen, usePhone, useValue } from "../float";
import { dayOrderOf } from "../format";
import { CalendarDays, X } from "../icon/icons";
import { composing, focusBy, useLetGo } from "../input";
import { Key } from "../key/Key";
import { useWords } from "../language";
import { List, ListItem } from "../list/List";
import { useLocale } from "../locale";
import { Popover, type PopoverAnchor } from "../popover/Popover";
import { Sheet } from "../sheet/Sheet";

/* A day as the field writes it: in words ("22 Dec 2026"). Where the words are characters as wide as they are tall
   (2026年12月22日) they don't fit half a form beside the two keys, and the year comes first in any case, so it is the
   figures: 2026/12/22. */
const FIGURES = { year: "numeric", month: "2-digit", day: "2-digit" } as const;
const written = (day: Day, at?: string, format?: DateOptions) => {
  if (format) return dayWords(day, at, format);
  const words = dayWords(day, at);
  return /[\u3040-\u9fff\uac00-\ud7a3]/.test(words) ? dayWords(day, at, FIGURES) : words;
};

/** A quick pick: its words and the day it takes. */
export type DateOffer = { label: string; day: Day };

export type DateFieldLabels = {
  /** The calendar key's name, and the layer's when the field has no label. */
  open: string;
  clear: string;
  /** The line while words are typed, with `{day}`. */
  takes: string;
  /** Figures that name a month and a day it doesn't have, with `{month}`, `{day}` and `{example}`. */
  noDay: string;
  /** Words that are no day, with `{example}`. */
  unread: string;
  /** A day before `min`, or after `max`, with `{day}`. */
  tooEarly: string;
  tooLate: string;
  /** The quick picks' list, named for a screen reader. */
  offers: string;
  today: string;
  tomorrow: string;
  nextMonday: string;
  inAWeek: string;
  inAMonth: string;
  /** The word typed before a weekday's name ("next fri"); `today` and `tomorrow` above are read as typed too. */
  next: string;
  /** Why a day can't be picked, when `off` gives no words. */
  off: string;
  /** What an empty field shows, by the locale's order. */
  placeholder: Record<DayOrder, string>;
  /** The month's own words. */
  calendar: Partial<CalendarLabels>;
};

export const DATE_LABELS: DateFieldLabels = {
  open: "Open calendar",
  clear: "Clear",
  takes: "Enter takes {day}.",
  noDay: "There's no {month} {day}. Try {example}.",
  unread: "That isn't a date. Try {example}.",
  tooEarly: "Pick {day} or later.",
  tooLate: "Pick {day} or earlier.",
  offers: "Quick picks",
  today: "Today",
  tomorrow: "Tomorrow",
  nextMonday: "Next Monday",
  inAWeek: "In a week",
  inAMonth: "In a month",
  next: "next",
  off: "That day can't be picked.",
  placeholder: { mdy: "mm/dd/yyyy", dmy: "dd/mm/yyyy", ymd: "yyyy/mm/dd" },
  calendar: {},
};

/** A quick pick as the layer draws it: its words, what it takes in words, why it is off (or ""), whether it is the
 *  field's value, and what a press does; `light` is told when the pointer or the keys are on it, and when they leave. */
export type LayerOffer = {
  label: string;
  words?: string;
  why: string;
  on: boolean;
  take: () => void;
  light?: (on: boolean) => void;
};

/** The layer a date field opens from its calendar key: the core popover 6 under the well, at its start, with the
 *  quick picks as a list beside the month; on a phone the core sheet from the bottom, with the quick picks that can
 *  be taken as chips over it (`chipWords` adds what each takes). `anchor` reads the well. */
export function DateLayer({
  phone,
  keyLabel,
  still,
  reason,
  anchor,
  name,
  open,
  onOpenChange,
  offers,
  offersLabel,
  chipWords,
  children,
}: {
  phone: boolean;
  keyLabel: string;
  /** The field is off or read-only: the key is off, and with `reason` says why. */
  still: boolean;
  reason?: string;
  anchor: PopoverAnchor | undefined;
  name: ReactNode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  offers: LayerOffer[];
  offersLabel: string;
  chipWords?: boolean;
  children: ReactNode;
}) {
  const trigger = (
    <Key
      size={24}
      intent="ghost"
      data-slot="date-key"
      className="mu-date-key"
      icon={<CalendarDays />}
      label={keyLabel}
      disabled={still}
      reason={reason}
    />
  );
  const free = offers.filter((o) => !o.why);
  return phone ? (
    <Sheet side="bottom" title={name} trigger={trigger} open={open && !still} onOpenChange={onOpenChange}>
      {free.length > 0 && (
        <div className="mu-date-chips">
          {free.map((o) => (
            <Chip key={o.label} pressed={o.on} onPressedChange={o.take}>
              {o.label}
              {chipWords && <span className="mu-date-chip-day"> · {o.words}</span>}
            </Chip>
          ))}
        </div>
      )}
      {children}
    </Sheet>
  ) : (
    <Popover
      trigger={trigger}
      anchor={anchor}
      aria-label={typeof name === "string" ? name : undefined}
      side="bottom"
      align="start"
      open={open && !still}
      onOpenChange={onOpenChange}
      className="mu-date-pop"
    >
      {offers.length > 0 && (
        <List label={offersLabel} className="mu-date-offers" typeahead={false}>
          {offers.map((o) => (
            <ListItem
              key={o.label}
              size={32}
              current={o.on}
              end={o.why ? undefined : o.words}
              sub={o.why ? o.words : undefined}
              disabled={!!o.why}
              reason={o.why || undefined}
              onClick={o.take}
              onPointerEnter={() => o.light?.(true)}
              onPointerLeave={() => o.light?.(false)}
              onFocus={() => o.light?.(true)}
              onBlur={() => o.light?.(false)}
            >
              {o.label}
            </ListItem>
          ))}
        </List>
      )}
      {children}
    </Popover>
  );
}

export type DateFieldProps = Omit<
  FieldProps,
  "value" | "defaultValue" | "onChange" | "type" | "end" | "onCommit" | "onRevert" | "validate" | "count" | "valid"
> & {
  /** The day, when you hold it (with onValueChange); `null` is none. */
  value?: Day | null;
  defaultValue?: Day | null;
  /** Told the day taken (typed and entered, picked, a quick pick), or `null` when it is cleared. */
  onValueChange?: (day: Day | null) => void;
  /** The first and the last day it takes. */
  min?: Day;
  max?: Day;
  /** A day it won't take: why, in words (or `true`). */
  off?: CalendarProps["off"];
  /** A day with something on it: a dot in the month. */
  dots?: CalendarProps["dots"];
  /** The quick picks; left out, Today, Tomorrow, Next Monday, In a week and In a month. `false` for none. */
  offers?: DateOffer[] | false;
  /** The week's first day, 0 Sunday … 6 Saturday; left out, the locale's. */
  weekStart?: Weekday;
  /** "Today", fixed (the server and the browser alike); left out, the reader's own. */
  now?: Date | number;
  /** How the day reads in the field ("Wed, Jan 20"); left out, "Dec 22, 2026" as the locale writes it. */
  format?: DateOptions;
  /** Its words' locale; left out, the app's. */
  locale?: string;
  /** The layer, when you hold it (with onOpenChange). */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<DateFieldLabels>;
};

export const DateField = forwardRef<HTMLInputElement, DateFieldProps>(function DateField(
  {
    value,
    defaultValue,
    onValueChange,
    min,
    max,
    off,
    dots,
    offers,
    weekStart,
    now,
    format,
    locale,
    open,
    defaultOpen,
    onOpenChange,
    labels,
    name,
    hint,
    error,
    className,
    placeholder,
    onKeyDown,
    onBlur,
    ...rest
  },
  ref,
) {
  const L = useWords("core-date-field", DATE_LABELS, labels);
  const at = useLocale(locale);
  const order = dayOrderOf(at);
  const phone = usePhone();
  const [day, set] = useValue<Day | null>(value, defaultValue ?? null, onValueChange);
  const [shown, setShown] = useOpen(open, defaultOpen, onOpenChange);
  // the words while they are typed; untouched, the field writes the day out
  const [typed, setTyped] = useState<string | null>(null);
  const [wrong, setWrong] = useState("");
  const [lit, setLit] = useState<Day | null>(null);
  const own = useRef<HTMLInputElement>(null);
  // words that are no day keep the form from sending the old one
  useEffect(() => own.current?.setCustomValidity(wrong), [wrong]);
  // a day set from outside, or the form reset, is what the field shows: the words and why they were refused go
  const sent = useLetGo(own, day ?? "", (reset) => {
    setTyped(null);
    setWrong("");
    if (reset && value === undefined && day !== (defaultValue ?? null)) set(defaultValue ?? null);
  });
  const setDay = (next: Day | null) => {
    sent(next ?? "");
    set(next);
  };
  useImperativeHandle(ref, () => own.current as HTMLInputElement);
  // the well the layer hangs under: the field's own group, known once the field is drawn
  const [well, setWell] = useState<Element | null>(null);
  const input = useCallback((el: HTMLInputElement | null) => {
    own.current = el;
    setWell(el?.parentElement ?? null);
  }, []);
  // today, for the quick picks: fixed by `now`, else known once the page is live
  const base = useToday(now);

  const held = !!(rest.disabled && rest.reason);
  const still = !!rest.disabled || !!rest.readOnly;
  const reading = { at, now, order, weekStart, words: L };
  const whyOff = (d: Day) => whyDayOff(d, { min, max, off }, L, at);
  const got = typed?.trim() ? readDay(typed, reading) : null;
  // Enter, or leaving: the typed words become the day, or stay as typed and say what is wrong
  const take = () => {
    if (typed === null) return;
    const t = typed.trim();
    const why = !t ? "" : !got ? whyNoDay(t, day ?? base ?? today(now), L, reading) : whyOff(got);
    setWrong(why);
    if (why) return;
    setTyped(null);
    if (got !== day) setDay(got);
  };
  const pick = (d: Day | null) => {
    setTyped(null);
    setWrong("");
    setDay(d);
    setShown(false);
  };
  const said = error || wrong;
  const preview =
    !said && got && typed !== null
      ? fill(L.takes, { day: dayWords(got, at, { weekday: "short", month: "short", day: "numeric", year: "numeric" }) })
      : undefined;
  const line = said ? undefined : (preview ?? hint);

  const list: DateOffer[] =
    offers === false || !base
      ? []
      : (offers ?? [
          { label: L.today, day: base },
          { label: L.tomorrow, day: addDays(base, 1) },
          { label: L.nextMonday, day: addDays(base, ((8 - weekdayOf(base)) % 7) + (weekdayOf(base) === 1 ? 7 : 0)) },
          { label: L.inAWeek, day: addDays(base, 7) },
          { label: L.inAMonth, day: addMonths(base, 1) },
        ]);
  const title = typeof rest.label === "string" ? rest.label : (rest["aria-label"] ?? L.open);
  const month = (
    <Calendar
      value={day}
      onValueChange={pick}
      min={min}
      max={max}
      off={off}
      dots={dots}
      weekStart={weekStart}
      now={now}
      lit={lit}
      locale={at}
      labels={L.calendar}
      readOnly={still}
      autoFocus
    />
  );
  return (
    <>
      <Field
        autoComplete="off"
        spellCheck={false}
        {...rest}
        ref={input}
        data-mu-system="core"
        className={cn("mu-date", className)}
        placeholder={placeholder ?? L.placeholder[order]}
        value={typed ?? (day ? written(day, at, format) : "")}
        hint={line}
        // its error's line takes no room until it speaks, unless you keep one yourself (`error=""`)
        data-line={error === "" ? undefined : "none"}
        error={said || (line != null ? undefined : "")}
        onChange={(e) => {
          setTyped(e.target.value);
          setWrong("");
        }}
        onBlur={(e) => {
          onBlur?.(e);
          take();
        }}
        onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
          onKeyDown?.(e);
          if (composing(e) || e.defaultPrevented) return;
          // Alt and the down arrow open the month, as a native date field's do
          if (e.key === "ArrowDown" && e.altKey && !still) {
            e.preventDefault();
            setShown(true);
          }
        }}
        onCommit={take}
        onRevert={
          typed !== null
            ? () => {
                setTyped(null);
                setWrong("");
              }
            : undefined
        }
        end={
          <>
            {day && typed === null && !still && (
              <Key
                size={24}
                intent="ghost"
                data-slot="date-key"
                className="mu-date-key"
                icon={<X />}
                label={L.clear}
                onClick={() => {
                  setDay(null);
                  focusBy(own.current);
                }}
              />
            )}
            <DateLayer
              phone={phone}
              keyLabel={L.open}
              still={still}
              reason={held ? rest.reason : undefined}
              anchor={well ?? undefined}
              name={title}
              open={shown}
              onOpenChange={(o) => {
                setShown(o);
                if (!o) setLit(null);
              }}
              offersLabel={L.offers}
              chipWords
              offers={list.map((o) => ({
                label: o.label,
                words: dayWords(o.day, at, { month: "short", day: "numeric" }),
                why: whyOff(o.day),
                on: o.day === day,
                take: () => pick(o.day),
                light: (on) => setLit(on ? o.day : null),
              }))}
            >
              {month}
            </DateLayer>
          </>
        }
      />
      {name && !rest.disabled && <input type="hidden" name={name} value={day ?? ""} />}
    </>
  );
});
