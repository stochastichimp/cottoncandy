// @mu-release 1.0.0
/* A length of work as a person types it, in minutes: "3.5", "3:30", "3h 30m", "210m" and "3時間30分" are one, and so is
   the length as the page itself prints it, in any language ("7h, 30 Min.", "७ घं ३० मि"). And the three figures of one
   entry, where a change to any of them settles the other two. */
import { formatNumber, numberMarks } from "../core/format";

const DAY = 1440;
const HOURS = "h|hr|hrs|hour|hours|時間|小时|小時";
const MINUTES = "m|min|mins|minute|minutes|分|分钟|分鐘";

/* how a language writes a length: its own figures, and its words for an hour and a minute beside the ones above */
const writings = new Map<string, { plain: (text: string) => string; length: RegExp }>();
function writing(at?: string) {
  const known = at && writings.get(at);
  if (known) return known;
  const own = [...Array(10).keys()].map((n) => formatNumber(n, undefined, at));
  const { decimal } = numberMarks(at);
  const plain = (text: string) => {
    let said = text.normalize("NFKC").replace(/[\u200e\u200f\u061c]/g, "");
    if (own[1] !== "1") for (const [n, figure] of own.entries()) said = said.replaceAll(figure, String(n));
    // a comma between figures is a decimal, one after a word only parts the hours from the minutes
    if (decimal !== ".") said = said.replace(new RegExp(`(\\d)\\${decimal}(?=\\d)`, "g"), "$1.");
    return said.trim().toLowerCase().replace(/\s+/g, " ");
  };
  const words = (unit: "hour" | "minute", all: string) =>
    [
      ...new Set(
        (["narrow", "short", "long"] as const)
          .flatMap((unitDisplay) =>
            [1, 2, 3, 5, 30].map((n) => formatNumber(n, { style: "unit", unit, unitDisplay }, at)),
          )
          .map(plain)
          .filter((w) => /\d/.test(w))
          .map((w) => w.replace(/[\d\s]/g, "").replace(/\.$/, "")),
      ),
    ]
      .filter(Boolean)
      .map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .concat(all)
      .join("|");
  const made = {
    plain,
    // between the two a language may put a comma or its "and" (one word, with no figure in it)
    length: new RegExp(
      `^(?:(\\d+(?:\\.\\d+)?) ?(?:${words("hour", HOURS)})\\.?)?(?:[,،、]? ?(?:\\p{L}{1,3} ?)??(\\d+) ?(?:${words("minute", MINUTES)})?\\.?)?$`,
      "u",
    ),
  };
  if (at) writings.set(at, made);
  return made;
}

/** The minutes typed words mean, or null when they mean none. A bare number up to 24 is hours, past it minutes. */
export function parseLength(text: string, at?: string): number | null {
  const { plain, length } = writing(at);
  const said = plain(text);
  if (!said) return null;
  const clock = /^(\d{1,3}):([0-5]\d)$/.exec(said);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  if (/^\d+(\.\d+)?$/.test(said)) return Math.round(Number(said) <= 24 ? Number(said) * 60 : Number(said));
  const parts = length.exec(said);
  if (!parts || (parts[1] === undefined && parts[2] === undefined)) return null;
  return Math.round(Number(parts[1] ?? 0) * 60) + Number(parts[2] ?? 0);
}

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const written = (n: number) =>
  `${String(Math.floor((((n % DAY) + DAY) % DAY) / 60)).padStart(2, "0")}:${String(((n % 60) + 60) % 60).padStart(2, "0")}`;
/* from its start to its end, the pauses in it too */
const span = ({ start, end }: { start: string; end: string }) => (minutes(end) - minutes(start) + DAY) % DAY;

export type Stretch = { start: string; end: string; minutes: number };
/** One of the three changed: a start or an end changes the length, a length changes the end, each by as much; the
 *  pauses in it (longer from start to end than was worked) stay. An end before its start is the next day's. */
export function stretch(was: Stretch, change: { start: string } | { end: string } | { minutes: number }): Stretch {
  if ("minutes" in change)
    return { ...was, minutes: change.minutes, end: written(minutes(was.end) + change.minutes - was.minutes) };
  const next = { ...was, ...change };
  const paused = Math.max(0, (span(was) || (was.minutes && DAY)) - was.minutes);
  return { ...next, minutes: Math.max(0, span(next) - paused) };
}
