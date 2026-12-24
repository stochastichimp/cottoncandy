"use client";
// @mu-release 1.0.0

/* ══ Timer control ══════════════════════════════════════════
   The running timer at full size: pick a project, start, pause, stop, and say what happened while the page was closed.

   One figure, one line under it, the work it is on, two keys. The figure
   is core/timer's readout, so it is the same second as the one in the
   top bar and nothing here counts.

   With no timer it is a form of two fields and Start. While one runs the
   keys are Pause and Stop; paused, they are Throw it away and Carry on,
   so the solid key is always the one that keeps the work going to its
   end. The line says what a person would ask: since when, that the time
   the page was closed is in it, or that a stop isn't saved yet. */

import "../core/tokens.css";
import "./timer-control.css";
import { type ComponentProps, type ReactNode, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useAction } from "../core/action";
import { Field } from "../core/field/Field";
import { usePhone } from "../core/float";
import { formatTime } from "../core/format";
import { Icon } from "../core/icon/Icon";
import { Pause, Play, Square } from "../core/icon/icons";
import { Key } from "../core/key/Key";
import { fill, useWords } from "../core/language";
import { useLocale } from "../core/locale";
import { Select, SelectItem } from "../core/select/Select";
import { TimerReadout, type TimerReadoutProps } from "../core/timer/Timer";
import { TimeEntryRow } from "../time-entry-row/TimeEntryRow";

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
    /** `kept`: it ran on while the page was closed. `unsaved`: it was stopped, and the entry is still only here. */
    news?: "kept" | "unsaved";
    onStart?: (input: { project: string; note: string }) => unknown;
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
  news,
  onStart,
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
  // to a thumb: the keys fill the width, what you came for first and the quiet one under it
  const phone = usePhone();
  const order = (keys: ReactNode[]) => (phone ? keys.reverse() : keys);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const [picked, setPicked] = useState(project ?? "");
  const [doing, setDoing] = useState(note);
  const say = { onError: onActionError, root, words: { failed: w.failed } };
  const start = useAction(onStart, say);
  const pause = useAction(onPause, say);
  const resume = useAction(onResume, say);
  const stop = useAction(onStop, say);
  const drop = useAction(onDrop, say);
  const retry = useAction(onRetry, say);
  const all = [start, pause, resume, stop, drop, retry];
  const busy = all.some((a) => a.busy);
  const held = (a: typeof start) => ({
    size: phone ? (40 as const) : (32 as const),
    busy: a.busy,
    disabled: disabled || (busy && !a.busy),
    reason,
  });
  const shell = {
    ref: root,
    "data-mu-system": "",
    className: cn("mu-timer-control", className),
  };

  if (!timer) {
    const on = projects.some((p) => p.id === picked) ? picked : "";
    return (
      <div data-slot="timer-control" {...rest} {...shell} data-idle="">
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            if (on && !busy && !disabled) void start.run({ project: on, note: doing.trim() });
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
          <Field label={w.note} value={doing} onChange={(e) => setDoing(e.target.value)} disabled={disabled} />
          <div className="mu-timer-control-keys" data-stack={phone || undefined}>
            <Key
              {...held(start)}
              intent="solid"
              type="submit"
              icon={<Icon icon={Play} size={14} />}
              disabled={disabled || !on}
              reason={reason ?? (on ? undefined : w.pick)}
            >
              {w.start}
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
  return (
    <div data-slot="timer-control" {...rest} {...shell} data-paused={paused || undefined} data-news={news}>
      <div>
        <TimerReadout value={timer} offset={offset} at={fixed} size={32} />
        {line && (
          <p key={line} className="mu-timer-control-line">
            {line}
          </p>
        )}
      </div>
      {mine && (
        <TimeEntryRow
          note={note}
          project={mine.name}
          color={mine.color}
          figure={mine.rate}
          when={mine.customer ?? " "}
        />
      )}
      <div className="mu-timer-control-keys" data-stack={phone || undefined}>
        {news === "unsaved" ? (
          <Key {...held(retry)} intent="solid" onClick={() => void retry.run()}>
            {w.retry}
          </Key>
        ) : paused ? (
          order([
            onDrop && (
              <Key key="quiet" {...held(drop)} intent="ghost" onClick={() => void drop.run()}>
                {w.drop}
              </Key>
            ),
            <Key
              key="main"
              {...held(resume)}
              intent="solid"
              icon={<Icon icon={Play} size={14} />}
              onClick={() => void resume.run()}
            >
              {w.resume}
            </Key>,
          ])
        ) : (
          order([
            onPause && (
              <Key
                key="quiet"
                {...held(pause)}
                intent="ghost"
                icon={<Icon icon={Pause} size={14} />}
                onClick={() => void pause.run()}
              >
                {w.pause}
              </Key>
            ),
            <Key
              key="main"
              {...held(stop)}
              intent="solid"
              icon={<Icon icon={Square} size={12} />}
              onClick={() => void stop.run()}
            >
              {w.stop}
            </Key>,
          ])
        )}
      </div>
    </div>
  );
}
