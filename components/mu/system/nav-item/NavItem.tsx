"use client";
// @mu-release 1.0.0

/* ══ Nav item ════════════════════════════════════════════════
   A place in the app's rail: a 40 icon key, the current one washed, a dot
   when something there needs you.

   Calm (board "nav item", 7 Dec): the core key at 40,
   ghost, a 16 glyph in ink-2 and its name as its tooltip; under a pointer
   the key's own hover wash; the current place the key's "on" wash with
   the glyph in ink (aria-current="page"); something there needs you: the
   key's 8 notice dot in amber at the glyph's corner, cut by 2 of the rail
   (--mu-nav-item-under, the frame by default); something new there (an
   update ready, opt-in `news`) the same dot in ink, never louder than
   one that needs you, which wins; keyboard focus the key's
   ring; off the key's disabled look, still focusable, saying why. A rail
   is 40 + 2 × space-3 = 64 wide. */

import "../core/tokens.css";
import "./nav-item.css";
import type { ComponentProps, ReactElement, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Key } from "../core/key/Key";
import type { Pressable } from "../core/states";

/** Pressable, and the root element's own props less what the part owns. */
type NavItemRoot = Pressable & Omit<ComponentProps<"span">, "children">;

export type NavItemProps = NavItemRoot & {
  /** The place's glyph (16). */
  icon: ReactNode;
  /** The place's name: the key's name and tooltip. */
  label: string;
  /** Where the place is. */
  href?: string;
  /** In place of the link: your router's link (the core key's `render`). */
  render?: ReactElement;
  /** With neither: a key that does this (a place opened in the page itself). */
  onOpen?: () => void;
  /** The place you are in. */
  current?: boolean;
  /** Something there needs you: the amber dot. */
  needsYou?: boolean;
  /** Something new there that needs nothing from you (an update ready on Settings): the dot in ink. `needsYou` wins.
   * Say what is new in the place's `label` too ("Settings, update ready"), since a dot has no words. */
  news?: boolean;
  /** The old way to say it can't be reached now (deprecated; `disabled` and `reason`): the reason alone. */
  off?: string;
};

/** One place in the rail. */
export function NavItem({
  icon,
  label,
  href,
  render,
  onOpen,
  current,
  needsYou,
  news,
  off,
  disabled,
  reason,
  className,
  ...rest
}: NavItemProps) {
  const shared = {
    size: 40,
    intent: "ghost",
    icon,
    label,
    dot: needsYou ? "ask" : !!news,
  } as const;
  // off, a press on it reaches no one
  const still = disabled || off != null ? { onClick: undefined } : undefined;
  return (
    <span data-mu-system data-slot="nav-item" {...rest} {...still} className={cn("mu-nav-item", className)}>
      {disabled || off != null ? (
        // off says why on a rest, a focus or a tap: the core key shows its reason in the core tooltip
        <Key {...shared} disabled reason={reason ?? off} />
      ) : render ? (
        <Key {...shared} render={render} aria-current={current ? "page" : undefined} />
      ) : href != null ? (
        <Key {...shared} href={href} aria-current={current ? "page" : undefined} />
      ) : (
        <Key {...shared} onClick={onOpen} aria-current={current ? "page" : undefined} />
      )}
    </span>
  );
}
