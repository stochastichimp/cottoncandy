"use client";
// @mu-release 1.0.0

/* ══ Choice row ═══════════════════════════════════════════════
   Pick one of a few choices, each a card with a glyph tile, a title and a line beside it.

   The one idea: a big first choice (how to sign in, where models run) reads best as a few cards, each with a
   glyph that says its kind at a glance. It is the core radio group's cards with their lead, untouched: the glyph
   on the core's 40 tile, the title beside it at 16/22 with its first line on the tile's middle, the line under the
   title beside the tile, the picked card's 1px ink edge, the dot at its corner, the core ring on a key's focus,
   arrows that move and choose. An off choice fades as the core's does and says its reason in the line's place.

   The cards share a row while the group is 600 or wider and stack under it (the core's rule), so the pair a first
   run shows in its 460 column is stacked.

   `lit`: the picked card lights itself and there is no dot: its edge in the pick colour (`--mu-pick`, the ink in
   both looks), its face on the soft wash (`--mu-accent-soft`, the well in both looks): neutral, never the accent.

   Built on the core: RadioGroup (variant cards, each option's lead and hint). */

import "../core/tokens.css";
import "./choice-row.css";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { RadioGroup, type RadioGroupProps } from "../core/radio-group/RadioGroup";

/** One choice: its glyph, its title, a line on what it means, and off with its reason. */
export type ChoiceRowOption<V extends string = string> = {
  value: V;
  /** A 20 glyph on the core's 40 tile. */
  icon: ReactNode;
  /** The choice's title, 16/22 at 500. */
  label: ReactNode;
  /** A line beside the tile, under the title: what it means. */
  hint?: ReactNode;
  /** Can't be chosen now: give a `reason`, said in the line's place. */
  disabled?: boolean;
  reason?: string;
};

type Group<V extends string> = Pick<
  RadioGroupProps<V>,
  | "value"
  | "defaultValue"
  | "onValueChange"
  | "label"
  | "legend"
  | "hint"
  | "error"
  | "size"
  | "name"
  | "disabled"
  | "required"
>;

export type ChoiceRowProps<V extends string = string> = Omit<
  ComponentProps<"div">,
  "children" | "defaultValue" | "onChange" | "dir" | keyof Group<V>
> &
  Group<V> & {
    /** The choices, in order: two to four. */
    options: ChoiceRowOption<V>[];
    /** The picked card lights itself (its edge in the pick colour, its face on the accent's soft wash) and no dot stands at its corner. */
    lit?: boolean;
  };

/** A radio group of cards, each a glyph tile with its title and line beside it. */
export function ChoiceRow<V extends string = string>({
  options,
  value,
  defaultValue,
  onValueChange,
  label,
  legend,
  hint,
  error,
  size,
  name,
  disabled,
  required,
  lit,
  className,
  ...rest
}: ChoiceRowProps<V>) {
  return (
    <div
      data-mu-system
      data-slot="choice-row"
      {...rest}
      data-lit={lit || undefined}
      className={cn("mu-choice-row", className)}
    >
      <RadioGroup<V>
        variant="cards"
        value={value}
        defaultValue={defaultValue}
        onValueChange={onValueChange}
        label={label}
        legend={legend}
        hint={hint}
        error={error}
        size={size}
        name={name}
        disabled={disabled}
        required={required}
        options={options.map((o) => ({
          value: o.value,
          disabled: o.disabled,
          reason: o.reason,
          lead: o.icon,
          label: o.label,
          hint: o.hint,
        }))}
      />
    </div>
  );
}
