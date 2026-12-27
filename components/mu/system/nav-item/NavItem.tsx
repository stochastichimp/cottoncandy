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
   is 40 + 2 × space-3 = 64 wide.

   In a rail that is open (the nav rail tells it, SideOpen) the same key runs
   the rail's width: the glyph where it was, the name beside it and how many
   wait at its end, in amber when they wait on you. */

import "../core/tokens.css";
import "./nav-item.css";
import { type ComponentProps, type ReactElement, type ReactNode, useContext } from "react";
import { cn } from "@/lib/utils";
import { SideOpen } from "../core/fold";
import { Key } from "../core/key/Key";
import type { Pressable } from "../core/states";
import { Unseen } from "../core/unseen";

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
  /** How many wait there: said at the row's end while the rail is open, in amber when it needs you. */
  count?: number;
  /** What a reader hears for the count ("2 waiting"). */
  countLabel?: string;
  /** Something there needs you: the amber dot. */
  needsYou?: boolean;
  /** Something new there that needs nothing from you (an update ready on Settings): the dot in ink. `needsYou` wins.
   * Say what is new in the place's `label` too ("Settings, update ready"), since a dot has no words. */
  news?: boolean;
  /** The old way to say it can't be reached now (deprecated; `disabled` and `reason`): the reason alone. */
  off?: string;
};

type RailFace = Pick<NavItemProps, "icon" | "label" | "count" | "countLabel" | "needsYou" | "news">;
/** A place's key in a rail: its glyph with its name as its tip, or, the rail open, its name beside it and its count. */
export const railFace = (open: boolean, { icon, label, count, countLabel, needsYou, news }: RailFace) => {
  // the names stand beside the rail: over a key, its name would lie on the place above it
  const key = { size: 40, intent: "ghost", icon, tipSide: "inline-end" } as const;
  if (!open) return { ...key, label, dot: needsYou ? ("ask" as const) : !!news };
  const tone = needsYou ? "ask" : undefined;
  // the count says it, else the dot, each on one edge at the row's end
  const end =
    count != null ? (
      <span className="mu-nav-item-count" data-tone={tone}>
        {countLabel ? (
          <>
            <span aria-hidden>{count}</span>
            <Unseen>{countLabel}</Unseen>
          </>
        ) : (
          count
        )}
      </span>
    ) : needsYou || news ? (
      <span className="mu-nav-item-dot" data-tone={tone} />
    ) : undefined;
  return { ...key, fill: true, className: "mu-nav-item-open", children: label, iconEnd: end };
};

/** One place in the rail. */
export function NavItem({
  icon,
  label,
  href,
  render,
  onOpen,
  current,
  count,
  countLabel,
  needsYou,
  news,
  off,
  disabled,
  reason,
  className,
  ...rest
}: NavItemProps) {
  const shared = railFace(useContext(SideOpen), { icon, label, count, countLabel, needsYou, news });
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
