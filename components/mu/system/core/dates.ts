// @mu-release 1.0.0

/* ══ cottoncandy core: days and times ══════════════════════
   Installed once, at components/mu/system/core/dates.ts. Every part that
   works in days (a month grid, a date field, a calendar, a timeline, a
   date rule) counts them here, the same way. A day is the text
   "YYYY-MM-DD" and a time of day "HH:MM" (24 hours): plain JSON a host
   stores, sends and compares as text. Day math runs on the calendar, never
   on a clock, so a day that gains or loses an hour (a clock change) is one
   day like any other. Names of months and weekdays are written through
   core/format.ts, in the page's locale; the week's first day and a typed
   day's order default to the page's locale too (core/format.ts). A day
   that is missing or can't be read (null, "", "soon") never throws:
   core/format.ts writes it as no words, and a day counted from it is "". */

import { dayOrderOf, formatDate, plainDigits, weekStartOf } from "./format";

/** A calendar day: "2026-12-11". */
export type Day = string;
/** A time of day, 24 hours: "09:30". */
export type Time = string;
/** 0 Sunday … 6 Saturday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const DAY_RE = /^(\d{4})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const MS = 86_400_000;
const pad = (n: number, w = 2) => String(n).padStart(w, "0");
const dayIs = (y: number, m: number, d: number): Day =>
  Number.isNaN(y + m + d) ? "" : `${pad(y, 4)}-${pad(m)}-${pad(d)}`;
// a day's year, month (1 to 12) and date as numbers, a time after it left alone, a month alone ("2026-12") its first;
// none of them is a number for no day
const partsOf = (day: Day | null | undefined) =>
  (DAY_RE.exec(`${day}-01`.slice(0, 10)) ?? [0, "?", "?", "?"]).slice(1).map(Number) as [number, number, number];
// a day as whole days since 1970-01-01, on the calendar (no clock, so no clock change)
const serial = (day: Day | null | undefined) => {
  const [y, m, d] = partsOf(day);
  return Date.UTC(y, m - 1, d) / MS;
};
const fromSerial = (n: number): Day => {
  const d = new Date(n * MS);
  return dayIs(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
};

/** A real day of the calendar ("2026-02-30" is not). */
export const isDay = (text: unknown): text is Day =>
  typeof text === "string" && DAY_RE.test(text) && fromSerial(serial(text)) === text;

/** The day a moment falls on, where the reader is: a Date, ms since the epoch, or a day with a time ("…T14:00"); ""
 *  for none. */
export function dayOf(when: Date | number | string | null | undefined): Day {
  if (typeof when === "string") return when.slice(0, 10);
  const d = new Date(when ?? Number.NaN);
  return dayIs(d.getFullYear(), d.getMonth() + 1, d.getDate());
}

/** Today, where the reader is; `now` to fix it (the server and the browser alike, so hydration agrees). */
export const today = (now: Date | number = Date.now()) => dayOf(now);

/** A day as a Date at its local noon, for core/format.ts to write: noon never falls in a clock change. No day is an
 *  invalid Date, which core/format.ts writes as "". */
export const dateOf = (day: Day | null | undefined) => {
  const [y, m, d] = partsOf(day);
  return new Date(y, m - 1, d, 12);
};

export const addDays = (day: Day, n: number) => fromSerial(serial(day) + n);
/** Whole days from `a` to `b`: 1 from today to tomorrow, -1 back. */
export const daysBetween = (a: Day, b: Day) => serial(b) - serial(a);
/** Weeks, or months that keep the day where the month has it (Jan 31 + 1 month is Feb 28, or 29). */
export const addWeeks = (day: Day, n: number) => addDays(day, n * 7);
export function addMonths(day: Day, n: number): Day {
  const [y, m, d] = partsOf(day);
  const at = y * 12 + (m - 1) + n;
  const year = Math.floor(at / 12);
  const month = at - year * 12 + 1;
  return dayIs(year, month, Math.min(d, daysInMonth(year, month)));
}
/** Days in a month (1 to 12). */
export const daysInMonth = (year: number, month: number) => new Date(Date.UTC(year, month, 0)).getUTCDate();

