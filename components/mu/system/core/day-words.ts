"use client";
// @mu-release 1.0.0

/* ══ cottoncandy core: a day in words ═══════════════════════
   Installed once, at components/mu/system/core/day-words.ts. What the
   month grid, the date field and the date range field share, with no
   look of its own: a day written in the page's locale ("Dec 18, 2026"),
   a range written with what its two days share said once, a typed day
   read back (figures in the locale's order, a month by its name, "next
   fri", the signs for year, month and day), why typed words are no day,
   why a day can't be picked, and today as the reader's own clock has it.
   Every name of a month or a weekday comes from the locale; none is
   written here. */

import { useSyncExternalStore } from "react";
import {
  addDays,
  type Day,
  type DayOrder,
  dateOf,
  dayOf,
  monthName,
  parseDay,
  sameMonth,
  today,
  type Weekday,
  weekOf,
} from "./dates";
import { dayOrderOf, foldText, formatDate, formatNumber, weekStartOf } from "./format";

export type DateOptions = Parameters<typeof formatDate>[1];
const MD: DateOptions = { month: "short", day: "numeric" };
const MDY: DateOptions = { ...MD, year: "numeric" };
const D: DateOptions = { day: "numeric" };

/** A day as a field writes it ("Dec 18, 2026"), or with other parts of it. */
export const dayWords = (day: Day, at?: string, options: DateOptions = MDY) => formatDate(dateOf(day), options, at);

/** A day in a sentence or a cell, where one that is missing or can't be read is a dash: "Due —", never "Due ". */
export const daySaid = (day: Day, at?: string, options?: DateOptions) => dayWords(day, at, options) || "—";

/** Words with `{name}` marks filled in. */
export const fill = (words: string, marks: Record<string, string>) =>
  words.replace(/\{(\w+)\}/g, (all, k: string) => marks[k] ?? all);

/** A range in words, half by half, as the locale orders a date: what the two days share is written once ("Dec 12" and
 *  "18, 2026"; "12" and "18 Dec 2026"; "2026年12月12日" and "18日"). Without `year` no year is
 *  written ("Dec 28" and "Jan 4"). */
export function rangeWords(from: Day, to: Day, at?: string, year = true): [string, string] {
  const full = year ? MDY : MD;
  if (dayOf(from).slice(0, 4) !== dayOf(to).slice(0, 4)) return [dayWords(from, at, full), dayWords(to, at, full)];
  const part = sameMonth(from, to) ? D : MD;
  const order = dayOrderOf(at);
  if (order === "ymd") return [dayWords(from, at, full), dayWords(to, at, part)];
  if (order === "dmy") return [dayWords(from, at, part), dayWords(to, at, full)];
  // month first: the end leaves its month out when it is the start's
  const end = dayWords(to, at, full);
  const month = `${dayWords(to, at, { month: "short" })} `;
  return [dayWords(from, at, MD), part === D && end.startsWith(month) ? end.slice(month.length) : end];
}

const never = () => () => {};
/** Today: fixed by `now`, else the reader's own, known once the page is live (a server can't know it, so there and in
 *  the first paint it is `null`). */
export function useToday(now?: Date | number): Day | null {
  const live = useSyncExternalStore<Day | null>(
    never,
    () => today(),
    () => null,
  );
  return now != null ? today(now) : live;
}

export type ReadDayOptions = {
  at?: string;
  now?: Date | number;
  order?: DayOrder;
  /** The day "next fri" counts a week from; left out, the locale's. */
  weekStart?: Weekday;
  /** The words for a day near today, as a person types them in this language; `next` comes before a weekday's name. */
  words?: { today?: string; tomorrow?: string; yesterday?: string; next?: string };
};

/** A typed day, or null: all that the core's reader takes (figures in the locale's order, "today", "+3"); "next fri",
 *  that weekday of next week, by the start of its name in the locale; and a day as a field writes it: a month
 *  by its name in the locale with a day and, if given, a year ("Dec 18, 2026", "18 déc. 2026"), or figures with the
 *  signs for year, month and day ("2026年12月18日"). */
