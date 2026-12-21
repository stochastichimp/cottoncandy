// @mu-release 1.0.0

/* ══ Unseen ════════════════════════════════════════════════
   Words a screen reader says and the eye never sees: a busy key's
   "Saving", a count's "3 new", a sign's name in a keycap. One pixel,
   clipped to nothing, off the layout, so it never moves what is drawn.
   The recipe has one home, unseen.css: a part that needs it renders
   <Unseen> or puts UNSEEN on its own element, never a copy of the rule. */

import "./tokens.css";
import "./unseen.css";
import { type ComponentPropsWithoutRef, forwardRef } from "react";
import { cn } from "@/lib/utils";

/** The class that hides an element from the eye and keeps it for a reader: for an element of your own. */
export const UNSEEN = "mu-unseen";

export type UnseenProps = ComponentPropsWithoutRef<"span">;

/** Words said to a reader, never drawn. */
export const Unseen = forwardRef<HTMLSpanElement, UnseenProps>(function Unseen({ className, ...rest }, ref) {
  return <span data-slot="unseen" data-mu-system="core" {...rest} ref={ref} className={cn(UNSEEN, className)} />;
});
