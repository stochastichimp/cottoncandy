// @mu-release 1.0.0

/* ══ cottoncandy core: rules that pick rows ════════════════
   Installed once, at components/mu/system/core/filter.ts. One shape for
   "which rows": a group of rules, { match: "all" | "any", rules: [{ field,
   op, value }] }, with groups allowed inside. It is plain JSON, so a host
   stores it, puts it in an address or sends it to its server as it is.
   No part ever filters: a filter bar, a typed query and a rule builder edit
   the group; the host passes its rows through applyRule (or sends the group
   to its server) and hands the view what is left. Text matches with case
   and accents set aside; a rule not yet filled in picks every row. */

import { addDays, addMonths, addWeeks, type Day, dateOf, dayOf, inSpan, isDay, parseDay, today } from "./dates";
import { foldText, formatDate, formatNumber, type Plural, plural } from "./format";

export type FilterKind = "text" | "number" | "date" | "choice" | "choices" | "flag";
export type FilterOp =
  | "has"
  | "hasNot"
  | "is"
  | "isNot"
  | "starts"
  | "ends"
  | "empty"
  | "filled"
  | "under"
  | "over"
  | "atMost"
  | "atLeast"
  | "inRange"
  | "on"
  | "before"
  | "after"
  | "inLast"
  | "inNext"
  | "anyOf"
  | "allOf"
  | "noneOf";
export type FilterField<R = unknown> = {
  id: string;
  label: string;
  kind: FilterKind;
  /** A choice's values and their words. */
  options?: readonly { value: string; label: string }[];
  /** Where the row holds it; left out, row[id]. */
  read?: (row: R) => unknown;
};
export type FilterRule = { field: string; op: FilterOp; value?: unknown };
export type FilterGroup = { match: "all" | "any"; rules: readonly (FilterRule | FilterGroup)[] };
export type FilterSpan = { n: number; unit: "day" | "week" | "month" };
/** A range, for numbers and days alike: either end left out (or null) is open, never both. */
export type FilterRange<T = number | Day> = { from?: T | null; to?: T | null };

const OPS: Record<FilterKind, readonly FilterOp[]> = {
  text: ["has", "hasNot", "is", "isNot", "starts", "ends", "empty", "filled"],
  number: ["is", "isNot", "under", "over", "atMost", "atLeast", "inRange", "empty", "filled"],
  date: ["on", "before", "after", "inRange", "inLast", "inNext", "empty", "filled"],
  choice: ["anyOf", "noneOf", "empty", "filled"],
  choices: ["anyOf", "allOf", "noneOf", "empty", "filled"],
  flag: ["is"],
};
/** A kind's operators, in the order a menu lists them. */
export const opsFor = (kind: FilterKind) => OPS[kind];
const NEEDS_NO_VALUE = new Set<FilterOp>(["empty", "filled"]);

export const isGroup = (r: FilterRule | FilterGroup): r is FilterGroup => "match" in r;
const blank = (v: unknown) =>
  v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length) || Number.isNaN(v);
/** Text with case and accents set aside, so "Zoë" matches "zoe": the core's one fold (core/format.ts foldText). */
export const fold = (v: unknown) => foldText(v);
const num = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : Number.NaN);
const dayIn = (v: unknown): Day | null =>
  v instanceof Date || typeof v === "number"
    ? dayOf(v)
    : typeof v === "string" && isDay(v.slice(0, 10))
      ? v.slice(0, 10)
      : null;
const list = (v: unknown) => (Array.isArray(v) ? v.map(String) : blank(v) ? [] : [String(v)]);
function readOf<R>(row: R, f: FilterField<R>) {
  return f.read ? f.read(row) : (row as Record<string, unknown> | null)?.[f.id];
}
const shift = (day: Day, { n, unit }: FilterSpan, sign: 1 | -1) =>
  unit === "month" ? addMonths(day, sign * n) : unit === "week" ? addWeeks(day, sign * n) : addDays(day, sign * n);
