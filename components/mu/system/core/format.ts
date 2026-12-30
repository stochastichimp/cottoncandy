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

/** A moment as data brings it: a Date or ms since the epoch, or none. */
export type When = Date | number | null | undefined;
// an empty record's date, or one that can't be read, is no date: never 1970 (what null and "" count as), never a throw
/** Whether data brought a moment at all: a Date that is one, or ms since the epoch. */
export const isWhen = (when: When): when is Date | number =>
  when != null && typeof when !== "string" && !Number.isNaN(+when);

/** A time of day in the page's locale: 14:02 (2:02 PM in American English). Takes a Date or ms since the epoch; no date
 *  is no words (""). */
export function formatTime(
  when: When,
  options: Intl.DateTimeFormatOptions = { hour: "numeric", minute: "2-digit" },
  at = locale,
) {
  return isWhen(when) ? dateFormat(options, at).format(when) : "";
}

/** A day in the page's locale: Dec 10, 2026 (10 déc. 2026 in French). Takes a Date or ms since the epoch; the options
 *  are Intl's (`{ dateStyle: "full" }`, `{ month: "long", day: "numeric" }`). A month alone in Chinese is 11月, as a date
 *  writes it, never 十一月. No date is no words (""). */
export function formatDate(
  when: When,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" },
  at = locale,
) {
  if (!isWhen(when)) return "";
  const alone = options.month === "long" && Object.keys(options).length === 1 && at.startsWith("zh");
  return dateFormat(alone ? { month: "short" } : options, at).format(when);
}

// an instant's digits on a wall in the zone: en-GB on a 24-hour clock is always day, month, year, hour, minute, second
const wall = (at: number, zone?: string) => {
  const digits = formatDate(
    at,
    {
      timeZone: zone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    },
    "en-GB",
  ).match(/\d+/g);
  if (!digits) return null; // no instant at all
  const [day, month, year, hour, minute, second] = digits as [string, string, string, string, string, string];
  return { year, month, day, hour, minute, second };
};
const msOf = (at: string | number) => (typeof at === "number" ? at : Date.parse(at));

/** The day ("2026-07-01") an instant (ISO, or ms since the epoch) falls on in a zone, the reader's own with none: 23:30
 *  UTC on 30 June is 1 July in London; "" for no instant. */
export const dayIn = (at: string | number, zone?: string): string => {
  const p = wall(msOf(at), zone);
  return p ? `${p.year}-${p.month}-${p.day}` : "";
};
/** The time of day an instant reads in a zone ("14:02"); "" for no instant. */
export const timeIn = (at: string | number, zone?: string): string => {
  const p = wall(msOf(at), zone);
  return p ? `${p.hour}:${p.minute}` : "";
};
/** The instant (ISO, UTC) a day and a time are in a zone, "" for no day or no time. A time a clock change skips lands
 *  on the hour after it; one it repeats is the first. */
