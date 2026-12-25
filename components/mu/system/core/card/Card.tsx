"use client";
// @mu-release 1.0.0

/* ══ Card ══════════════════════════════════════════════════
   The agent kit's card: its corner from the host's --radius (16 at 10px), its padding
   16 or the corner if more (so a part at a corner sits at an inset of the
   corner), by night near-black with a 6% lit top, by day white paper. Flat
   in the page: a 1px host border and no shadow. A state's edge is one
   registered colour over the border (`tone`: needs you, failed, and done
   at the showcase level), so it fades on one value and nothing animates
   a shadow. In forced colours its edge is drawn in the system's colour.
   The card never draws light; a piece may. Its words are the host's
   font: a core part never sets one. A header with a heading (its
   `level`) names the card, which is then a region. `inset="none"` lays
   a table or an edge-to-edge list flush inside the rim, clipped to its
   inner corner, so nothing it holds covers the rim. */

import "../tokens.css";
import "./card.css";
import { type ComponentPropsWithoutRef, createContext, forwardRef, useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils";

export type CardTone = "ok" | "fail" | "ask";
export type CardProps = ComponentPropsWithoutRef<"div"> & {
  /** The state's edge: done, failed or needs you. */
  tone?: CardTone;
  /** "none": what it holds lies flush inside its rim (a table, a list edge to edge), each child clipped to the rim's
   *  inner corner, so a band at its edge (a table's head row, a picked row) never covers the rim. */
  inset?: "none";
  /** No surface, rim or padding: what it holds stands in a panel or a sheet that has them already. */
  bare?: boolean;
};

/** What a card tells the header in it: the id its title takes, and a way to say the card is named by it. */
export const CardName = createContext<{ id: string; name: (on: boolean) => void } | null>(null);

export const Card = forwardRef<HTMLDivElement, CardProps>(function Card(
  { tone, inset, bare, className, ...rest },
  ref,
) {
  // a header with a heading names the card: it is then a region (a section) a reader can move to by that name
  const id = `${useId()}card`;
  const [named, name] = useState(false);
  const told = useMemo(() => ({ id, name }), [id]);
  return (
    <CardName.Provider value={told}>
      <div
        data-slot="card"
        {...(named && { role: "region", "aria-labelledby": id })}
        {...rest}
        ref={ref}
        data-mu-system="core"
        data-tone={tone}
        data-inset={inset}
        data-bare={bare || undefined}
        className={cn("mu-card", className)}
      />
    </CardName.Provider>
  );
});
