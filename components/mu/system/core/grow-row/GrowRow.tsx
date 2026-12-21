"use client";
// @mu-release 1.0.0

/* ══ Grow row ══════════════════════════════════════════════
   Something that arrives grows from nothing, and finished work folds
   away: the rows go from 0fr to 1fr (and back) on the travel curve in
   420ms, with no height measured. Rows marked `mu-grow-row` inside it
   rise 6px into place one after another (22ms apart, ordered down from
   the cause). Nothing grows on mount. Closed, it is neither seen nor
   reached. `bleed` lets the last 8px of a shadow or a focus ring show
   past its sides and foot. */

import "../tokens.css";
import "./grow-row.css";
import { type ComponentPropsWithoutRef, forwardRef, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type GrowRowProps = ComponentPropsWithoutRef<"div"> & {
  open?: boolean;
  /** A shadow or focus ring may show 8px past its sides and foot. */
  bleed?: boolean;
};

export const GrowRow = forwardRef<HTMLDivElement, GrowRowProps>(function GrowRow(
  { open = true, bleed, className, children, ...rest },
  ref,
) {
  const inner = useRef<HTMLDivElement>(null);
  /* nothing grows on mount: it moves only after its first frame */
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);
  useEffect(() => {
    if (inner.current) inner.current.inert = !open; // set here: React 18 doesn't pass inert
  }, [open]);
  return (
    <div
      data-slot="grow-row"
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-open={open || undefined}
      data-bleed={bleed || undefined}
      data-ready={ready || undefined}
      className={cn("mu-grow", className)}
    >
      <div ref={inner} className="mu-grow-in">
        {children}
      </div>
    </div>
  );
});
