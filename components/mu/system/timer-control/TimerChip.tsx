"use client";
// @mu-release 1.0.0

/* The running timer small, for a top bar: its time and the project it is on open what you put in it (a TimerControl),
   and its stop stands beside it, so stopping is always one press. A stop that isn't saved keeps its time there, with a
   red dot and the way to save it again. */

import "../core/tokens.css";
import "./timer-control.css";
import { type ComponentProps, type ReactNode, useImperativeHandle, useRef } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "../core/icon/Icon";
import { RotateCcw, Stop } from "../core/icon/icons";
import { Key } from "../core/key/Key";
import { fill, useWords } from "../core/language";
import { Popover } from "../core/popover/Popover";
import { pauseTimer, type TimerValue } from "../core/timer/clock";
import { TimerReadout, type TimerReadoutProps } from "../core/timer/Timer";

/** Its words. A pack gives them as "timer-chip" (core-language), beside the control's. */
export const TIMER_CHIP_LABELS = {
  timer: "Timer",
  open: "Timer, {project}",
  stop: "Stop the timer",
  retry: "It isn't saved yet. Save it again",
};
export type TimerChipLabels = Partial<typeof TIMER_CHIP_LABELS>;

export type TimerChipProps = Omit<ComponentProps<"span">, "children"> &
  Pick<TimerReadoutProps, "offset" | "at"> & {
    timer: TimerValue;
    /** The project's name; the first to give way where the bar is narrow. */
    project?: string;
    /** When it was stopped (ms), while that stop isn't saved. */
    stoppedAt?: number;
    /** Stops it, or saves the stop again. */
    onStop: () => unknown;
    /** The stop is on its way. */
    busy?: boolean;
    /** The key that starts and stops it in your app ("T"), shown with the stop's name on a rest. */
    shortcut?: string;
    disabled?: boolean;
    reason?: string;
    labels?: TimerChipLabels;
    /** What it opens. */
    children: ReactNode;
  };

export function TimerChip({
  timer,
  offset,
  at,
  project = "",
  stoppedAt,
  onStop,
  busy,
  shortcut,
  disabled,
  reason,
  labels,
  children,
  className,
  ref,
  ...rest
}: TimerChipProps) {
  const w = useWords("timer-chip", TIMER_CHIP_LABELS, labels);
  const chip = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => chip.current as HTMLSpanElement, []);
  const held = stoppedAt !== undefined;
  return (
    <span data-slot="timer-chip" {...rest} ref={chip} data-mu-system="" className={cn("mu-timer-chip", className)}>
      <Popover
        align="end"
        // the whole chip's end, its stop with it
        anchor={chip}
        aria-label={w.timer}
        className="mu-timer-chip-card"
        trigger={
          <Key
            size={28}
            intent="ghost"
            aria-label={fill(w.open, { project })}
            more={<span className="mu-timer-chip-name">{project}</span>}
          >
            <TimerReadout value={held ? pauseTimer(timer, stoppedAt) : timer} offset={offset} at={at} />
          </Key>
        }
      >
        {children}
      </Popover>
      <Key
        size={24}
        intent="ghost"
        icon={<Icon icon={held ? RotateCcw : Stop} size={12} />}
        label={held ? w.retry : w.stop}
        shortcut={shortcut}
        dot={held ? "fail" : undefined}
        busy={busy}
        disabled={disabled}
        reason={reason}
        onClick={() => void onStop()}
      />
    </span>
  );
}