// "the last 7 days" is 7 days with today among them (today and the 6 before), as "the next 7 days" is today and the 6 after
const lastSpan = (now: Day, s: FilterSpan) => addDays(shift(now, s, -1), 1);
const nextSpan = (now: Day, s: FilterSpan) => addDays(shift(now, s, 1), -1);
// a flag's value, from a boolean, or the text or figure a host stores ("false" is no)
const truth = (v: unknown) => (typeof v === "string" ? /^(true|yes|1)$/i.test(v.trim()) : Boolean(v));
// a range's two ends, either of which may be open (left out)
const endsOf = (v: unknown) => {
  const r = (v ?? {}) as FilterRange<unknown>;
  return [r.from, r.to] as const;
};
const gap = (x: unknown) => x === undefined || x === null || x === "" || Number.isNaN(x);
// a value fit for its field: a day for a date, a number for a number
const fits = (f: FilterField, x: unknown) =>
  f.kind === "date" ? dayIn(x) !== null : f.kind === "number" ? !Number.isNaN(num(x)) : true;

/** A rule is whole once it has what its operator needs; a rule that isn't picks every row and is not counted. */
export function ruleReady(rule: FilterRule, fields: readonly FilterField[]) {
  const f = fields.find((x) => x.id === rule.field);
  if (!f || !OPS[f.kind].includes(rule.op)) return false;
  if (NEEDS_NO_VALUE.has(rule.op)) return true;
  const v = rule.value;
  if (rule.op === "inRange") {
    if (!v || typeof v !== "object" || Array.isArray(v)) return false;
    const ends = endsOf(v).filter((x) => !gap(x));
    return ends.length > 0 && ends.every((x) => fits(f, x));
  }
  if (rule.op === "inLast" || rule.op === "inNext") {
    const n = (v as FilterSpan | undefined)?.n;
    return Number.isInteger(n) && (n as number) > 0;
  }
  if (f.kind === "flag") return typeof v === "boolean";
  return !blank(v) && (f.kind === "date" || f.kind === "number" ? fits(f, v) : true);
}

function test<R>(row: R, rule: FilterRule, f: FilterField<R>, now: Day): boolean {
  const got = readOf(row, f);
  const { op, value } = rule;
  if (op === "empty") return blank(got);
  if (op === "filled") return !blank(got);
  switch (f.kind) {
    case "text": {
      const a = fold(got);
      const b = fold(value);
      return op === "has"
        ? a.includes(b)
        : op === "hasNot"
          ? !a.includes(b)
          : op === "is"
            ? a === b
            : op === "isNot"
              ? a !== b
              : op === "starts"
                ? a.startsWith(b)
                : a.endsWith(b);
    }
    case "number": {
      const a = num(got);
      if (op === "isNot") return a !== num(value);
      if (Number.isNaN(a)) return false;
      if (op === "inRange") {
        const [lo, hi] = endsOf(value).map((x) => (gap(x) ? Number.NaN : num(x)));
        return (
          (Number.isNaN(lo as number) || a >= (lo as number)) && (Number.isNaN(hi as number) || a <= (hi as number))
        );
      }
      const b = num(value);
      return op === "is" ? a === b : op === "under" ? a < b : op === "over" ? a > b : op === "atMost" ? a <= b : a >= b;
    }
    case "date": {
      const a = dayIn(got);
      if (!a) return false;
      if (op === "inRange") {
        const [from, to] = endsOf(value).map((x) => (gap(x) ? undefined : (dayIn(x) ?? undefined)));
        return inSpan(a, from, to);
      }
      if (op === "inLast") return inSpan(a, lastSpan(now, value as FilterSpan), now);
      if (op === "inNext") return inSpan(a, now, nextSpan(now, value as FilterSpan));
      const b = dayIn(value);
      if (!b) return false;
      return op === "on" ? a === b : op === "before" ? a < b : a > b;
    }
    case "choice":
    case "choices": {
      const have = list(got);
      const want = list(value);
      return op === "anyOf"
        ? want.some((w) => have.includes(w))
        : op === "allOf"
          ? want.every((w) => have.includes(w))
          : !want.some((w) => have.includes(w));
    }
    default:
      return truth(got) === value;
  }
}

export type FilterOptions = { now?: Date | number };

/** Whether one row passes the group. */
export function testRule<R>(
  row: R,
  group: FilterGroup,
  fields: readonly FilterField<R>[],
  { now }: FilterOptions = {},
) {
  const day = today(now);
  const pass = (g: FilterGroup): boolean => {
    const ready = g.rules.filter((r) =>
      isGroup(r) ? ruleCount(r, fields as FilterField[]) > 0 : ruleReady(r, fields as FilterField[]),
    );
    if (!ready.length) return true;
    const one = (r: FilterRule | FilterGroup) =>
      isGroup(r) ? pass(r) : test(row, r, fields.find((f) => f.id === r.field) as FilterField<R>, day);
    return g.match === "any" ? ready.some(one) : ready.every(one);
  };
  return pass(group);
}

