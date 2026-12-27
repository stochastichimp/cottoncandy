"use client";
// @mu-release 1.0.0

/* ══ Toolbar ═══════════════════════════════════════════════
   A row of quiet keys with one tab stop: the arrows move along it (round
   the ends, turned in a right-to-left page), Home and End to its ends.
   In a well (the default): 28 keys in a 36 well at a 4 inset, so a key's
   corner is 6 = 10 − 4, 2 apart, with 1 × 16 separators between groups.
   A toggle that is on is the raised key, as the segmented thumb is, and
   it changes in place (nothing travels across a toolbar). Bare
   (`variant="bare"`, on a card's title line): no well, and on is a 10%
   wash. Hover is the key's 8% wash, focus its ring, an off key (redo)
   at 0.45 with its reason, and each key's tip says its name and its
   keys ("Underline ⌘U"). To a finger the keys are 44; put a long bar
   in a ScrollArea so it scrolls with a fade.
   `orientation="vertical"` stands it as a column at a panel's side: ↑ ↓
   move, the separators lie flat. ToolbarKey is the core key, ghost,
   square and 28. ToolbarChoice is one
   pick among a few (alignment): a radiogroup of toolbar keys, the picked
   one on as a toggle is, the arrows still roaming every key in the bar; a
   key that can't be picked now is off and says why, as every key does. */

import "../tokens.css";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { Key, type KeyProps } from "../key/Key";
import { useRoving } from "../list/List";
import { Separator } from "../separator/Separator";
import type { Pressable } from "../states";
// last, so its zero-weight rules follow the parts it dresses
import "./toolbar.css";

/* the bar's line, so a separator stands across it */
const Across = createContext<"horizontal" | "vertical">("horizontal");

export type ToolbarProps = Omit<ComponentPropsWithoutRef<"div">, "role"> & {
  /** What the tools act on, for a screen reader ("Text"). */
  label: string;
  /** well: keys in a well; bare: on a card's title line; standalone: over a page, at its foot, its keys 32 in a 48 pill. */
  variant?: "well" | "bare" | "standalone";
  /** horizontal (a row, ← →) or vertical (a column at a panel's side, ↑ ↓; its separators lie flat). */
  orientation?: "horizontal" | "vertical";
};

export const Toolbar = forwardRef<HTMLDivElement, ToolbarProps>(function Toolbar(
  { label, variant = "well", orientation = "horizontal", className, ...rest },
  ref,
) {
  const el = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLDivElement);
  useRoving(el, { orientation, wrap: true, items: "button, a[href], [data-rove]" });
  return (
    <Across.Provider value={orientation}>
      <div
        data-slot="toolbar"
        {...rest}
        ref={el}
        data-mu-system="core"
        role="toolbar"
        aria-label={label}
        aria-orientation={orientation}
        data-variant={variant}
        className={cn("mu-toolbar", className)}
      />
    </Across.Provider>
  );
});

/** The toolbar's key: the core key, ghost, square and 28 (32 in a bar that floats, 44 to a finger). */
export const ToolbarKey = forwardRef<HTMLButtonElement | HTMLAnchorElement, KeyProps>(function ToolbarKey(props, ref) {
  return <Key intent="ghost" size={28} {...props} ref={ref} />;
});

/** A 1 × 16 hairline between groups of keys (the core separator, upright; flat in a vertical toolbar). */
export const ToolbarSeparator = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<"div">>(function ToolbarSeparator(
  { className, ...rest },
  ref,
) {
  // across the bar's own line: upright in a row of keys, flat in a column
  const flat = useContext(Across) === "vertical";
  return (
    <Separator
      {...rest}
      ref={ref}
      orientation={flat ? "horizontal" : "vertical"}
      decorative={false}
      className={cn("mu-toolbar-sep", className)}
    />
  );
});

/** One key of a pick: off with its reason (`disabled`, `reason`) when it can't be picked now. */
export type ToolbarChoiceOption = Pressable & {
  value: string;
  /** Its name, said and in its tip ("Align left"). */
  label: string;
  icon: ReactNode;
  /** Its tip, with its keys ("Align left ⌘⇧L"); left out, its name. */
  title?: string;
};

export type ToolbarChoiceProps = Omit<ComponentPropsWithoutRef<"div">, "role" | "defaultValue" | "onChange"> & {
  /** What is picked, for a screen reader ("Alignment"). */
  label: string;
  /** Two to five keys. */
  options: readonly ToolbarChoiceOption[];
  /** The picked one (controlled, with onValueChange). */
  value?: string;
  /** The one picked first (uncontrolled); the first without one. */
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

/** One pick among a few keys in the bar (alignment): a radiogroup, the picked key on. */
export const ToolbarChoice = forwardRef<HTMLDivElement, ToolbarChoiceProps>(function ToolbarChoice(
  { label, options, value, defaultValue, onValueChange, className, ...rest },
  ref,
) {
  const [own, setOwn] = useState(defaultValue ?? options[0]?.value);
  const on = value ?? own;
  return (
    <div {...rest} ref={ref} role="radiogroup" aria-label={label} className={cn("mu-toolbar-choice", className)}>
      {options.map((o) => (
        <ToolbarKey
          key={o.value}
          icon={o.icon}
          label={o.label}
          title={o.disabled && o.reason ? undefined : o.title}
          role="radio"
          aria-checked={o.value === on}
          disabled={o.disabled}
          reason={o.reason}
          onClick={() => {
            if (value === undefined) setOwn(o.value);
            onValueChange?.(o.value);
          }}
        />
      ))}
    </div>
  );
});
