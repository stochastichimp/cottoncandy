// @mu-release 1.0.0

/* ══ cottoncandy core: figures in the host's locale ═════════
   Installed once, at components/mu/system/core/format.ts. Every
   figure a core part shows (a badge's count, a progress percent, a cost
   in a table, a day, a time ago, a run's length, a file's size) is written here, so a page reads in one locale: the one the
   host names (LocaleProvider in core/locale.tsx, or setLocale), else a
   fixed default, en-US, the same on the server and in the browser, so
   hydration agrees before the host says anything. Each helper also takes
   a locale of its own, which wins (a part reads it with useLocale). */

/** The locale every figure is written in until the host names one: the same on the server and in the browser. */
export const DEFAULT_LOCALE = "en-US";

let locale = DEFAULT_LOCALE;
const made = new Map<string, Intl.NumberFormat>();
const dates = new Map<string, Intl.DateTimeFormat>();
const rules = new Map<string, Intl.PluralRules>();

/** The page's locale for every figure ("de", "fr-CA"); left out, the fixed default (en-US). */
export function setLocale(next?: string) {
  locale = next || DEFAULT_LOCALE;
}

/** The page's locale now: the last one set, else the default. */
export const getLocale = () => locale;

/** One formatter per locale and set of options, made once. */
export function numberFormat(options: Intl.NumberFormatOptions = {}, at = locale) {
  const key = at + JSON.stringify(options);
  let f = made.get(key);
  if (!f) {
    f = new Intl.NumberFormat(at, options);
    made.set(key, f);
  }
  return f;
}

/** A number in the page's locale: 1,234.5 (1.234,5 in German). */
export const formatNumber = (n: number, options?: Intl.NumberFormatOptions, at?: string) =>
  numberFormat(options, at).format(n);

/** A count, capped: 7, 42, 99+. */
export const formatCount = (n: number, max = 99, at?: string) =>
  n > max ? `${formatNumber(max, undefined, at)}+` : formatNumber(n, undefined, at);

/** A share from 0 to 1 as a whole percent: 42% (42 % in French). */
export const formatPercent = (share: number, at?: string) =>
  formatNumber(share, { style: "percent", maximumFractionDigits: 0 }, at);

// one date formatter per locale and set of options, made once
function dateFormat(options: Intl.DateTimeFormatOptions, at: string) {
  const key = at + JSON.stringify(options);
  let f = dates.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(at, options);
    dates.set(key, f);
  }
  return f;
}

/** A time of day in the page's locale: 14:02 (2:02 PM in American English). Takes a Date or ms since the epoch. */
export function formatTime(
  when: Date | number,
  options: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" },
  at = locale,
) {
  return dateFormat(options, at).format(when);
}

/** A day in the page's locale: Dec 10, 2026 (10 déc. 2026 in French). Takes a Date or ms since the epoch; the options
 *  are Intl's (`{ dateStyle: "full" }`, `{ month: "long", day: "numeric" }`). */
export function formatDate(
  when: Date | number,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" },
  at = locale,
) {
  return dateFormat(options, at).format(when);
}

const relative = new Map<string, Intl.RelativeTimeFormat>();
// each unit, from the largest, with its length in seconds
const SPANS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

/** How long ago or how soon, in the page's locale: now, 5 minutes ago, yesterday, in 3 weeks. Under a minute is now;
 *  past that, the largest whole unit. `now` is when it is read from (the clock, left out): pass it on the server and
 *  in the browser alike, or draw after mount, so hydration agrees. */
export function formatRelative(
  when: Date | number,
  { now = Date.now(), style = "long" }: { now?: Date | number; style?: Intl.RelativeTimeFormatStyle } = {},
  at = locale,
) {
  const key = at + style;
  let f = relative.get(key);
  if (!f) {
    f = new Intl.RelativeTimeFormat(at, { numeric: "auto", style });
    relative.set(key, f);
  }
  const s = (+when - +now) / 1000;
  const unit = SPANS.find(([, n]) => Math.abs(s) >= n);
  return unit ? f.format(Math.trunc(s / unit[1]), unit[0]) : f.format(0, "second");
}

