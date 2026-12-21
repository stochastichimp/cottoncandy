"use client";
// @mu-release 1.0.0

/* ══ Swap slot ═════════════════════════════════════════════
   One reserved place where parts take turns (keys, a field, words,
   results): its children share one grid cell, so the slot is always as
   big as its biggest part and the card never changes size between
   states. The child marked `data-on` shows; the one leaving fades out
   first (90ms) and the one arriving fades in a beat later (70ms), so two
   are never legible at once. A hidden part is neither seen nor reached. */

import "../tokens.css";
import "./swap-slot.css";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { cn } from "@/lib/utils";

export type SwapSlotProps = ComponentPropsWithoutRef<"div">;

export const SwapSlot = forwardRef<HTMLDivElement, SwapSlotProps>(function SwapSlot({ className, ...rest }, ref) {
  return <div data-slot="swap-slot" {...rest} ref={ref} data-mu-system="core" className={cn("mu-slot", className)} />;
});