export function readDay(
  text: string,
  { at, now, order = dayOrderOf(at), weekStart = weekStartOf(at), words = {} }: ReadDayOptions = {},
): Day | null {
  const near = Object.fromEntries(Object.entries(words).map(([k, w]) => [k, foldText(w, at)]));
  const got = parseDay(foldText(text, at), { order, now, words: near });
  if (got) return got;
  const bits = foldText(text.replace(/(?<=\p{N}\s?)[年月日]/gu, " "), at)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean);
  const figures = bits.filter((b) => /^\d+$/.test(b));
  if (figures.length === bits.length) return bits.length > 1 ? parseDay(bits.join("-"), { order: "ymd", now }) : null;
  const [first = "", name] = bits;
  if (name && bits.length === 2 && first === (near.next ?? "next"))
    for (let i = 7; i < 14; i++) {
      const day = addDays(weekOf(today(now), weekStart), i);
      if (foldText(dayWords(day, at, { weekday: "long" }), at).startsWith(name)) return day;
    }
  // the month by its name: its short name, or three letters or more from the start of its long one
  const year = today(now).slice(0, 4);
  const month = Array.from({ length: 12 }, (_, i) => `${year}-${String(i + 1).padStart(2, "0")}-01`).findIndex((m) => {
    const long = foldText(monthName(m, "long", at), at);
    const short = foldText(monthName(m, "short", at), at).replace(/\.$/, "");
    return bits.some((b) => !/^\d/.test(b) && (b === short || b === long || (b.length > 2 && long.startsWith(b))));
  });
  if (month < 0 || !figures.length || figures.length > 2) return null;
  // the day is the figure a month can hold; the other, or one of four figures, is the year
  const [a = "", b] = figures;
  const [d, y] = b === undefined ? [a, year] : a.length > 2 || +a > 31 ? [b, a] : [a, b];
  return parseDay(`${y.length < 3 ? 2000 + +y : y}-${month + 1}-${d}`, { order: "ymd", now });
}

/** Why typed words are no day: figures that name a month and a day it doesn't have say so (`noDay`, with `{month}`,
 *  `{day}` and `{example}`); the rest are not a date (`unread`, with `{example}`). The example is written in words. */
export function whyNoDay(text: string, example: Day, L: { noDay: string; unread: string }, o: ReadDayOptions) {
  const n = text
    .trim()
    .split(/[\s./-]+/)
    .filter(Boolean)
    .map(Number);
  const order = o.order ?? dayOrderOf(o.at);
  const [m, d] = order === "dmy" ? [n[1], n[0]] : n.length === 3 && order === "ymd" ? [n[1], n[2]] : [n[0], n[1]];
  const marks = { example: dayWords(example, o.at) };
  return n.length > 1 && n.length < 4 && n.every(Number.isInteger) && m && d && m <= 12
    ? fill(L.noDay, {
        ...marks,
        month: monthName(`2026-${String(m).padStart(2, "0")}-01`, "long", o.at),
        day: formatNumber(d, { useGrouping: false }, o.at),
      })
    : fill(L.unread, marks);
}

/** The days a field or a month takes: from `min` to `max`, and none that `off` names (with its reason, or `true`). */
export type DayLimits = { min?: Day; max?: Day; off?: (day: Day) => string | boolean | undefined };

/** Why a day can't be picked, or "": before `min` (`tooEarly`, with `{day}`), after `max` (`tooLate`), or named by
 *  `off`, in its own words or `L.off`. */
export function whyDayOff(
  day: Day,
  { min, max, off }: DayLimits,
  L: { tooEarly: string; tooLate: string; off: string },
  at?: string,
) {
  if (min && day < min) return fill(L.tooEarly, { day: dayWords(min, at) });
  if (max && day > max) return fill(L.tooLate, { day: dayWords(max, at) });
  const why = off?.(day);
  return why ? (typeof why === "string" ? why : L.off) : "";
}
