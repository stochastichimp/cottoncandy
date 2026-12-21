"use client";
// @mu-release 1.0.0

/* ══ Plate ═════════════════════════════════════════════════
   The 28px plate a state's glyph sits on, at the start of a card's
   header or a row: an ink plate at 6%, the glyph 14 at stroke 1.75 in
   the tone a piece hands it (mint done, cherry failed, amber needs you,
   lilac the model's own work, sky a file, ink passed over); no tone is
   ink. Keyed by its glyph, a new one swaps in place (opacity, scale 0.7,
   a 2px blur). It never glows: light is a component's choice. */

import "../tokens.css";
import "./plate.css";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { cn } from "@/lib/utils";
import type { Step, Tone } from "../key/Key";

/** A tone, or ink (passed over); none is ink too. */
export type PlateTone = Tone | "ink";
export type PlateProps = ComponentPropsWithoutRef<"span"> & {
  tone?: PlateTone;
  /** 24, 28 (a key's size in a card) or 32. */
  size?: Extract<Step, 24 | 28 | 32>;
};

export const Plate = forwardRef<HTMLSpanElement, PlateProps>(function Plate(
  { tone, size = 28, className, ...rest },
  ref,
) {
  return (
    <span
      aria-hidden="true"
      data-slot="plate"
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-tone={tone}
      data-size={size === 28 ? undefined : size}
      className={cn("mu-plate", className)}
    />
  );
});
