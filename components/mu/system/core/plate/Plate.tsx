"use client";
// @mu-release 1.0.0

/* ══ Plate ═════════════════════════════════════════════════
   The 28px plate a state's glyph sits on, at the start of a card's
   header or a row: an ink plate at 6%, the glyph 14 at stroke 1.75 in
   the tone a piece hands it (mint done, cherry failed, amber needs you,
   lilac the model's own work, sky a file, ink passed over); no tone is
   ink. Keyed by its glyph, a new one swaps in place (opacity, scale 0.7,
   a 2px blur). It never glows: light is a component's choice.

   With a `hue` it is a topic's tile instead: the hue soft on the card, the
   sign in its strong shade (4.5:1 or more, day and night), a keycap's
   corner, and still. One topic, one hue, wherever it shows (cash green,
   invoices blue): never a state, which a tone says. With a `name` (a
   customer, a project with no picture of its own) it is that name's first
   letter on a hue picked by the name, the same one every time. */

import "../tokens.css";
import "./plate.css";
import { type ComponentPropsWithoutRef, type CSSProperties, forwardRef } from "react";
import { cn } from "@/lib/utils";
import type { Step, Tone } from "../key/Key";
import { hueOf, type PlateHue } from "./hue";

export { hueOf, PLATE_HUES, type PlateHue } from "./hue";

/** A tone, or ink (passed over); none is ink too. */
export type PlateTone = Tone | "ink";
export type PlateProps = ComponentPropsWithoutRef<"span"> & {
  tone?: PlateTone;
  /** A topic's own colour: a soft tile in it, the glyph in its strong shade. Not with `tone`, which says a state. */
  hue?: PlateHue;
  /** A thing with no picture (a customer, a project): its first letter on a tile in its own hue (`hue` picks another). */
  name?: string;
  /** 24, 28 (a key's size in a card), 32, or 36 (a drawer's head). */
  size?: Exclude<Step, 40>;
};

export const Plate = forwardRef<HTMLSpanElement, PlateProps>(function Plate(
  { tone, hue, name, size = 28, className, style, children, ...rest },
  ref,
) {
  const own = hue ?? (name ? hueOf(name) : undefined);
  return (
    <span
      aria-hidden="true"
      data-slot="plate"
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-tone={own ? undefined : tone}
      data-hue={own}
      data-size={size === 28 ? undefined : size}
      className={cn("mu-plate", className)}
      style={
        own
          ? ({
              "--mu-plate-tile": `var(--mu-plate-own, var(--mu-tile-${own}))`,
              "--mu-plate-sign": `var(--mu-plate-own-sign, var(--mu-sign-${own}))`,
              ...style,
            } as CSSProperties)
          : style
      }
    >
      {children ?? (name ? [...name.trim()][0]?.toLocaleUpperCase() : null)}
    </span>
  );
});