const lists = new Map<string, Intl.ListFormat>();

/** How long something took, from seconds, in the page's locale:
 *  - `clock`, a running time: 0:42, 4:05, 75:03 (the minutes run on, the seconds two digits);
 *  - `narrow` (the default): 42s, 3m 5s, 1h 4m;
 *  - `long`: 42 seconds, 3 minutes, 5 seconds.
 *  Past an hour, words drop the seconds; a part left at zero is not said (3m, not 3m 0s). */
export function formatDuration(seconds: number, style: "clock" | "narrow" | "long" = "narrow", at = locale) {
  if (style === "clock") {
    const t = Math.floor(Math.max(0, seconds));
    return `${formatNumber(Math.floor(t / 60), { useGrouping: false }, at)}:${formatNumber(t % 60, { minimumIntegerDigits: 2 }, at)}`;
  }
  const t = Math.round(Math.max(0, seconds));
  const h = Math.floor(t / 3600);
  const parts: [string, number][] = h
    ? [
        ["hour", h],
        ["minute", Math.floor(t / 60) % 60],
      ]
    : [
        ["minute", Math.floor(t / 60)],
        ["second", t % 60],
      ];
  const said = parts.filter(([, n], i) => n || (i === parts.length - 1 && !parts[0]?.[1]));
  const key = at + style;
  let f = lists.get(key);
  if (!f) {
    f = new Intl.ListFormat(at, { type: "unit", style });
    lists.set(key, f);
  }
  return f.format(said.map(([unit, n]) => formatNumber(n, { style: "unit", unit, unitDisplay: style }, at)));
}

/** Words as one list in the page's locale: "a, b and c" (`and`, the default) or "a, b or c" (`or`). */
export function formatList(items: string[], kind: "and" | "or" = "and", at = locale) {
  const key = at + kind;
  let f = lists.get(key);
  if (!f) {
    f = new Intl.ListFormat(at, { type: kind === "or" ? "disjunction" : "conjunction" });
    lists.set(key, f);
  }
  return f.format(items);
}

const KB = 1024;
const BYTES = ["kilobyte", "megabyte", "gigabyte", "terabyte"];

/** A file's size in the page's locale, by 1024: 2 kB (at least 1 kB, in whole kB), 1.4 MB, 3.2 GB (one decimal from
 *  a megabyte up). */
export function formatBytes(bytes: number, at = locale) {
  let n = Math.max(0, bytes) / KB;
  let u = 0;
  while (n >= KB && u < BYTES.length - 1) {
    n /= KB;
    u++;
  }
  return u
    ? formatNumber(n, { style: "unit", unit: BYTES[u], maximumFractionDigits: 1 }, at)
    : formatNumber(Math.max(1, Math.round(n)), { style: "unit", unit: "kilobyte" }, at);
}

/** A count's words by the locale's plural rule: `other` always, any of the locale's other forms as it needs them. */
export type Plural = { other: string } & Partial<Record<Intl.LDMLPluralRule, string>>;

/** A count's sentence by the locale's plural rule, `{count}` written in the locale: plural(4, { one: "{count} run",
 * other: "{count} runs" }) is "4 runs". */
export function plural(n: number, forms: Plural, at = locale) {
  let r = rules.get(at);
  if (!r) {
    r = new Intl.PluralRules(at);
    rules.set(at, r);
  }
  return (forms[r.select(n)] ?? forms.other).replaceAll("{count}", formatNumber(n, undefined, at));
}

/* ── the locale's own habits, for the parts people type into (a date, a number, a time, a find) ── */

// the regions whose week starts on Sunday or on Saturday, for a browser that can't say (every other starts on Monday)
const SUNDAY =
  "AG AS BD BR BS BT BW BZ CA CO DM DO ET GT GU HK HN ID IL IN JM JP KE KH KR LA MH MM MO MT MX MZ NI NP PA PE PH PK PR PT PY SA SG SV TH TT TW UM US VE VI WS YE ZA ZW";
