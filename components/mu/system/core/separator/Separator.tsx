"use client";
// @mu-release 1.0.0

/* ══ Separator ═════════════════════════════════════════════
   A 1px line in the host's --border between groups: across a card (the
   full width, or `inset` by 10 as in a menu) or upright between parts of
   a row. It names itself to a screen reader only when it divides content
   a person moves through; otherwise (`decorative`, the default) it is
   only drawn. */

import "../tokens.css";
import "./separator.css";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { cn } from "@/lib/utils";

export type SeparatorProps = ComponentPropsWithoutRef<"div"> & {
  orientation?: "horizontal" | "vertical";
  /** Kept in from both ends by 10, as between a menu's groups. */
  inset?: boolean;
  /** Only drawn (the default); false names it a separator. */
  decorative?: boolean;
};

export const Separator = forwardRef<HTMLDivElement, SeparatorProps>(function Separator(
  { orientation = "horizontal", inset, decorative = true, className, ...rest },
  ref,
) {
  return (
    <div
      {...(decorative ? { role: "none" } : { role: "separator", "aria-orientation": orientation })}
      data-slot="separator"
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-orientation={orientation}
      data-inset={inset || undefined}
      className={cn("mu-sep", className)}
    />
  );
});