export const instantIn = (day: string, time: string, zone?: string): string => {
  const want = Date.parse(`${day}T${time}:00Z`);
  if (Number.isNaN(want)) return "";
  // the zone's lead over UTC, read a day either side of the wanted wall time: one of the two is right
  const lead = (at: number) => {
    const p = wall(at, zone);
    if (!p) return Number.NaN;
    return Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:${p.second}Z`) - at;
  };
  const before = lead(want - 86_400_000);
  const after = lead(want + 86_400_000);
  const first = want - before;
  if (lead(first) === before) return new Date(first).toISOString();
  const second = want - after;
  return new Date(lead(second) === after ? second : first).toISOString();
};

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

/** So many days, weeks or minutes from now, in the page's locale: 0 days is today, -1 yesterday, 3 weeks in 3 weeks. */
export function relativeWords(
  n: number,
  unit: Intl.RelativeTimeFormatUnit,
  at = locale,
  style: Intl.RelativeTimeFormatStyle = "long",
) {
  const key = at + style;
  let f = relative.get(key);
  if (!f) {
    f = new Intl.RelativeTimeFormat(at, { numeric: "auto", style });
    relative.set(key, f);
  }
  return f.format(n, unit);
}

/** How long ago or how soon, in the page's locale: now, 5 minutes ago, yesterday, in 3 weeks. Under a minute is now;
 *  past that, the largest whole unit. `now` is when it is read from (the clock, left out): pass it on the server and
 *  in the browser alike, or draw after mount, so hydration agrees. No date is no words (""). */
export function formatRelative(
  when: When,
  { now = Date.now(), style = "long" }: { now?: Date | number; style?: Intl.RelativeTimeFormatStyle } = {},
  at = locale,
) {
  if (!isWhen(when) || !isWhen(now)) return "";
  const s = (+when - +now) / 1000;
  const unit = SPANS.find(([, n]) => Math.abs(s) >= n);
  return unit ? relativeWords(Math.trunc(s / unit[1]), unit[0], at, style) : relativeWords(0, "second", at, style);
}

const lists = new Map<string, Intl.ListFormat>();

/** How long something took, from seconds, in the page's locale:
 *  - `clock`, a running time: 0:42, 4:05, 75:03 (the minutes run on, the seconds two digits);
 *  - `narrow` (the default): 42s, 3m 5s, 1h 4m;
 *  - `long`: 42 seconds, 3 minutes, 5 seconds.
 *  Past an hour, words drop the seconds; a part left at zero is not said (3m, not 3m 0s). */
export function formatDuration(seconds: number, style: "clock" | "narrow" | "long" = "narrow", at = locale) {
  if (!(seconds >= 0 || seconds < 0)) return "";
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

/** A typed day with the years of the locale's own calendar turned into this one's: in Thailand 2569 is 2026, and so is 69.
 *  Empty where the months are others as well (Iran), so its figures name no day here; "+3", words and an ISO day are the
 *  same everywhere. */
export function ourYears(text: string, at = locale) {
  const written = plainDigits(dateFormat({}, at).format(new Date(2026, 5, 15)));
  const on = (written.match(/\d+/g) ?? []).map(Number);
  if (!on.includes(6)) return /^([+-]|\D*$|\d{4}-)/.test(text) ? text : "";
  const ahead = Math.max(...on) - 2026;
  return ahead
    ? text
        .replace(/\d{4}/g, (y) => `${+y > 2300 ? +y - ahead : y}`)
        .replace(/^(\d+\D+\d+\D+|\d+\D*\p{L}\D*)([5-9]\d)$/u, (_, day, y) => `${day}${2500 + +y - ahead}`)
    : text;
}

/** Whether the locale tells the time on a 12-hour clock (en-US) or a 24-hour one (most). */
export const hour12Of = (at = locale) => {
  const cycle = dateFormat({ hour: "numeric" }, at).resolvedOptions().hourCycle;
  return cycle === "h11" || cycle === "h12";
};

/** A time of day ("09:05") as a page of hours writes it, the same in every part: two figures for the hour on a 24-hour
 *  clock in any language, "9:05 AM" on a 12-hour one, or "9:05" with `bare`, where a column has no room for the rest. */
export function clockWords(time: string, at = locale, bare = false) {
  const [h = 0, m = 0] = time.split(":").map(Number);
  const twelve = hour12Of(at);
  if (twelve && bare) return `${((h + 11) % 12) + 1}:${time.slice(3, 5)}`;
  return formatTime(new Date(2000, 0, 1, h, m), { hour: twelve ? "numeric" : "2-digit", minute: "2-digit" }, at);
}

/** The locale with a person's own clock: every hour written in it is on that one. */
export const withClock = (clock: "12" | "24", at = locale) =>
  new Intl.Locale(at, { hourCycle: clock === "12" ? "h12" : "h23" }).toString();

/** What the locale calls a country, a currency or a language by its code ("GB", "United Kingdom"); the code when it has
 *  no name. A language in its own words is `formatCode("ja", "language", "ja")`. */
export function formatCode(code: string, kind: "region" | "currency" | "language", at = locale) {
  try {
    return new Intl.DisplayNames(at, { type: kind }).of(code) ?? code;
  } catch {
    return code; // no code at all
  }
}

/** The marks the locale writes a number with: the decimal ("." or ",") and the group (",", ".", a space or none). */
export const numberMarks = (at = locale) => marksOf({}, at);
function marksOf(options: Intl.NumberFormatOptions, at: string) {
  const parts = numberFormat(options, at).formatToParts(12345.6);
  return {
    decimal: parts.find((p) => p.type === "decimal")?.value ?? ".",
    group: parts.find((p) => p.type === "group")?.value ?? "",
  };
}

/** Words with every script's figures as plain ones ("١٢" and "१२" are "12"), and without the unseen marks a page that
 *  runs right to left writes beside them: what a person types in their own figures, ready to be read. */
export const plainDigits = (text: string) =>
  text.replace(/[\u061c\u200e\u200f]/g, "").replace(/[\u0660-\uffff]/g, (c) => {
    if (!/\p{Nd}/u.test(c)) return c;
    // a script's ten figures begin at a code that ends in 0 or in 6
    const at = c.charCodeAt(0);
    const row = at & ~15;
    return String(at - row - (/\p{Nd}/u.test(String.fromCharCode(row)) ? 0 : 6));
  });

/** A number as the locale types it ("1.234,5" in German, "١٬٢٣٤٫٥" in Egypt), or NaN: spaces set aside, a minus sign
 *  read as a minus, the figures of any script. Group marks may be left out, but one that is there stands where the locale puts it ("12,34,567" in English for India), so
 *  "12,50" in English is no number, never 1250. Never guesses the other locale's decimal. */
export const parseNumber = (text: string, at = locale) => figureOf(text, numberMarks(at), at);
function figureOf(text: string, { decimal, group }: ReturnType<typeof numberMarks>, at: string) {
  let t = plainDigits(text)
    .replace(/[\s\u00a0\u202f]/g, "")
    .replace(/−/g, "-")
    // the Swiss mark, straight or curled: a keyboard gives one, a browser writes the other
    .replace(/['’]/g, /['’]/.test(group) ? group : "$&");
  if (group && t.includes(group)) {
    const [whole = "", ...rest] = t.replace(/^[-+]/, "").split(decimal);
    if (rest.some((r) => r.includes(group)) || !groupedAs(whole.split(group), at)) return Number.NaN;
    t = t.split(group).join("");
  }
  if (decimal !== ".") t = t.replace(".", "\u0000").replace(decimal, ".");
  return t && /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : Number.NaN;
}

/* figures between marks, as many in each as the locale would write there */
const groupedAs = (typed: readonly string[], at: string) => {
  const written = numberFormat({ useGrouping: "always", maximumFractionDigits: 0 }, at)
    .formatToParts(Number(typed.join("")))
    .filter((p) => p.type === "integer");
  return typed.length === written.length && typed.every((x, i) => x.length === written[i]?.value.length);
};

/* ── money ── whole minor units (pence, cents, yen), so a sum never drifts; a currency brings its own decimals */

/** A currency's decimals: 2 for GBP, 0 for JPY, 3 for KWD. */
export const moneyDigits = (currency: string) =>
  numberFormat({ style: "currency", currency }, DEFAULT_LOCALE).resolvedOptions().maximumFractionDigits ?? 2;

/** Half a unit rounds away from zero; the nudge settles a product binary can't hold (1.005 × 100). */
const whole = (n: number) => Math.sign(n) * Math.round(Math.abs(n) + 1e-7) + 0;

/** Minor units as the locale writes money, with the currency's short mark: 1440000 is £14,400.00. A minus is a true one
 *  (−£426.60); `sign` writes a plus too, or neither; `minor: false` rounds to the whole (£14,400). */
export function formatMoney(
  amount: number,
  currency: string,
  { sign = "minus", minor = true }: { sign?: "minus" | "both" | "none"; minor?: boolean } = {},
  at = locale,
) {
  const digits = moneyDigits(currency);
  const shown = minor ? digits : 0;
  const text = formatNumber(
    Math.abs(amount) / 10 ** digits,
    {
      style: "currency",
      currency,
      currencyDisplay: "narrowSymbol",
      minimumFractionDigits: shown,
      maximumFractionDigits: shown,
    },
    at,
  );
  return sign === "none" ? text : amount < 0 ? `−${text}` : amount > 0 && sign === "both" ? `+${text}` : text;
}

// what people write for a currency and a browser's Intl doesn't; one with a point of its own is written with it or without
const WRITTEN: Partial<Record<string, string>> = { CHF: "Fr.", INR: "Rs.", JPY: "円", CNY: "元" };
/* the currency's own marks, as a pattern: its code, its symbol and its short one, in any case. A point after letters is
   theirs ("kr. 50"), unless it may be the figure's own: "GBP.50" is no amount, neither 50 pounds nor 50 pence */
function markOf(currency: string, at: string, decimal: string) {
  const named = (["symbol", "narrowSymbol"] as const).map((currencyDisplay) =>
    numberFormat({ style: "currency", currency, currencyDisplay }, at)
      .formatToParts(0)
      .find((p) => p.type === "currency")
      ?.value.replace(/[\u200e\u200f]/g, ""),
  );
  return [currency, ...named, WRITTEN[currency]]
    .filter((m) => m !== undefined)
    .map((m) => {
      const own = m.replace(/\.$/, "");
      const point = /\p{L}$/u.test(own) ? `${own === m && decimal === "." ? "(?!\\.\\d)" : ""}\\.?` : "";
      return own.replace(/[$.]/g, "\\$&").replace(/\s/g, "\\s?").replace(/[¥￥]/, "[¥￥]") + point;
    })
    .join("|");
}

/** An amount as the locale types it ("£1,200.50", "1 200,5 €") in minor units, or NaN. One of its currency's own marks
 *  is set aside, before the figure or after it; everything else typed has to be the figure, so "12k", "5 x 3" and
 *  another currency's "€50" are no amount. Its marks are read as the locale writes money, then as it writes a number
 *  (they differ in Swiss French and Austrian German); more decimals than the currency has are rounded. */
export function parseMoney(text: string, currency: string, at = locale) {
  const marks = marksOf({ style: "currency", currency, minimumFractionDigits: 1 }, at);
  const mark = markOf(currency, at, marks.decimal);
  const t = plainDigits(text)
    .trim()
    .replace(new RegExp(`^([-+−]?\\s*)(?:${mark})|(?:${mark})$`, "iu"), "$1");
  const n = figureOf(t, marks, at);
  return whole((Number.isNaN(n) ? parseNumber(t, at) : n) * 10 ** moneyDigits(currency));
}

/** Minor units in another currency, at `rate` (what one of `from` buys of `to`): 54000 USD at 0.79 is 42660 GBP. */
export const convertMoney = (amount: number, from: string, to: string, rate: number) =>
  whole(amount * rate * 10 ** (moneyDigits(to) - moneyDigits(from)));

/** Words with case and accents set aside, by the locale's own case rule, so "Zoë" finds "zoe" (and a Turkish "İ" an
 *  "i"): one fold for every find. Whether two words are the same one (a name taken, a label twice) is `wordKey`'s to say. */
export const foldText = (text: unknown, at = locale) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLocaleLowerCase(at);
/** What makes two words the same one, for a label twice or a name already taken: case and a Latin or Greek letter's
 *  accents set aside ("Café" is "cafe"), as a find does, but never a mark that makes another word: दिन is not दान, かき
 *  not かぎ, мой not мои. */
export const wordKey = (text: unknown, at = locale) =>
  String(text ?? "")
    .toLocaleLowerCase(at)
    .normalize("NFD")
    .replace(/(?<=[\p{Script=Latin}\p{Script=Greek}]\p{M}*)\p{M}/gu, "")
    .normalize();

const orders = new Map<string, Intl.Collator>();
/** The order of two names in a locale: figures by their value ("Row 2" before "Row 10"), case and accents set aside. One
 *  comparer is kept for each locale, so a list of thousands sorts in a tenth of the time. */
export function compareWords(a: string, b: string, at = locale) {
  let order = orders.get(at);
  if (!order) {
    order = new Intl.Collator(at, { numeric: true, sensitivity: "base" });
    orders.set(at, order);
  }
  return order.compare(a, b);
}

/* a person's character where the browser has no segmenter: a line break, a pair of flag letters, or a character with
   what joins it (its marks, a skin tone, a flag's tags, each joined emoji, an Indic conjunct's next letter) */
const CLUSTER =
  /\r\n|\p{RI}\p{RI}|[\s\S](?:[\u094D\u09CD\u0A4D\u0ACD\u0B4D\u0C4D\u0CCD\u0D4D]\p{L}|[\p{M}\p{EMod}\u{E0020}-\u{E007F}]|\u200D[\s\S])*/gu;
/** How many characters the words hold as a person counts them (a cap, a "412 / 4,000"): a Han character, a letter with
 *  its marks, a flag and an emoji of several parts (a family, a skin tone) are one each, by the locale's grapheme
 *  segmenter; a browser with none counts by the same rule in a pattern. `by` "word" counts its words instead, for a
 *  language that puts no space between them. */
export function graphemes(text: string, at = locale, by: "grapheme" | "word" = "grapheme") {
  if (typeof Intl.Segmenter !== "function") return text.match(CLUSTER)?.length ?? 0;
  let n = 0;
  for (const { isWordLike = true } of new Intl.Segmenter(at, { granularity: by }).segment(text)) if (isWordLike) n++;
  return n;
}