/** The rows that pass the group, in their order. */
export function applyRule<R>(
  rows: readonly R[],
  group: FilterGroup,
  fields: readonly FilterField<R>[],
  options?: FilterOptions,
) {
  return rows.filter((row) => testRule(row, group, fields, options));
}

const whole = (r: FilterRule, fields?: readonly FilterField[]) =>
  fields ? ruleReady(r, fields) : NEEDS_NO_VALUE.has(r.op) || !blank(r.value);
/** The whole rules in a group, nested ones too: the "3" on a Filter key. With `fields`, only rules that can run. */
export const ruleCount = (group: FilterGroup, fields?: readonly FilterField[]): number =>
  group.rules.reduce((n, r) => n + (isGroup(r) ? ruleCount(r, fields) : whole(r, fields) ? 1 : 0), 0);

/** A field's values as they appear in the rows, once each, A to Z: a choice field's options from the data. */
export function optionsFrom<R>(rows: readonly R[], field: FilterField<R>) {
  const seen = new Set<string>();
  for (const row of rows) for (const v of list(readOf(row, field))) seen.add(v);
  return [...seen].sort((a, b) => (fold(a) < fold(b) ? -1 : 1)).map((value) => ({ value, label: value }));
}
/** How many rows hold each value of a field: the numbers beside its options. */
export function countBy<R>(rows: readonly R[], field: FilterField<R>) {
  const out: Record<string, number> = Object.create(null);
  for (const row of rows) for (const v of new Set(list(readOf(row, field)))) out[v] = (out[v] ?? 0) + 1;
  return out;
}

/** An operator's word goes before its value ("is over" 500), or holds the value's place itself: "{value}より大きい". */
export type FilterWords = Partial<Record<FilterOp, string>> & {
  /** A day range open at one end. */
  onOrAfter?: string;
  onOrBefore?: string;
  and?: string;
  or?: string;
  yes?: string;
  no?: string;
  /** Between a range's ends: "between 3 and 8". */
  to?: string;
  day?: Plural;
  week?: Plural;
  month?: Plural;
  /** What stands each side of the and, or, to between two values: a space; Japanese and Chinese write none. */
  gap?: string;
  /** What joins two rules, its own spaces in it; left out, ", and " and ", or ", by `and` and `or`. */
  andRule?: string;
  orRule?: string;
};
export const FILTER_WORDS = {
  has: "has",
  hasNot: "doesn't have",
  is: "is",
  isNot: "is not",
  starts: "starts with",
  ends: "ends with",
  empty: "is empty",
  filled: "is filled",
  under: "is under",
  over: "is over",
  atMost: "is at most",
  atLeast: "is at least",
  inRange: "is between",
  on: "is on",
  before: "is before",
  after: "is after",
  inLast: "is in the last",
  inNext: "is in the next",
  anyOf: "is",
  allOf: "has all of",
  noneOf: "is not",
  onOrAfter: "is on or after",
  onOrBefore: "is on or before",
  and: "and",
  or: "or",
  yes: "yes",
  no: "no",
  to: "and",
  day: { one: "day", other: "{count} days" },
  week: { one: "week", other: "{count} weeks" },
  month: { one: "month", other: "{count} months" },
} satisfies Required<Omit<FilterWords, "gap" | "andRule" | "orRule">>;
/** An operator's word with its value: in the place it holds for it, or after it. */
export const opWithValue = (word: string, value: string) =>
  word.includes("{value}") ? word.replace("{value}", () => value) : word + (value && ` ${value}`);

/** The group in words, for a sentence above the rules or a reader: "Status is Open or Blocked, and Due is in the next
 *  7 days". A group inside reads in brackets. Rules not yet whole are left out. */
