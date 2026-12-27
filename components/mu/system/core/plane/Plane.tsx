"use client";
// @mu-release 1.0.0

/* ══ Plane ═════════════════════════════════════════════════
   Two numbers at once, on a field: one across and one up, a point a
   hand drags and the keys move, a slider in two ways. It draws a well
   and a 16 ink thumb in a card ring with a soft drop, so it reads on any
   paint; what the field shows under the thumb is the host's (a gradient, a
   canvas), as `children`. A press jumps the thumb to the hand and a drag
   follows it exactly, between steps too; `onCommit` fires when the hand
   lets go. The arrows move a step, ArrowLeft and ArrowRight across (they
   mirror under dir="rtl") and ArrowUp and ArrowDown up; Shift+arrow moves
   `largeStep`, the page keys move it across as a slider's do, and Home and
   End go to the ends across; the ends stop it. A key's move is its commit.
   It is one Tab stop, a `slider` whose value is the one across, and it
   says both in words (`format`, "hue 260°, lightness 62%"). Off, it is
   at 0.45, still a Tab stop, and moves for nothing. While an input method
   composes, its keys move nothing. Nothing of its own moves, so reduced
   motion changes nothing. */

import "../tokens.css";
import "./plane.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";
import { useValue } from "../float";
import { composing, focusBy } from "../input";

/** A point: [across, up]. */
export type PlanePoint = [number, number];

export type PlaneProps = Omit<ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange" | "dir" | "children"> & {
  /** The point (controlled, with onValueChange). */
  value?: PlanePoint;
  /** The point at first (uncontrolled); the least of each without one. */
  defaultValue?: PlanePoint;
  /** Every move, as it happens (a drag tells it on each move, between steps too). */
  onValueChange?: (value: PlanePoint) => void;
  /** When a drag lets go, or a key moves it: the point to act on. */
  onCommit?: (value: PlanePoint) => void;
  /** The least of each, [across, up]. */
  min?: PlanePoint;
  /** The most of each, [across, up]. */
  max?: PlanePoint;
  /** One arrow's move, each way. */
  step?: PlanePoint;
  /** Shift+arrow's move, each way (the page keys move it across): ten steps without one. */
  largeStep?: PlanePoint;
  /** Its name, said with its value. */
  "aria-label": string;
  /** How the point reads in words, both ways ("hue 260°, lightness 62%"). */
  format?: (value: PlanePoint) => string;
  /** What the field shows under the thumb: a painted field (a gradient, a canvas). */
  children?: ReactNode;
  /** A class for the thumb (a host's own hook). */
  thumbClassName?: string;
  /** Moves for nothing (still a Tab stop, at 0.45). */
  disabled?: boolean;
};

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

export const Plane = forwardRef<HTMLDivElement, PlaneProps>(function Plane(
  {
    value,
    defaultValue,
    onValueChange,
    onCommit,
    min = [0, 0],
    max = [100, 100],
    step = [1, 1],
    largeStep,
    format,
    children,
    thumbClassName,
    disabled,
    className,
    style,
    ...rest
  },
  ref,
) {
  const [now, hold] = useValue<PlanePoint>(value, defaultValue ?? min, onValueChange);
  const [x, y] = now;
  const big = largeStep ?? [step[0] * 10, step[1] * 10];
  const fit = (p: PlanePoint): PlanePoint => [clamp(p[0], min[0], max[0]), clamp(p[1], min[1], max[1])];
  const share = (v: number, i: 0 | 1) => (v - min[i]) / (max[i] - min[i] || 1);
  const rtl = (el: Element) => getComputedStyle(el).direction === "rtl";
  // a key moves a step (Shift: the large step), and that move is its commit; the ends stop it
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (composing(e) || disabled) return;
    const flip = rtl(e.currentTarget) ? -1 : 1;
    const sx = (e.shiftKey ? big[0] : step[0]) * flip;
    const sy = e.shiftKey ? big[1] : step[1];
    const to: Record<string, PlanePoint> = {
      ArrowRight: [x + sx, y],
      ArrowLeft: [x - sx, y],
      ArrowUp: [x, y + sy],
      ArrowDown: [x, y - sy],
      PageUp: [x + big[0], y],
      PageDown: [x - big[0], y],
      Home: [min[0], y],
      End: [max[0], y],
    };
    const p = to[e.key];
    if (!p) return;
    e.preventDefault();
    const next = fit([+p[0].toFixed(10), +p[1].toFixed(10)]);
    hold(next);
    onCommit?.(next);
  };
  // a press jumps the thumb to the hand, a drag follows it exactly; letting go is the commit
  const press = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button || !e.isPrimary || disabled) return;
    e.preventDefault();
    const el = e.currentTarget;
    focusBy(el);
    el.setPointerCapture(e.pointerId);
    const flip = rtl(el);
    const at = (ev: { clientX: number; clientY: number }): PlanePoint => {
      const b = el.getBoundingClientRect();
      const across = clamp((ev.clientX - b.left) / (b.width || 1), 0, 1);
      const up = 1 - clamp((ev.clientY - b.top) / (b.height || 1), 0, 1);
      return [min[0] + (flip ? 1 - across : across) * (max[0] - min[0]), min[1] + up * (max[1] - min[1])];
    };
    // a press on the thumb where it stands (within a pixel) keeps the value; only the drag then moves it
    const b = el.getBoundingClientRect();
    const [px, py] = at(e);
    const still =
      Math.abs(((px - x) / (max[0] - min[0] || 1)) * b.width) < 1 &&
      Math.abs(((py - y) / (max[1] - min[1] || 1)) * b.height) < 1;
    let last: PlanePoint = still ? now : [px, py];
    if (!still) hold(last);
    const move = (m: globalThis.PointerEvent) => {
      if (m.pointerId !== e.pointerId) return;
      last = at(m);
      hold(last);
    };
    const up = (u: globalThis.PointerEvent) => {
      if (u.pointerId !== e.pointerId) return;
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      onCommit?.(last);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
  };
  return (
    <div
      data-slot="plane"
      {...rest}
      ref={ref}
      data-mu-system="core"
      role="slider"
      tabIndex={0}
      aria-valuemin={min[0]}
      aria-valuemax={max[0]}
      aria-valuenow={x}
      aria-valuetext={format ? format(now) : `${x}, ${y}`}
      aria-disabled={disabled || undefined}
      data-disabled={disabled ? "" : undefined}
      onKeyDown={keys}
      onPointerDown={press}
      className={cn("mu-plane", className)}
      style={{ "--mu-plane-x": share(x, 0), "--mu-plane-y": 1 - share(y, 1), ...style } as CSSProperties}
    >
      {children}
      <span aria-hidden="true" className={cn("mu-plane-thumb", thumbClassName)} />
    </div>
  );
});
