"use client";
// @mu-release 1.0.0

/* ══ Working dots ══════════════════════════════════════════
   Three dots in a row, lit in turn: an agent at work, small enough to sit
   in a pill on a face or beside a name. One round of the three is one
   spinner turn (--mu-turn), each dot lit for its third and dimmed for the
   other two, stepped, never faded. With reduced motion all three are lit
   and still. Off screen, or while the tab is hidden, they stand where they
   are (paused, never restarted), as the core bot's eyes do.

   `size` is a dot's width, 2 to 6 (4 by default); the gap between them is
   2 up to 4 and 3 from 5 (--mu-working-dots-gap sets another). `tone` is
   the work's lilac (`work`, the default) or the ink (`ink`). An unlit dot
   is its colour at a third over what lies under it
   (--mu-working-dots-under; left out, the dot at a third of its strength).

   Decoration: always hidden from a screen reader. The words beside it, or
   the face's own label ("Quill, working"), say the state. Under forced
   colours a lit dot is the system text colour and an unlit one its grey,
   as the core marks keep theirs. */

import "../tokens.css";
import "./working-dots.css";
import { type ComponentPropsWithoutRef, forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { cn } from "@/lib/utils";

/** A dot's width: 2, 3 and 4 in a face's pill (24 to 46), 5 at 64, 6 beside words. */
export const WORKING_DOTS_SIZES = [2, 3, 4, 5, 6] as const;
export type WorkingDotsSize = (typeof WORKING_DOTS_SIZES)[number];
/** The work's lilac, or the ink. */
export type WorkingDotsTone = "work" | "ink";

export type WorkingDotsProps = Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  /** A dot's width: 2 to 6 (4 by default). */
  size?: WorkingDotsSize;
  /** `work` (lilac, the default) or `ink`. */
  tone?: WorkingDotsTone;
};

export const WorkingDots = forwardRef<HTMLSpanElement, WorkingDotsProps>(function WorkingDots(
  { size = 4, tone = "work", className, ...rest },
  ref,
) {
  const el = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLSpanElement);
  // off screen or with the tab hidden the turn stands where it is
  useEffect(() => {
    const me = el.current;
    if (!me) return;
    let out = false;
    const set = () => me.toggleAttribute("data-away", out || document.hidden);
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((es) => {
            out = !es.at(-1)?.isIntersecting;
            set();
          });
    io?.observe(me);
    document.addEventListener("visibilitychange", set);
    set();
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", set);
    };
  }, []);
  return (
    <span
      data-slot="working-dots"
      {...rest}
      aria-hidden
      ref={el}
      data-mu-system="core"
      data-size={size === 4 ? undefined : size}
      data-tone={tone === "work" ? undefined : tone}
      className={cn("mu-working-dots", className)}
    >
      <i />
      <i />
      <i />
    </span>
  );
});