export function rulesToWords(
  group: FilterGroup,
  fields: readonly FilterField[],
  words: FilterWords = {},
  at?: string,
): string {
  const W = { ...FILTER_WORDS, ...words };
  const air = W.gap ?? " ";
  const beside = (a: string, word: string, b: string) => a + air + word + air + b;
  const valueWords = (f: FilterField, r: FilterRule): string => {
    const v = r.value;
    if (NEEDS_NO_VALUE.has(r.op)) return "";
    if (f.kind === "flag") return v ? W.yes : W.no;
    if (r.op === "inLast" || r.op === "inNext") {
      const s = v as FilterSpan;
      return plural(s.n, W[s.unit], at);
    }
    const one = (x: unknown) =>
      f.kind === "number"
        ? formatNumber(num(x), undefined, at)
        : f.kind === "date"
          ? x
            ? formatDate(dateOf(String(x)), undefined, at)
            : "…"
          : (f.options?.find((o) => o.value === x)?.label ?? String(x));
    if (r.op === "inRange") {
      const [lo, hi] = endsOf(v);
      return gap(lo) ? one(hi) : gap(hi) ? one(lo) : beside(one(lo), W.to, one(hi));
    }
    return list(v)
      .map(one)
      .reduce((a, b) => beside(a, r.op === "allOf" ? W.and : W.or, b));
  };
  const say = (g: FilterGroup, inner: boolean): string => {
    const parts = g.rules.flatMap((r) => {
      if (isGroup(r)) return ruleCount(r, fields) ? [say(r, true)] : [];
      const f = fields.find((x) => x.id === r.field);
      if (!f || !ruleReady(r, fields)) return [];
      let op = W[r.op];
      if (r.op === "inRange") {
        const [lo, hi] = endsOf(r.value);
        const date = f.kind === "date";
        op = gap(lo) ? (date ? W.onOrBefore : W.atMost) : gap(hi) ? (date ? W.onOrAfter : W.atLeast) : op;
      }
      return [`${f.label} ${opWithValue(op, valueWords(f, r))}`];
    });
    const line = parts.join(g.match === "any" ? (W.orRule ?? `, ${W.or} `) : (W.andRule ?? `, ${W.and} `));
    return inner && parts.length > 1 ? `(${line})` : line;
  };
  return say(group, false);
}

export type QueryError = { at: number; length: number; words: string };
export type QueryWords = {
  /** `{name}`: a name before ":" that is no field. */
  noField?: string;
  /** `{value}` and `{field}`: a value its field can't take. */
  badValue?: string;
  /** A word with no field, when free words are refused. */
  noFree?: string;
  /** A bracket left open or closed twice. */
  bracket?: string;
  /** The word that joins either side ("or"), as typed. */
  or?: string;
};
export const QUERY_WORDS = {
  noField: "No field called {name}",
  badValue: "{field} can't be {value}",
  noFree: "Name a field first, as in status:open",
  bracket: "A bracket doesn't match",
  or: "or",
} satisfies Required<QueryWords>;
export type QueryOptions = {
  /** Words with no field: a text rule on `searchIn` (each text field, left out), or an error. */
  free?: "search" | "refuse";
  searchIn?: readonly string[];
  words?: QueryWords;
  /** How a typed day reads ("4/5"): see core-dates parseDay. */
  order?: "mdy" | "dmy" | "ymd";
};

