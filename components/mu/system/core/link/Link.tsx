"use client";
// @mu-release 1.0.0

/* ══ Link ══════════════════════════════════════════════════
   Every href the core renders goes through here, so a router swaps the
   anchor once: `setLink(RouterLink)` in one client file, plain <a> until
   then (no framework import).

   Three looks. Inline, in running words: ink, a 1px underline at 35%,
   3 below the words; under a pointer the underline goes whole. Standalone
   ("View all runs"): 14/20 weight 500, no underline, a 14 arrow after it
   that moves 2px under a pointer (the arrow moves, never the link). Quiet
   meta ("History"): ink-3, no underline at rest; under a pointer ink-2 and
   underlined. A page outside (`external`) opens in a new tab, marked by a
   12 ↗ in ink-3 and saying so to a screen reader. Keyboard focus is the 2px
   ring, 2 off, on a 4 corner. Visited is not styled, by design. */

import "../tokens.css";
import "./link.css";
import { type ComponentPropsWithoutRef, type ElementType, forwardRef } from "react";
import { cn } from "@/lib/utils";
import { Icon } from "../icon/Icon";
import { ArrowRight, ArrowUpRight } from "../icon/icons";
import { useWords } from "../language";
import { UNSEEN } from "../unseen";

let To: ElementType = "a";
/** Once, in a client file: every core link (and the key's link form) renders through your router's link. */
export const setLink = (link: ElementType) => {
  To = link;
};
/** The element core parts render an href with: your router's link after `setLink`, else `"a"`. */
export const linkElement = () => To;

export const LINK_VARIANTS = ["inline", "standalone", "quiet"] as const;
export type LinkVariant = (typeof LINK_VARIANTS)[number];

export type LinkProps = ComponentPropsWithoutRef<"a"> & {
  href: string;
  /** inline (in running words, the default), standalone (with its arrow), quiet (meta). */
  variant?: LinkVariant;
  /** A page outside: opens in a new tab with the ↗ mark, and says so. */
  external?: boolean;
  /** Its words: `newTab`, what a screen reader hears after an external link ("opens in a new tab"). */
  labels?: { newTab?: string };
};

/** Its words, for a language pack ("core-link"). */
export const LINK_LABELS = { newTab: "opens in a new tab" };

export const Link = forwardRef<HTMLAnchorElement, LinkProps>(function Link(
  { variant = "inline", external, labels, className, children, ...rest },
  ref,
) {
  const A = To;
  const L = useWords("core-link", LINK_LABELS, labels);
  return (
    <A
      data-slot="link"
      {...(external && { target: "_blank", rel: "noopener noreferrer" })}
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-variant={variant}
      className={cn("mu-link", className)}
    >
      {children}
      {variant === "standalone" && <Icon icon={ArrowRight} size={14} className="mu-link-arrow" />}
      {external && (
        <>
          <Icon icon={ArrowUpRight} size={12} className="mu-link-out" />
          <span className={cn("mu-link-sr", UNSEEN)}>{` (${L.newTab})`}</span>
        </>
      )}
    </A>
  );
});