// 1970-01-01 was a Thursday
export const weekdayOf = (day: Day) => ((((serial(day) + 4) % 7) + 7) % 7) as Weekday;
/** The first day of its week, the week starting on `weekStart` (Sunday, as the default locale's, left out). */
export const weekOf = (day: Day, weekStart: Weekday = weekStartOf()) =>
  addDays(day, -((weekdayOf(day) - weekStart + 7) % 7));
export const monthOf = (day: Day): Day => {
  const [y, m] = partsOf(day);
  return dayIs(y, m, 1);
};
export const sameMonth = (a: Day, b: Day) => monthOf(a) === monthOf(b);
/** Inside a range, both ends counted; an end left out is open. */
export const inSpan = (day: Day, from?: Day, to?: Day) => (!from || day >= from) && (!to || day <= to);
export const clampDay = (day: Day, min?: Day, max?: Day): Day =>
  min && day < min ? min : max && day > max ? max : day;

/** The month's weeks for a grid: whole weeks from the one the month starts in, each seven days; `fill` pads to six
 *  rows, so a grid never changes height between months. Days outside the month are in it, for the host to quiet. */
export function monthRows(month: Day, weekStart: Weekday = weekStartOf(), fill = true): Day[][] {
  const first = weekOf(monthOf(month), weekStart);
  const [y, m] = partsOf(month);
  const count = fill ? 6 : Math.ceil((daysBetween(first, monthOf(month)) + daysInMonth(y, m)) / 7);
  return Array.from({ length: count }, (_, w) => Array.from({ length: 7 }, (_, i) => addDays(first, w * 7 + i)));
}

/** The week's number by the international rule: weeks start on Monday; week 1 holds the year's first Thursday. */
export function weekNumber(day: Day) {
  const thursday = addDays(day, 3 - ((weekdayOf(day) + 6) % 7));
  return Math.floor(daysBetween(`${thursday.slice(0, 4)}-01-01`, thursday) / 7) + 1;
}

/** The seven weekday names in the page's locale, from `weekStart`: "Sun" … or "S" … (`narrow`). */
export const weekdayNames = (
  weekStart: Weekday = weekStartOf(),
  style: "long" | "short" | "narrow" = "short",
  at?: string,
) =>
  Array.from({ length: 7 }, (_, i) => formatDate(dateOf(addDays("2026-01-04", weekStart + i)), { weekday: style }, at));
/** A month's name in the page's locale: "December", or "Dec" (`short`). */
export const monthName = (month: Day, style: "long" | "short" = "long", at?: string) =>
  formatDate(dateOf(monthOf(month)), { month: style }, at);

export type DayOrder = "mdy" | "dmy" | "ymd";
export type ParseDayOptions = {
  /** How a typed "4/5/2026" reads: month first, day first, or year first; left out, the page locale's way. */
  order?: DayOrder;
  /** "Today" for the words below and for a year left out. */
  now?: Date | number;
  /** The words that name a day near today, lowercase. */
  words?: { today?: string; tomorrow?: string; yesterday?: string };
};

/** A typed day, or null: "2026-12-11"; "12/11/2026", "12.11.26" in `order`; two figures ("12-11") are the month and
 *  day in that order, this year's; "today", "tomorrow", "yesterday"; "+3" or "-2" days from today. Never guesses past
 *  a real calendar day. */
export function parseDay(text: string, { order = dayOrderOf(), now, words = {} }: ParseDayOptions = {}): Day | null {
  const t = text.trim().toLowerCase();
  const base = today(now);
  const near = { [words.today ?? "today"]: 0, [words.tomorrow ?? "tomorrow"]: 1, [words.yesterday ?? "yesterday"]: -1 };
  if (Object.hasOwn(near, t)) return addDays(base, near[t] ?? 0);
  const step = /^([+-])\s*(\d{1,4})$/.exec(t);
  if (step) return addDays(base, (step[1] === "-" ? -1 : 1) * Number(step[2]));
  const bits = t.split(/[\s./-]+/).filter(Boolean);
  if (bits.length < 2 || bits.length > 3 || bits.some((b) => !/^(\d\d?|\d{4})$/.test(b))) return null;
  const first = bits[0]?.length === 4 ? "ymd" : order;
  const n = bits.map(Number);
  // two figures are a month and a day (in the order's own sequence), never a year
  const [y, m, d] =
    n.length === 2
      ? first === "dmy"
        ? [undefined, n[1], n[0]]
        : [undefined, n[0], n[1]]
      : first === "ymd"
        ? n
        : first === "dmy"
          ? [n[2], n[1], n[0]]
          : [n[2], n[0], n[1]];
  const year = y === undefined ? +base.slice(0, 4) : y < 100 ? 2000 + y : y;
  const day = dayIs(year, m ?? 0, d ?? 0);
  return isDay(day) ? day : null;
}

