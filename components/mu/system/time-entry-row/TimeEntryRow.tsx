"use client";
// @mu-release 1.0.0

/* ══ Time entry row ═════════════════════════════════════════
   One stretch of logged work: what it was, when and how long, changed in place.

   The project is the edge: 3 of its colour down the start, the only
   colour in the row, so a day reads by its edges before its words. What
   was done stands over the project, how long over when.

   A press anywhere opens it where it stands: what you did, and from, to
   and how long, three figures of which any one settles the others (a
   new length moves the end, and a pause in it stays). An overlap is said
   on the row, with how much of it counts twice, and put right in the
   same place. A figure left alone is saved as it was. Hours on an
   invoice that went out say which one and stay as they are.

   A timer that still runs is the same row with its live time in green:
   core/timer's own readout, so it ticks with every other on the page. */

import "../core/tokens.css";
import "./time-entry-row.css";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { useAction } from "../core/action";
import { Field } from "../core/field/Field";
import { formatDuration, formatTime } from "../core/format";
import { Icon } from "../core/icon/Icon";
import { Trash2 } from "../core/icon/icons";
import { focusBy, refusedIn } from "../core/input";
import { Key } from "../core/key/Key";
import { fill, useWords } from "../core/language";
import { useLocale } from "../core/locale";
import { TimeField } from "../core/time-field/TimeField";
import { TimerReadout, type TimerReadoutProps } from "../core/timer/Timer";
import { parseLength, type Stretch, stretch } from "./length";

export { parseLength, type Stretch, stretch } from "./length";

/** Its words. A pack gives them as "time-entry-row" (core-language). */
export const TIME_ENTRY_ROW_LABELS = {
  /** The key over the row, for a reader: {note} is what was done. */
  open: "{note}, {project}, {length}. Change it",
  range: "{from} to {to}",
  since: "Since {time}",
  /** {length} in whole words: "2 hours". */
  overlap: "Overlaps by {length}",
  locked: "On {invoice}, locked",
  drafted: "It's on draft {invoice}. Take it off there first.",
  /** What stands where nothing was written. */
  noNote: "No description",
  note: "What you did",
  from: "From",
  to: "To",
  length: "Length",
  lengthError: "Try 1h 30m",
  delete: "Delete it",
  more: "More",
  moreName: "Change its project, its day or whether it is billed",
  cancel: "Cancel",
  save: "Save",
  failed: "It isn't saved. What you changed is still here.",
};
export type TimeEntryRowLabels = Partial<typeof TIME_ENTRY_ROW_LABELS>;

/** What a save hands over. `start` and `end` are "HH:MM" where the work was done; an `end` before its `start` is the
 *  next day's. */
export type TimeEntryChange = Stretch & { note: string };

export type TimeEntryRowProps = Omit<ComponentProps<"div">, "children" | "color"> & {
  /** What was done. */
  note: string;
  project: string;
  /** The project's colour, any CSS colour. Left out, a neutral edge. */
  color?: string;
  /** Worked, without the pauses. */
  minutes?: number;
  /** "HH:MM" */
  start?: string;
  end?: string;
  /** The line under the length, in place of when it was ("18 Dec", a customer). */
  when?: ReactNode;
  /** What stands where the length does ("£120 an hour"). */
  figure?: ReactNode;
  /** It still runs: the timer's own value and clock, and since when ("12:18"). */
  timer?: Pick<TimerReadoutProps, "value" | "offset" | "at"> & { since?: string };
  /** Minutes it shares with another of the same person's. */
  overlap?: number;
  /** The number of the sent invoice it is on: it can't be changed. */
  lockedBy?: string;
  /** The number of the draft it is on: it can't be changed until it is taken off there. */
  draftedOn?: string;
  /** Open for changes: held by the host with `onEditingChange`, or its own. */
  editing?: boolean;
  defaultEditing?: boolean;
  onEditingChange?: (editing: boolean) => void;
  /** Left out, the row is only read. A promise keeps Save busy; a refusal keeps the form open and says so. */
  onSave?: (change: TimeEntryChange) => unknown;
  onDelete?: () => unknown;
  /** What the row's own form has no room for (its project, its day, whether it is billed), in a form of yours: handed
   *  what stands in this one, saved or not. Left out, there is no More. */
  onMore?: (change: TimeEntryChange) => void;
  labels?: TimeEntryRowLabels;
  /** A refused press, once; never rethrown. */
  onActionError?: (error: unknown) => unknown;
};

