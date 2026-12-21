"use client";
// @mu-release 1.0.0

/* ══ Well ══════════════════════════════════════════════════
   A recess in a card for what it holds: arguments, a diff, a trace, a
   field. Its corner is from the host's --radius, 12 at 10px (concentric with the
   card's at the card's inset), a well colour a step darker than the card
   and a 5% rim. A canvas drawn as a well takes the class: <canvas
   className={WELL}>. It pads nothing: what sits in it sets its own inset,
   the same on every side. In forced colours its edge is drawn in the
   system's colour. `inset="none"` lays what it holds flush inside the
   rim (the rim is then its border, and it clips to the inner corner), so
   a fill at its edge never covers the rim. */

import "../tokens.css";
import "./well.css";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { cn } from "@/lib/utils";

/** The well's class, for an element that is itself the well (a canvas). */
export const WELL = "mu-well";

export type WellProps = ComponentPropsWithoutRef<"div"> & {
  /** "none": what it holds lies flush inside its rim (a trace, a diff's lines), clipped to the rim's inner corner,
   *  so a fill at its edge never covers the rim. */
  inset?: "none";
};

export const Well = forwardRef<HTMLDivElement, WellProps>(function Well({ inset, className, ...rest }, ref) {
  return (
    <div
      data-slot="well"
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-inset={inset}
      className={cn(WELL, className)}
    />
  );
});
