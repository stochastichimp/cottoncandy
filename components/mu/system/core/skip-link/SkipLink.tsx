"use client";
// @mu-release 1.0.0

/* ══ Skip link ═══════════════════════════════════════════════
   The first Tab stop on a page: "Skip to content", the core key at 32,
   raised. At rest it is unseen (clipped to nothing) yet still read and
   still a Tab stop; focused by the keyboard it shows with the key's own
   ring, 8 in from the start and top of what holds it, so its 8 corner sits
   concentric in a 16 card. A press moves the focus to the page's main
   content (`target`, "main" by default), which takes tabindex -1 for that
   moment, and the link hides again. Motion is core/motion.md's swap row:
   in over --mu-enter, out over --mu-swap-leave; under reduced motion it
   lands at once. Place it first in the page, inside the positioned box it
   stands in (a frame's content card); --mu-skip-link-top and
   --mu-skip-link-start move it. */

import "../tokens.css";
import "./skip-link.css";
import { forwardRef, type MouseEvent } from "react";
import { cn } from "@/lib/utils";
import { focusBy } from "../input";
import { Key, type KeyProps } from "../key/Key";
import { type SomeOf, useWords } from "../language";

export type SkipLinkLabels = { skip: string };
export const SKIP_LINK_LABELS: SkipLinkLabels = { skip: "Skip to content" };

export type SkipLinkProps = Omit<KeyProps, "href" | "render" | "children" | "size" | "intent" | "icon"> & {
  /** The id of the page's main content: the focus goes there. */
  target?: string;
  labels?: SomeOf<SkipLinkLabels>;
};

/** "Skip to content": the page's first Tab stop, unseen until focused; a press moves the focus to `#target`. */
export const SkipLink = forwardRef<HTMLAnchorElement, SkipLinkProps>(function SkipLink(
  { target = "main", labels, className, onClick, ...rest },
  ref,
) {
  const L = useWords("core-skip-link", SKIP_LINK_LABELS, labels);
  const go = (e: MouseEvent<HTMLElement>) => {
    (onClick as ((e: MouseEvent<HTMLElement>) => void) | undefined)?.(e);
    if (e.defaultPrevented) return;
    const main = document.getElementById(target);
    if (!main) return;
    e.preventDefault();
    // the main content takes the focus for this moment, never a Tab stop of its own
    if (!main.hasAttribute("tabindex")) {
      main.tabIndex = -1;
      main.addEventListener("blur", () => main.removeAttribute("tabindex"), { once: true });
    }
    focusBy(main, { preventScroll: false });
  };
  return (
    <Key
      data-slot="skip-link"
      {...(rest as object)}
      ref={ref}
      data-mu-system="core"
      href={`#${target}`}
      size={32}
      intent="raised"
      className={cn("mu-skip-link", className)}
      onClick={go}
    >
      {L.skip}
    </Key>
  );
});
