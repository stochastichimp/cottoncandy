"use client";
// @mu-release 1.0.0

/* ══ Grip ══════════════════════════════════════════════════
   A handle that moves a figure by hand: the line between two shares, a
   limit across a chart, the end of a block of hours. It is a pill of 28 ×
   13 with two short lines across the way it goes, in the middle of a 52 × 32
   area that takes the press; it fills with the key's ink under the
   pointer, at 34 × 16. The figure follows the hand one step every `px`,
   from where it was taken, so it never jumps.

   It is a real slider: ↑ ↓ (or ← →) one step, Page Up and Page Down ten,
   Home and End to its ends. Upright, down is more, as the share above a
   grip grows when it is pulled down. Escape while it is held puts the
   figure back. `children` is a face of its own in place of the pill (a line
   down a chart, a flag with words). You place it (it stands where you put it) and you say what
   its figure means (`text`). */

import "../tokens.css";
import "./grip.css";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import { composing, focusBy } from "../input";
import { useLatest } from "../motion";

export type GripProps = Omit<ComponentPropsWithoutRef<"div">, "onChange" | "children" | "defaultValue"> & {
  /** A face of its own, in place of the pill: size the grip for it with your class. */
  children?: ReactNode;
  /** What it moves, for a screen reader ("Between Oak and Pine"). */
  label: string;
  value: number;
  /** Every step, as it happens. */
  onValueChange: (value: number) => void;
  min?: number;
  max?: number;
  /** One arrow's move; Page Up and Page Down move ten of them. */
  step?: number;
  /** How far the hand goes for one step, in px. */
  px?: number;
  /** A smaller step while the hand holds it; let go, it lands on a whole `step`. */
  fine?: number;
  orientation?: "vertical" | "horizontal";
  /** The figure in words ("14 in 100 above, 26 below"). */
  text?: string;
  /** Held in the hand, and let go. */
  onHold?: (held: boolean) => void;
};

export const Grip = forwardRef<HTMLDivElement, GripProps>(function Grip(
  {
    label,
    value,
    onValueChange,
    min = 0,
    max = 100,
    step = 1,
    px = 4,
    fine = step,
    orientation = "vertical",
    text,
    onHold,
    children,
    className,
    ...rest
  },
  ref,
) {
  const drop = useRef<(back: boolean) => void>(undefined);
  // the hand holds it across renders: each step goes to the newest handler
  const change = useLatest(onValueChange);
  const up = orientation === "vertical";
  const set = (n: number) => {
    const to = Math.min(max, Math.max(min, n));
    if (to !== value) onValueChange(to);
  };
  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button || !e.isPrimary) return;
    e.preventDefault();
    const el = e.currentTarget;
    const from = up ? e.clientY : e.clientX;
    const rtl = !up && getComputedStyle(el).direction === "rtl" ? -1 : 1;
    const was = value;
    let last = value;
    // its ends as they were when it was taken: a step never moves them
    const say = (n: number) => {
      const to = Math.min(max, Math.max(min, n));
      if (to !== last) change.current(to);
      last = to;
    };
    el.setPointerCapture?.(e.pointerId);
    focusBy(el);
    el.dataset.held = "";
    onHold?.(true);
    const move = (m: globalThis.PointerEvent) => {
      if (m.pointerId !== e.pointerId) return;
      say(was + Math.round((rtl * ((up ? m.clientY : m.clientX) - from) * step) / px / fine) * fine);
    };
    const end = (back: boolean) => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", letGo);
      el.removeEventListener("pointercancel", taken);
      delete el.dataset.held;
      drop.current = undefined;
      if (back) say(was);
      else if (fine !== step) say(min + Math.round((last - min) / step) * step);
      onHold?.(false);
    };
    const letGo = () => end(false);
    const taken = () => end(true);
    drop.current = end;
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", letGo);
    el.addEventListener("pointercancel", taken);
  };
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (composing(e)) return;
    if (e.key === "Escape" && drop.current) {
      e.preventDefault();
      e.stopPropagation();
      return drop.current(true);
    }
    const way = !up && getComputedStyle(e.currentTarget).direction === "rtl" ? -1 : 1;
    const by = {
      ArrowDown: up ? step : -step,
      ArrowUp: up ? -step : step,
      ArrowRight: way * step,
      ArrowLeft: -way * step,
      PageDown: (up ? 10 : -10) * step,
      PageUp: (up ? -10 : 10) * step,
      Home: min - value,
      End: max - value,
    }[e.key];
    if (by === undefined) return;
    e.preventDefault();
    set(value + by);
  };
  return (
    <div
      {...rest}
      ref={ref}
      role="slider"
      tabIndex={0}
      data-mu-system="core"
      data-slot="grip"
      data-orientation={orientation}
      data-own={children != null || undefined}
      aria-label={label}
      aria-orientation={orientation}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={value}
      aria-valuetext={text}
      className={cn("mu-grip", className)}
      onPointerDown={down}
      onKeyDown={key}
    >
      {children}
    </div>
  );
});