/** A typed time, or null, as "HH:MM": "14:30", "2:30 pm", "2pm", "1430", "9" (9:00). A 12-hour time needs its "am" or
 *  "pm" (the words in `marks`, lowercase); without one, the hour reads on 24. */
export function parseTime(text: string, marks: { am: string; pm: string } = { am: "am", pm: "pm" }): Time | null {
  let t = plainDigits(text).trim().toLowerCase().replace(/\./g, "");
  let half = 0;
  for (const [mark, add] of [
    [marks.am, 0],
    [marks.pm, 12],
  ] as const)
    if (mark && t.endsWith(mark) && /[\d\s]$/.test(t.slice(0, -mark.length))) {
      t = t.slice(0, -mark.length).trim();
      half = add || -1;
    }
  const m = /^(\d{1,2})(?:[:h ]?(\d{2}))?$/.exec(t);
  if (!m) return null;
  let h = Number(m[1]);
  const min = +(m[2] ?? 0);
  if (half) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (half > 0 ? 12 : 0);
  }
  return h < 24 && min < 60 ? `${pad(h)}:${pad(min)}` : null;
}
/** Minutes since midnight, and back. */
export const minutesOf = (time: Time) => (time ? +time.slice(0, 2) * 60 + +time.slice(3, 5) : Number.NaN);
export const timeOf = (minutes: number): Time => {
  if (Number.isNaN(minutes)) return "";
  const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
};

/** Things side by side where their times cross (a day's entries): each gets its `column` of `columns` in its group of
 *  crossing things. `start` and `finish` compare as given ("2026-12-11T09:00", or numbers); a finish is open, so one
 *  that ends at 10:00 and one that starts at 10:00 never share a group. Longer first, so a long one stays left. */
export function packSpans<T extends { id: string; start: string | number; finish: string | number }>(
  items: readonly T[],
) {
  const out = new Map<string, { column: number; columns: number }>();
  const sorted = [...items].sort((a, b) =>
    a.start < b.start ? -1 : a.start > b.start ? 1 : a.finish > b.finish ? -1 : 1,
  );
  let group: { id: string; column: number }[] = [];
  let ends: (string | number)[] = [];
  let reach: string | number = "";
  const close = () => {
    for (const g of group) out.set(g.id, { column: g.column, columns: ends.length });
    group = [];
    ends = [];
  };
  for (const it of sorted) {
    if (group.length && it.start >= reach) close();
    let column = ends.findIndex((end) => end <= it.start);
    if (column < 0) column = ends.length;
    ends[column] = it.finish;
    group.push({ id: it.id, column });
    if (group.length === 1 || it.finish > reach) reach = it.finish;
  }
  close();
  return out;
}

/** Waits that do not hold: each thing that starts on or before the last day of one it waits for (`after`). `days` is
 *  how many of its days fall on or before that last day. Pure: nothing moves; the host draws it and says it. */
export function brokenLinks(
  bars: readonly { id: string; start: Day; finish: Day; after?: readonly string[] }[],
): { from: string; to: string; days: number }[] {
  const by = new Map(bars.map((b) => [b.id, b]));
  const out: { from: string; to: string; days: number }[] = [];
  for (const b of bars)
    for (const id of b.after ?? []) {
      const a = by.get(id);
      if (a && b.start <= a.finish) out.push({ from: a.id, to: b.id, days: daysBetween(b.start, a.finish) + 1 });
    }
  return out;
}