const SATURDAY = "AF BH DJ DZ EG IQ IR JO KW LY OM QA SD SY";

/** The first day of the week where the locale is: 0 Sunday … 6 Saturday (Monday in most of the world). */
export function weekStartOf(at = locale): 0 | 1 | 2 | 3 | 4 | 5 | 6 {
  try {
    const l = new Intl.Locale(at) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const first = (l.getWeekInfo?.() ?? l.weekInfo)?.firstDay;
    if (first) return (first % 7) as 0 | 1 | 2 | 3 | 4 | 5 | 6;
    const region = l.maximize().region ?? "";
    return SUNDAY.includes(region) ? 0 : SATURDAY.includes(region) ? 6 : 1;
  } catch {
    return 0;
  }
}

/** How the locale writes a day in figures: month first ("mdy", en-US), day first ("dmy", most) or year first ("ymd"). */
export function dayOrderOf(at = locale): "mdy" | "dmy" | "ymd" {
  const order = dateFormat({ year: "numeric", month: "numeric", day: "numeric" }, at)
    .formatToParts(new Date(Date.UTC(2026, 11, 31)))
    .map((p) => p.type[0])
    .filter((c) => c === "y" || c === "m" || c === "d")
    .join("");
  return order === "dmy" || order === "ymd" ? order : "mdy";
}

/** Whether the locale tells the time on a 12-hour clock (en-US) or a 24-hour one (most). */
export const hour12Of = (at = locale) => {
  const cycle = dateFormat({ hour: "numeric" }, at).resolvedOptions().hourCycle;
  return cycle === "h11" || cycle === "h12";
};

/** The marks the locale writes a number with: the decimal ("." or ",") and the group (",", ".", a space or none). */
export function numberMarks(at = locale) {
  const parts = numberFormat({}, at).formatToParts(12345.6);
  return {
    decimal: parts.find((p) => p.type === "decimal")?.value ?? ".",
    group: parts.find((p) => p.type === "group")?.value ?? "",
  };
}

/** A number as the locale types it ("1.234,5" in German), or NaN: the group marks and spaces set aside, a minus sign
 *  read as a minus. Never guesses the other locale's decimal. */
export function parseNumber(text: string, at = locale) {
  const { decimal, group } = numberMarks(at);
  let t = text
    .trim()
    .replace(/[\s  ]/g, "")
    .replace(/−/g, "-");
  if (group) t = t.split(group).join("");
  if (decimal !== ".") t = t.replace(".", "\u0000").replace(decimal, ".");
  return t && /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : Number.NaN;
}

/** Words with case and accents set aside, by the locale's own case rule, so "Zoë" finds "zoe" (and a Turkish "İ" an
 *  "i"): one fold for every find and match. */
export const foldText = (text: unknown, at = locale) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase(at);

/* a person's character where the browser has no segmenter: a line break, a pair of flag letters, or a character with
   what joins it (its marks, a skin tone, a flag's tags, each joined emoji, an Indic conjunct's next letter) */
const CLUSTER =
  /\r\n|\p{RI}\p{RI}|[\s\S](?:[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0C4D\u0CCD\u0D4D]\p{L}|[\p{M}\p{EMod}\u{E0020}-\u{E007F}]|\u200D[\s\S])*/gu;
/** How many characters the words hold as a person counts them (a cap, a "412 / 4,000"): a Han character, a letter with
 *  its marks, a flag and an emoji of several parts (a family, a skin tone) are one each, by the locale's grapheme
 *  segmenter; a browser with none counts by the same rule in a pattern. */
export function graphemes(text: string, at = locale) {
  if (typeof Intl.Segmenter !== "function") return text.match(CLUSTER)?.length ?? 0;
  let n = 0;
  for (const _ of new Intl.Segmenter(at, { granularity: "grapheme" }).segment(text)) n++;
  return n;
}