type Token = { text: string; at: number };
const lex = (text: string) => {
  const out: Token[] = [];
  const re = /\s*(\(|\)|(?:[^\s()"]|"[^"]*"?)+)/gy;
  for (let m = re.exec(text); m?.[1]; m = re.exec(text))
    out.push({ text: m[1], at: m.index + m[0].length - m[1].length });
  return out;
};
const unquote = (v: string) => v.replace(/"/g, "");
const span = (v: string): FilterSpan | null => {
  const m = /^(\d+)([dwm])$/.exec(v);
  return m ? { n: Number(m[1]), unit: m[2] === "d" ? "day" : m[2] === "w" ? "week" : "month" } : null;
};
const FLIP: Partial<Record<FilterOp, FilterOp>> = {
  has: "hasNot",
  hasNot: "has",
  is: "isNot",
  isNot: "is",
  empty: "filled",
  filled: "empty",
  under: "atLeast",
  atLeast: "under",
  over: "atMost",
  atMost: "over",
  anyOf: "noneOf",
  noneOf: "anyOf",
};

/** Typed words to a group, and where they go wrong: `status:open,blocked due:-7d -owner:* points:>3 (a or b)`.
 *  A space is "and", `or` is "or", brackets group, `-` before a term turns it round; `name:*` is filled, `-name:*` empty.
 *  Text: `word` has it, `=word` is it, `word*` starts with it, `*word` ends with it; quotes keep spaces. Numbers and
 *  days: `5`, `>5`, `>=5`, `<5`, `<=5`, `3..8`; a day also `-7d` (the last 7 days), `+2w` (the next 2 weeks), `1m`.
 *  Choices: `a,b` (any of them), `a+b` (all of them, on a field that holds many). Flags: `yes` or `no`. */
export function parseQuery(text: string, fields: readonly FilterField[], options: QueryOptions = {}) {
  const W = { ...QUERY_WORDS, ...options.words };
  const errors: QueryError[] = [];
  const tokens = lex(text);
  let i = 0;
  const fail = (t: Token, words: string): null => {
    errors.push({ at: t.at, length: t.text.length, words });
    return null;
  };
  const byName = (name: string) => {
    const n = fold(name).replace(/[\s_-]/g, "");
    return fields.find((f) => fold(f.id).replace(/[\s_-]/g, "") === n || fold(f.label).replace(/[\s_-]/g, "") === n);
  };
  const term = (t: Token): FilterRule | FilterGroup | null => {
    let raw = t.text;
    const not = raw.length > 1 && raw[0] === "-";
    if (not) raw = raw.slice(1);
    const colon = raw.indexOf(":");
    if (colon < 0 || raw[0] === '"') {
      const words = unquote(raw);
      if (options.free === "refuse") return fail(t, W.noFree);
      const where = fields.filter((f) => (options.searchIn ? options.searchIn.includes(f.id) : f.kind === "text"));
      const rules = where.map((f) => ({ field: f.id, op: (not ? "hasNot" : "has") as FilterOp, value: words }));
      return rules.length === 1 && rules[0] ? rules[0] : { match: not ? "all" : "any", rules };
    }
    const f = byName(raw.slice(0, colon));
    if (!f) return fail(t, W.noField.replace("{name}", raw.slice(0, colon)));
    const v = raw.slice(colon + 1);
    const bad = () => fail(t, W.badValue.replace("{field}", f.label).replace("{value}", unquote(v)));
    let rule: FilterRule | null = null;
    if (v === "*") rule = { field: f.id, op: "filled" };
    else if (f.kind === "text") {
      // the marks count only outside quotes, so a quoted "=x" or "x*" is the words themselves
      const op: FilterOp =
        v[0] === "="
          ? "is"
          : v.length > 1 && v.endsWith("*") && v[0] !== "*"
            ? "starts"
            : v.length > 1 && v[0] === "*" && !v.endsWith("*")
              ? "ends"
              : "has";
      rule = { field: f.id, op, value: unquote(op === "has" ? v : op === "starts" ? v.slice(0, -1) : v.slice(1)) };
    } else if (f.kind === "flag") {
      const w = fold(v);
      rule = /^(yes|true|1)$/.test(w)
        ? { field: f.id, op: "is", value: true }
        : /^(no|false|0)$/.test(w)
          ? { field: f.id, op: "is", value: false }
          : null;
      if (rule && not) return { ...rule, value: !rule.value };
    } else if (f.kind === "choice" || f.kind === "choices") {
      const all = f.kind === "choices" && v.includes("+");
      const picked = unquote(v)
        .split(all ? "+" : ",")
        .map((w) => {
          const o = f.options?.find((x) => fold(x.value) === fold(w) || fold(x.label) === fold(w));
          return o ? o.value : f.options ? null : w;
        });
      rule = picked.every((p) => p !== null) ? { field: f.id, op: all ? "allOf" : "anyOf", value: picked } : null;
    } else {
      const one = (w: string) => {
        if (f.kind === "number") return Number.isFinite(Number(w)) && w !== "" ? Number(w) : null;
        return isDay(w) ? w : parseDay(w, { order: options.order });
      };
      const m = /^(>=|<=|>|<)?(.*)$/.exec(unquote(v)) as RegExpExecArray;
      const body = m[2] ?? "";
      const range = body.split("..");
      const rel = f.kind === "date" && !m[1] && /^[+-]/.test(body) ? span(body.slice(1)) : null;
      if (rel) rule = { field: f.id, op: body.startsWith("-") ? "inLast" : "inNext", value: rel };
      else if (range.length === 2 && !m[1]) {
        const [lo, hi] = range.map((w) => (w ? one(w) : undefined));
        if (lo !== null && hi !== null)
          rule =
            lo === undefined && hi === undefined ? null : { field: f.id, op: "inRange", value: { from: lo, to: hi } };
      } else {
        const x = one(body);
        // a day on or after (or before) is a range open at one end, so the day itself is in it
        if (x !== null && f.kind === "date" && (m[1] === ">=" || m[1] === "<="))
          rule = { field: f.id, op: "inRange", value: m[1] === ">=" ? { from: x } : { to: x } };
        else {
          const ops =
            f.kind === "number"
              ? { "": "is", ">": "over", ">=": "atLeast", "<": "under", "<=": "atMost" }
              : { "": "on", ">": "after", "<": "before" };
          const op = ops[(m[1] ?? "") as keyof typeof ops] as FilterOp | undefined;
          if (x !== null && op) rule = { field: f.id, op, value: x };
        }
      }
    }
    if (!rule) return bad();
    if (!not) return rule;
    const flipped = FLIP[rule.op];
    return flipped ? { ...rule, op: flipped } : bad();
  };
  const isOr = (t?: Token) => !!t && (fold(t.text) === fold(W.or) || t.text === "|");
  const group = (match: "all" | "any", rules: (FilterRule | FilterGroup)[]): FilterRule | FilterGroup =>
    rules.length === 1 && rules[0] ? rules[0] : { match, rules };
  const either = (): FilterRule | FilterGroup => {
    const sides: (FilterRule | FilterGroup)[] = [];
    do {
      if (isOr(tokens[i])) i++;
      const both: (FilterRule | FilterGroup)[] = [];
      for (let t = tokens[i]; t && t.text !== ")" && !isOr(t); t = tokens[i]) {
        i++;
        if (t.text === "(") {
          const inner = either();
          if (tokens[i]?.text === ")") i++;
          else fail(t, W.bracket);
          both.push(inner);
        } else {
          const r = term(t);
          if (r) both.push(r);
        }
      }
      if (both.length) sides.push(group("all", both));
    } while (isOr(tokens[i]));
    return group("any", sides);
  };
  let out = either();
  for (let t = tokens[i]; t; t = tokens[i]) {
    i++;
    fail(t, W.bracket);
    if (i < tokens.length) out = group("all", [out, either()]);
  }
  const top: FilterGroup = isGroup(out) ? out : { match: "all", rules: [out] };
  return { group: "field" in top ? { match: "all" as const, rules: [] } : top, errors };
}

/** A group as typed words, the way parseQuery reads them back (with the same `words`, its "or" among them). */
export function queryOf(group: FilterGroup, fields: readonly FilterField[], words: QueryWords = {}): string {
  const or = words.or ?? QUERY_WORDS.or;
  // quoted when it holds a space, a bracket or a quote, or would read as a mark (=, a * at either end)
  const q = (w: unknown) => (/[\s()"]|^[=*]|\*$/.test(String(w)) ? `"${String(w).replace(/"/g, "")}"` : String(w));
  const one = (r: FilterRule): string => {
    const f = fields.find((x) => x.id === r.field);
    if (!f || !ruleReady(r, fields)) return "";
    const v = r.value;
    const at = (val: string, not = false) => `${not ? "-" : ""}${f.id}:${val}`;
    switch (r.op) {
      case "filled":
        return at("*");
      case "empty":
        return at("*", true);
      case "has":
      case "hasNot":
        return at(q(v), r.op === "hasNot");
      case "is":
      case "isNot":
        return f.kind === "flag" ? at(v ? "yes" : "no") : at(f.kind === "text" ? `=${q(v)}` : q(v), r.op === "isNot");
      case "starts":
        return at(`${q(v)}*`);
      case "ends":
        return at(`*${q(v)}`);
      case "under":
      case "over":
      case "atMost":
      case "atLeast":
      case "before":
      case "after": {
        const sign = { under: "<", over: ">", atMost: "<=", atLeast: ">=", before: "<", after: ">" }[r.op];
        return at(`${sign}${q(v)}`);
      }
      case "inRange": {
        const [lo, hi] = endsOf(v);
        const end = (x: unknown) => (gap(x) ? "" : String(x));
        return at(`${end(lo)}..${end(hi)}`);
      }
      case "inLast":
      case "inNext": {
        const s = v as FilterSpan;
        return at(`${r.op === "inLast" ? "-" : "+"}${s.n}${s.unit[0]}`);
      }
      case "on":
        return at(q(v));
      default:
        return at(
          list(v)
            .map(q)
            .join(r.op === "allOf" ? "+" : ","),
          r.op === "noneOf",
        );
    }
  };
  const say = (g: FilterGroup, inner: boolean): string => {
    const parts = g.rules.map((r) => (isGroup(r) ? say(r, true) : one(r))).filter(Boolean);
    const line = parts.join(g.match === "any" ? ` ${or} ` : " ");
    return inner && parts.length > 1 ? `(${line})` : line;
  };
  return say(group, false);
}
