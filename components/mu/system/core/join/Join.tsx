"use client";
// @mu-release 1.0.0

/* ══ Join ══════════════════════════════════════════════════
   A tab grown out of a page, as one shape. `JoinPage` is the page, the
   core card's flat paint with a corner of 18. `Join` lies behind what a
   tab says and draws the tab in the page's own paint: its two outer
   corners at 16, and at its foot on each side a hollow curve of 12 that
   turns its side into the page's top edge, so the open tab and the page
   read as one sheet of paper.

   Two rounded boxes stacked can't draw that curve, and two shapes that
   only touch show a hair between them at a zoom that lands on half a
   pixel. So nothing here touches: the tab runs 2 into the page and each
   curve 2 under the tab and 2 into the page, all in one opaque paint.
   There is no line, no gap and no shadow at the join, so the page and the
   tab carry none of their own.

   The host places it: a tab is `position: relative`, stands on the page's
   top edge, and holds a Join as its first child. Keep the page's corner
   and the curve apart: an end tab stands 30 or more (18 + 12) in from the
   page's side. `JoinCurve` is one hollow curve alone, for a page's own cut
   corner. All of it is only drawn: what is open is said by the tab. */

import "../tokens.css";
import "./join.css";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { cn } from "@/lib/utils";

/* the hollow curve, 12 across, with 2 more under the tab and 2 more into the page: a circle of 12 is taken out of the
   corner between them */
const CURVE = "M0 12 A12 12 0 0 0 12 0 H14 V14 H0 Z";

export type JoinCurveProps = Omit<ComponentPropsWithoutRef<"svg">, "children"> & {
  /** Which side of the tab it stands on, in the reading direction. */
  side?: "start" | "end";
};

/** One hollow curve, 14 across: 12 of curve and 2 to lie under what it joins. */
export const JoinCurve = forwardRef<SVGSVGElement, JoinCurveProps>(function JoinCurve(
  { side = "start", className, ...rest },
  ref,
) {
  return (
    <svg
      data-slot="join-curve"
      {...rest}
      ref={ref}
      viewBox="0 0 14 14"
      aria-hidden="true"
      focusable="false"
      data-side={side}
      className={cn("mu-join-curve", className)}
    >
      <path d={CURVE} />
    </svg>
  );
});

export type JoinProps = Omit<ComponentPropsWithoutRef<"span">, "children">;

/** The tab's shape, behind what the tab says: put it first inside a tab that stands on a `JoinPage`. */
export const Join = forwardRef<HTMLSpanElement, JoinProps>(function Join({ className, ...rest }, ref) {
  return (
    <span
      data-slot="join"
      {...rest}
      ref={ref}
      data-mu-system="core"
      aria-hidden="true"
      className={cn("mu-join", className)}
    >
      <JoinCurve side="start" />
      <JoinCurve side="end" />
    </span>
  );
});

export type JoinPageProps = ComponentPropsWithoutRef<"div">;

/** The page a tab grows out of: the card's flat paint, a corner of 18, no edge and no shadow. */
export const JoinPage = forwardRef<HTMLDivElement, JoinPageProps>(function JoinPage({ className, ...rest }, ref) {
  return (
    <div data-slot="join-page" {...rest} ref={ref} data-mu-system="core" className={cn("mu-join-page", className)} />
  );
});
