"use client";
// @mu-release 1.0.0

/* ══ Card footer ═══════════════════════════════════════════
   The row under a card's body: one 28px row, a stack's gap (12) under
   it, the note on the left and the keys on the right, 8 apart. The note
   takes the room and cuts; the keys keep their width. A new note (by
   `noteKey`) arrives from a small blur, as the header's word does, so a
   card that moves on says so in the same place. The row is always there,
   so the card never changes height between states. Under 360 wide (a
   phone's card) the note never cuts: beside the keys when it fits, else
   on its own lines above them. A note with a tone takes its ink, and a
   failed one wraps rather than cut, and is said at once through an alert
   that is in the page before its words arrive. The keys' targets stop at
   half their gap. */

import "../tokens.css";
import "./card-footer.css";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { UNSEEN } from "../unseen";

export type CardFooterProps = ComponentPropsWithoutRef<"div"> & {
  /** What the card says now, on the left (its slot is `card-footer-note`). */
  note?: ReactNode;
  /** The note's name: a new one arrives from a small blur. */
  noteKey?: string;
  /** What the note means: `fail` (a refusal, an error: in the fail ink, said at once), `ask` or `ok`. */
  noteTone?: "fail" | "ask" | "ok";
};

export const CardFooter = forwardRef<HTMLDivElement, CardFooterProps>(function CardFooter(
  { note, noteKey, noteTone, className, children, ...rest },
  ref,
) {
  // a failed note is said at once. Its alert is in the page from the footer's first draw, empty, and the words go in
  // one draw later: an alert that arrives together with its words is not always read, one already there always is.
  // While the alert holds them, the drawn note is the eye's alone, so a reader hears the words once
  const fail = noteTone === "fail" && note != null;
  const [said, say] = useState<string | null>(null);
  useEffect(() => say(fail ? (noteKey ?? "fail") : null), [fail, noteKey]);
  const loud = fail && said != null;
  return (
    <div data-slot="card-footer" {...rest} ref={ref} data-mu-system="core" className={cn("mu-foot", className)}>
      <span
        key={noteKey}
        data-slot="card-footer-note"
        data-tone={noteTone}
        aria-hidden={loud || undefined}
        className="mu-foot-note"
      >
        {note}
      </span>
      {children}
      <span role="alert" className={UNSEEN}>
        {loud && <span key={said}>{note}</span>}
      </span>
    </div>
  );
});
