"use client";
// @mu-release 1.0.0

/* ══ Timer control ══════════════════════════════════════════
   The running timer: pick a project, start, pause, stop, and say what happened while the page was closed.

   Three slim rows, 105 tall in a popover and the same on a phone: the work
   with its time at the end, what it is for and since when, then the day so
   far (`total`) beside two keys. The figure is core/timer's readout, so it
   is the same second as the one in the top bar and nothing here counts.

   With no timer it is a form of two fields and Start. While one runs the
   keys are Pause and Stop; paused, they are Throw it away and Carry on,
   and the pencil beside its start opens the same form on what it is on
   and when it began;
   so the solid key is always the one that keeps the work going to its
   end. The line says what a person would ask: since when, that the time
   the page was closed is in it, or that a stop isn't saved yet. */

import "../core/tokens.css";
import "./timer-control.css";
import { type ComponentProps, type ReactNode, useImperativeHandle, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/utils";
import { useAction } from "../core/action";
import { Field } from "../core/field/Field";
import { formatTime } from "../core/format";
import { Icon } from "../core/icon/Icon";
import { Pause, Pencil, Play, Stop } from "../core/icon/icons";
import { focusBy } from "../core/input";
import { Key } from "../core/key/Key";
import { fill, useWords } from "../core/language";
import { useLocale } from "../core/locale";
import { Select, SelectItem } from "../core/select/Select";
import { TimeField } from "../core/time-field/TimeField";
import { TimerReadout, type TimerReadoutProps } from "../core/timer/Timer";

/** Its words. A pack gives them as "timer-control" (core-language). */
export const TIMER_CONTROL_LABELS = {
  since: "Since {time}",
  /** It ran on while no page was open. */
  kept: "Since {time}, and through the time this page was closed",
  paused: "Paused at {time}",
  pausedPlain: "Paused",
  /** Stopped here, and the entry hasn't reached the host. */
  unsaved: "Stopped at {time}, not saved yet",
  unsavedPlain: "Stopped, not saved yet",
  pause: "Pause",
  stop: "Stop",
  drop: "Throw it away",
  resume: "Carry on",
  retry: "Save it again",
  project: "Project",
  pick: "Pick a project",
  note: "What you're doing",
  start: "Start",
  /** Its project, its words and its start, changed while it runs. */
  change: "Change",
  began: "Started",
  save: "Save",
  cancel: "Cancel",
  failed: "That didn't go through. The timer is as it was.",
};
export type TimerControlLabels = Partial<typeof TIMER_CONTROL_LABELS>;

export type TimerControlProject = {
  id: string;
  name: string;
  customer?: string;
  /** Any CSS colour, for its edge and its swatch. */
  color?: string;
  /** "£120 an hour", as the host writes it. */
  rate?: string;
};

export type TimerControlChange = { project?: string; note?: string; since?: string };

export type TimerControlProps = Omit<ComponentProps<"div">, "children"> &
  Pick<TimerReadoutProps, "offset" | "at"> & {
    /** The timer's own value (core/timer); null while none runs. */
    timer: TimerReadoutProps["value"];
    /** The projects to start on, and the one a timer is on. */
    projects: readonly TimerControlProject[];
    /** The timer's project, by id; with no timer, the one the form starts from. */
    project?: string;
    note?: string;
    /** When it was started, "HH:MM". */
    since?: string;
    /** When it was paused, or stopped without being saved, "HH:MM". */
    until?: string;
    /** The day so far, beside the keys while it runs: "7h 42m today". */
    total?: ReactNode;
    /** `kept`: it ran on while the page was closed. `unsaved`: it was stopped, and the entry is still only here. */
    news?: "kept" | "unsaved";
    onStart?: (input: { project: string; note: string }) => unknown;
    /** What it is on, its words, or when it began ("HH:MM"), changed while it runs or is paused: only what changed. */
    onEdit?: (change: TimerControlChange) => unknown;
    /** The latest it can have begun, "HH:MM": now, when it began today. */
    latest?: string;
    onPause?: () => unknown;
    onResume?: () => unknown;
    onStop?: () => unknown;
    onDrop?: () => unknown;
    /** Saves a stopped one again. */
    onRetry?: () => unknown;
    disabled?: boolean;
    reason?: string;
    labels?: TimerControlLabels;
    /** A refused press, once; never rethrown. */
    onActionError?: (error: unknown) => unknown;
  };

const clock = (time: string, at: string) =>
  formatTime(new Date(2000, 0, 1, Number(time.slice(0, 2)), Number(time.slice(3, 5))), { timeStyle: "short" }, at);

export function TimerControl({
  timer,
  offset,
  at: fixed,
  projects,
  project,
  note = "",
  since,
  until,
  total,
  news,
  onStart,
  onEdit,
  latest,
  onPause,
  onResume,
  onStop,
  onDrop,
  onRetry,
  disabled,
  reason,
  labels,
  onActionError,
  className,
  ref,
  ...rest
}: TimerControlProps) {
  const w = useWords("timer-control", TIMER_CONTROL_LABELS, labels);
  const at = useLocale();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const [picked, setPicked] = useState(project ?? "");
  const [doing, setDoing] = useState(note);
  const [began, setBegan] = useState(since ?? null);
  // what the form opened with: only what was changed in it goes, over what may have changed elsewhere since
  const [from, setFrom] = useState({ project, note, since });
  const [editing, setEditing] = useState(false);
  const say = { onError: onActionError, root, words: { failed: w.failed } };
  const start = useAction(onStart, say);
  const edit = useAction(onEdit, say);
  const pause = useAction(onPause, say);
  const resume = useAction(onResume, say);
  const stop = useAction(onStop, say);
  const drop = useAction(onDrop, say);
  const retry = useAction(onRetry, say);
  const all = [start, edit, pause, resume, stop, drop, retry];
  const busy = all.some((a) => a.busy);
  const held = (a: typeof start) => ({
    size: 28 as const,
    busy: a.busy,
    disabled: disabled || (busy && !a.busy),
    reason,
  });
  const shell = {
    ref: root,
    "data-mu-system": "",
    className: cn("mu-timer-control", className),
  };

  // the form takes the focus as it opens, and the pencil has it back
  const swap = (to: boolean) => {
    if (to) {
      setPicked(project ?? "");
      setDoing(note);
      setBegan(since ?? null);
      setFrom({ project, note, since });
    }
    flushSync(() => setEditing(to));
    focusBy(root.current?.querySelector<HTMLElement>(to ? "form button" : ".mu-timer-control-edit"));
  };

  if (!timer || (editing && onEdit && news !== "unsaved")) {
    const on = projects.some((p) => p.id === picked) ? picked : "";
    const send = async () => {
      if (!timer) return start.run({ project: on, note: doing.trim() });
      const change: TimerControlChange = {
        ...(on !== from.project && { project: on }),
        ...(doing.trim() !== from.note && { note: doing.trim() }),
        ...(began && began !== from.since && { since: began }),
      };
      if (!Object.keys(change).length || (await edit.run(change))) swap(false);
    };
    return (
      <div data-slot="timer-control" {...rest} {...shell} data-idle={timer ? undefined : ""}>
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            // a time that can't be taken says so on its own line
            if (on && !busy && !disabled && e.currentTarget.checkValidity()) void send();
          }}
        >
          <Select
            label={w.project}
            placeholder={w.pick}
            items={Object.fromEntries(projects.map((p) => [p.id, p.name]))}
            value={on || null}
            onValueChange={(v) => v && setPicked(v as string)}
            disabled={disabled}
          >
            {projects.map((p) => (
              <SelectItem
                key={p.id}
                value={p.id}
                description={p.customer}
                icon={<span className="mu-timer-control-dot" style={{ background: p.color }} />}
              >
                {p.name}
              </SelectItem>
            ))}
          </Select>
          <Field
            label={w.note}
            value={doing}
            onChange={(e) => setDoing(e.target.value)}
            disabled={disabled}
            readOnly={busy}
          />
          {timer && since && (
            <TimeField
              label={w.began}
              value={began}
              onValueChange={setBegan}
              max={latest}
              required
              disabled={disabled}
            />
          )}
          <div className="mu-timer-control-keys">
            {timer && (
              <Key {...held(edit)} busy={false} disabled={busy} intent="ghost" onClick={() => swap(false)}>
                {w.cancel}
              </Key>
            )}
            <Key
              {...held(timer ? edit : start)}
              intent="solid"
              type="submit"
              icon={timer ? undefined : <Icon icon={Play} size={14} />}
              disabled={disabled || !on}
              reason={reason ?? (on ? undefined : w.pick)}
            >
              {timer ? w.save : w.start}
            </Key>
          </div>
        </form>
      </div>
    );
  }

  const paused = timer.startedAt === null;
  const mine = projects.find((p) => p.id === project);
  const time = (hhmm?: string) => {
    const words = hhmm && clock(hhmm, at);
    return words && { time: words };
  };
  const [now, then] = [time(since), time(until)];
  const line =
    news === "unsaved"
      ? then
        ? fill(w.unsaved, then)
        : w.unsavedPlain
      : paused
        ? then
          ? fill(w.paused, then)
          : w.pausedPlain
        : now && fill(news === "kept" ? w.kept : w.since, now);
  const what = note || mine?.name;
  return (
    <div data-slot="timer-control" {...rest} {...shell} data-paused={paused || undefined} data-news={news}>
      <div className="mu-timer-control-task">
        {what && (
          <span dir="auto" className="mu-timer-control-what">
            {what}
          </span>
        )}
        <TimerReadout value={timer} offset={offset} at={fixed} size={16} />
      </div>
      {(mine || line) && (
        <div className="mu-timer-control-about">
          <p key={line} className="mu-timer-control-line">
            {mine && note && (
              <span className="mu-timer-control-on">
                <span className="mu-timer-control-dot" style={{ background: mine.color }} />
                <span dir="auto">{mine.name}</span>
              </span>
            )}
            {line && <span className="mu-timer-control-since">{line}</span>}
          </p>
          {onEdit && news !== "unsaved" && (
            <Key
              size={24}
              intent="ghost"
              className="mu-timer-control-edit"
              icon={<Icon icon={Pencil} size={14} />}
              label={w.change}
              disabled={disabled || busy}
              reason={reason}
              onClick={() => swap(true)}
            />
          )}
        </div>
      )}
      <div className="mu-timer-control-keys">
        {total != null && !paused && <span className="mu-timer-control-total">{total}</span>}
        {news === "unsaved" ? (
          <Key {...held(retry)} intent="solid" onClick={() => void retry.run()}>
            {w.retry}
          </Key>
        ) : paused ? (
          <>
            {onDrop && (
              <Key {...held(drop)} intent="ghost" onClick={() => void drop.run()}>
                {w.drop}
              </Key>
            )}
            <Key
              {...held(resume)}
              intent="solid"
              icon={<Icon icon={Play} size={14} />}
              onClick={() => void resume.run()}
            >
              {w.resume}
            </Key>
          </>
        ) : (
          <>
            {onPause && (
              <Key
                {...held(pause)}
                intent="ghost"
                icon={<Icon icon={Pause} size={14} />}
                onClick={() => void pause.run()}
              >
                {w.pause}
              </Key>
            )}
            <Key {...held(stop)} intent="solid" icon={<Icon icon={Stop} size={12} />} onClick={() => void stop.run()}>
              {w.stop}
            </Key>
          </>
        )}
      </div>
    </div>
  );
}