const clock = (time: string, at: string) =>
  formatTime(new Date(2000, 0, 1, Number(time.slice(0, 2)), Number(time.slice(3, 5))), { timeStyle: "short" }, at);

export function TimeEntryRow({
  note,
  project,
  color,
  minutes = 0,
  start,
  end,
  when,
  figure,
  timer,
  overlap,
  lockedBy,
  draftedOn,
  editing,
  defaultEditing = false,
  onEditingChange,
  onSave,
  onDelete,
  onMore,
  labels,
  onActionError,
  className,
  style,
  ref,
  ...rest
}: TimeEntryRowProps) {
  const w = useWords("time-entry-row", TIME_ENTRY_ROW_LABELS, labels);
  const at = useLocale();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const [own, setOwn] = useState(defaultEditing);
  const may = !!onSave && !lockedBy && !draftedOn && !timer && !!start && !!end;
  const open = may && (editing ?? own);
  const back = useRef(false);
  const setOpen = (next: boolean) => {
    back.current = !next;
    if (editing === undefined) setOwn(next);
    onEditingChange?.(next);
  };
  // shut again, the focus is on the row it came from
  useEffect(() => {
    if (open || !back.current) return;
    back.current = false;
    focusBy(root.current?.querySelector<HTMLElement>(".mu-time-entry-row-open"));
  }, [open]);

  const length = (n: number, style: "narrow" | "long" = "narrow") => formatDuration(n * 60, style, at);
  const title = note || w.noNote;
  const shell = {
    ref: root,
    "data-mu-system": "",
    "data-running": timer ? "" : undefined,
    "data-editing": open || undefined,
    "data-locked": lockedBy ? "" : undefined,
    style: { "--time-entry-row-c": color, ...style } as CSSProperties,
    className: cn("mu-time-entry-row", className),
  };
  if (open)
    return (
      <div data-slot="time-entry-row" {...rest} {...shell}>
        <Edit
          was={{ note, start, end, minutes }}
          w={w}
          at={at}
          root={root}
          onSave={onSave}
          onDelete={onDelete}
          onMore={onMore}
          onActionError={onActionError}
          onClose={() => setOpen(false)}
        />
      </div>
    );
  const words = (time?: string) => time && clock(time, at);
  const [since, from, to] = [words(timer?.since), words(start), words(end)];
  const line = when ?? (timer ? since && fill(w.since, { time: since }) : from && to && fill(w.range, { from, to }));
  return (
    <div data-slot="time-entry-row" {...rest} {...shell}>
      <span className="mu-time-entry-row-words">
        {may ? (
          <Key
            size={24}
            intent="ghost"
            className="mu-time-entry-row-open"
            aria-label={fill(w.open, { note: title, project, length: length(minutes, "long") })}
            onClick={() => setOpen(true)}
          >
            {title}
          </Key>
        ) : (
          <span dir="auto">{title}</span>
        )}
        <span className="mu-time-entry-row-sub" dir="auto">
          {project}
        </span>
        {!!overlap && !lockedBy && (
          <span className="mu-time-entry-row-clash">{fill(w.overlap, { length: length(overlap, "long") })}</span>
        )}
        {(lockedBy || draftedOn) && (
          <span className="mu-time-entry-row-sub">
            {fill(lockedBy ? w.locked : w.drafted, { invoice: lockedBy ?? draftedOn ?? "" })}
          </span>
        )}
      </span>
      <span className="mu-time-entry-row-end">
        <span className="mu-time-entry-row-figure">
          {figure ??
            (timer ? (
              <TimerReadout value={timer.value} offset={timer.offset} at={timer.at} dot={false} short />
            ) : (
              length(minutes)
            ))}
        </span>
        {line && <span className="mu-time-entry-row-sub">{line}</span>}
      </span>
    </div>
  );
}

