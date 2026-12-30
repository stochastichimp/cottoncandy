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
  addMonths,
  type Day,
  type DayOrder,
  dateOf,
  dayOf,
  parseDay,
  sameMonth,
  today,
  type Weekday,
  weekOf,
} from "./dates";
import { dayOrderOf, foldText, formatDate, formatNumber, ourYears, plainDigits, weekStartOf, wordKey } from "./format";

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

// a month's name, from its number
const monthOf = (month: number, at?: string, style: "long" | "short" = "long") =>
  dayWords(addMonths("2026-01-01", month - 1), at, { month: style });

export type ReadDayOptions = {
  at?: string;
  now?: Date | number;
  order?: DayOrder;
  /** The day "next fri" counts a week from; left out, the locale's. */
  weekStart?: Weekday;
  /** The words for a day near today, as a person types them in this language; `next` comes before a weekday's name. */
  words?: { today?: string; tomorrow?: string; yesterday?: string; next?: string };
};

/** A typed day, or null: all that the core's reader takes (figures in the locale's order and in any script's own,
 *  "today", "+3"); "next fri", that weekday of next week, by the start of its name in the locale; and a day as a field
 *  writes it: a month by its name in the locale with a day and, if given, a year ("Dec 18, 2026", "18 déc. 2026"), or
 *  figures with the signs for year, month and day ("2026年12月18日"). Figures that are no day in that order are none:
 *  they are never read in another one. */
export function readDay(
  typed: string,
  { at, now, order = dayOrderOf(at), weekStart = weekStartOf(at), words = {} }: ReadDayOptions = {},
): Day | null {
  const text = ourYears(plainDigits(typed).trim(), at);
  const near = Object.fromEntries(Object.entries(words).map(([k, w]) => [k, foldText(w, at)]));
  const got = parseDay(foldText(text, at), { order, now, words: near });
  if (got) return got;
  const split = (words: string) => wordKey(words, at).match(/[\p{L}\p{M}\p{N}]+/gu) ?? [];
  const named = (words: string) => split(words).join(" ");
  const signed = text.replace(/(?<=\d\s?)[年月日]/gu, " ");
  const bits = split(signed);
  const figures = bits.filter((b) => /^\d+$/.test(b));
  const said = bits.filter((b) => !/^\d/.test(b));
  const from = today(now);
  const week = Array.from({ length: 7 }, (_, i) => addDays(weekOf(from, weekStart), i + 7));
  const daysOf = (weekday: "long" | "short") => week.map((day) => named(dayWords(day, at, { weekday })));
  const [first, name] = bits;
  if (name && !bits[2] && first === named(words.next ?? "next")) {
    const next = week[daysOf("long").findIndex((day) => day.startsWith(name))];
    if (next) return next;
  }
  // figures alone, or beside months a language counts ("tháng 12"): in the order the rest are read in, never another
  if (!said.length || /\d/.test(named(monthOf(1, at))))
    return parseDay(figures.join("-"), { order: signed === text ? order : "ymd", now });
  // the month by its name, whole or three letters or more from the start of its long one; a name that is a weekday's
  // too ("mar", a Spanish Tuesday) counts last, and two that fit as well ("jui") are none
  const days = daysOf("short");
  const fits = Array.from({ length: 12 }, (_, i) => {
    const long = named(monthOf(i + 1, at));
    const whole = [long, named(monthOf(i + 1, at, "short"))];
    return Math.max(
      ...said.map((b) => (whole.includes(b) ? 2 : b[2] && long.startsWith(b) ? 1 : 0) * (days.includes(b) ? 1 : 3)),
    );
  });
  const best = Math.max(...fits);
  const month = 1 + fits.indexOf(best);
  if (!best || fits.includes(best, month) || figures.length > 2) return null;
  // the day is the first figure, but after a year of four
  const [a = "", b = from.slice(0, 4)] = figures;
  return parseDay((a[2] ? [a, month, b] : [b, month, a]).join("-"), { order: "ymd", now });
}

/** Why typed words are no day: figures that name a month and a day it doesn't have say so (`noDay`, with `{month}`,
 *  `{day}` and `{example}`); the rest are not a date (`unread`, with `{example}`). The example is written in words. */
export function whyNoDay(text: string, example: Day, L: { noDay: string; unread: string }, o: ReadDayOptions) {
  const typed = plainDigits(text).trim();
  const [a = 0, b = 0, c] = /^\d+([\s./-]+\d+){1,2}$/.test(typed) ? typed.split(/\D+/).map(Number) : [];
  const order = o.order ?? dayOrderOf(o.at);
  const [m, d] = order === "dmy" ? [b, a] : order === "ymd" && c ? [b, c] : [a, b];
  const real = m && d && m <= 12;
  return fill(real ? L.noDay : L.unread, {
    example: dayWords(example, o.at),
    month: real ? monthOf(m, o.at) : "",
    day: formatNumber(d, { useGrouping: false }, o.at),
  });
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
  return why === true ? L.off : why || "";
}
