// @mu-release 1.0.0
/* A length of work as a person types it, in minutes: "3.5", "3:30", "3h 30m", "210m" and "3時間30分" are one. And the
   three figures of one entry, where a change to any of them settles the other two. */
import { numberMarks } from "../core/format";

const DAY = 1440;

/** The minutes typed words mean, or null when they mean none. A bare number up to 24 is hours, past it minutes. */
export function parseLength(text: string, at?: string): number | null {
  const { decimal } = numberMarks(at);
  const said = text.normalize("NFKC").trim().toLowerCase().replaceAll(decimal, ".").replace(/\s+/g, " ");
  if (!said) return null;
  const clock = /^(\d{1,3}):([0-5]\d)$/.exec(said);
  if (clock) return Number(clock[1]) * 60 + Number(clock[2]);
  if (/^\d+(\.\d+)?$/.test(said)) return Math.round(Number(said) <= 24 ? Number(said) * 60 : Number(said));
  const parts =
    /^(?:(\d+(?:\.\d+)?) ?(?:h|hr|hrs|hour|hours|時間|小时|小時))? ?(?:(\d+) ?(?:m|min|mins|minute|minutes|分|分钟|分鐘)?)?$/.exec(
      said,
    );
  if (!parts || (parts[1] === undefined && parts[2] === undefined)) return null;
  return Math.round(Number(parts[1] ?? 0) * 60) + Number(parts[2] ?? 0);
}

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
const written = (n: number) =>
  `${String(Math.floor((((n % DAY) + DAY) % DAY) / 60)).padStart(2, "0")}:${String(((n % 60) + 60) % 60).padStart(2, "0")}`;

export type Stretch = { start: string; end: string; minutes: number };
/** One of the three changed: a start or an end changes the length, a length changes the end. An end before its start is
 *  the next day's. */
export function stretch(was: Stretch, change: { start: string } | { end: string } | { minutes: number }): Stretch {
  if ("minutes" in change)
    return { ...was, minutes: change.minutes, end: written(minutes(was.start) + change.minutes) };
  const next = { ...was, ...change };
  return { ...next, minutes: (minutes(next.end) - minutes(next.start) + DAY) % DAY };
}