function Edit({
  was,
  w,
  at,
  root,
  onSave,
  onDelete,
  onMore,
  onActionError,
  onClose,
}: {
  was: TimeEntryChange;
  w: typeof TIME_ENTRY_ROW_LABELS;
  at: string;
  root: { current: HTMLDivElement | null };
  onSave: (change: TimeEntryChange) => unknown;
  onDelete?: () => unknown;
  onMore?: (change: TimeEntryChange) => void;
  onActionError?: (error: unknown) => unknown;
  onClose: () => void;
}) {
  const id = useId();
  const [note, setNote] = useState(was.note);
  const [times, setTimes] = useState<Stretch>({ start: was.start, end: was.end, minutes: was.minutes });
  // the length keeps what is typed until it is left; left alone it is the minutes, never its own words read back
  const [typed, setTyped] = useState<string>();
  const read = typed === undefined ? times.minutes : parseLength(typed, at);
  const wrong = read === null || ((!read || read > 24 * 60) && read !== was.minutes);
  // the three figures as they stand, with a length that is still in its field
  const now = read === null || wrong ? times : stretch(times, { minutes: read });
  const settle = (next: Stretch) => {
    // what is changed while its save is out would go as the form shuts
    if (busy) return;
    setTimes(next);
    setTyped(undefined);
  };
  const say = { onError: onActionError, root, words: { failed: w.failed } };
  const save = useAction(onSave, say);
  const remove = useAction(onDelete, say);
  const busy = save.busy || remove.busy;
  const first = useRef<HTMLInputElement>(null);
  useEffect(() => focusBy(first.current), []);
  return (
    <form
      className="mu-time-entry-row-form"
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (wrong || busy || refusedIn(e.currentTarget)) return;
        if (await save.run({ ...now, note: note.trim() })) onClose();
      }}
    >
      <Field ref={first} label={w.note} value={note} readOnly={busy} onChange={(e) => setNote(e.target.value)} />
      <div className="mu-time-entry-row-times">
        <TimeField label={w.from} value={times.start} onValueChange={(t) => t && settle(stretch(now, { start: t }))} />
        <TimeField label={w.to} value={times.end} onValueChange={(t) => t && settle(stretch(now, { end: t }))} />
        <Field
          label={w.length}
          value={typed ?? formatDuration(times.minutes * 60, "narrow", at)}
          readOnly={busy}
          aria-describedby={wrong ? `${id}w` : undefined}
          aria-invalid={wrong || undefined}
          onChange={(e) => setTyped(e.target.value)}
          onBlur={() => !wrong && settle(now)}
        />
      </div>
      {(wrong || save.failed) && (
        <p id={`${id}w`} className="mu-time-entry-row-wrong">
          {wrong ? w.lengthError : w.failed}
        </p>
      )}
      <div className="mu-time-entry-row-keys">
        {onDelete && (
          <Key
            size={28}
            intent="ghost"
            icon={<Icon icon={Trash2} size={14} />}
            label={w.delete}
            busy={remove.busy}
            disabled={save.busy}
            onClick={() => void remove.run()}
          />
        )}
        {onMore && (
          <Key
            size={28}
            intent="ghost"
            aria-label={w.moreName}
            disabled={busy || wrong}
            onClick={() => onMore({ ...now, note: note.trim() })}
          >
            {w.more}
          </Key>
        )}
        <span />
        <Key size={28} intent="ghost" disabled={busy} onClick={onClose}>
          {w.cancel}
        </Key>
        <Key size={28} intent="solid" type="submit" busy={save.busy} disabled={remove.busy}>
          {w.save}
        </Key>
      </div>
    </form>
  );
}
