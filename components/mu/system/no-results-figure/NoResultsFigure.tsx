"use client";
// @mu-release 1.0.0

/* ══ No results figure ═════════════════════════════════════
   No matches: a results card standing in its slot, a search bar
   across its top with the words typed in, and under it three result
   rows, dashed: nothing found. In front of it a magnifying glass stands
   on its handle's foot, tipped back so its rim rests on the card, the rim
   the accent, the empty rows seen through it.

   The hand over the glass slides it along the card, looking, and it
   comes back: still nothing.

   Pose: `look`, the glass's place along the card (world units, 0 at
   rest). Reach sets how far it looks (-8 to -12). */

import "../core/tokens.css";
import { type ComponentProps, forwardRef } from "react";
import {
  arcBand,
  closed,
  Figure,
  type FigureDef,
  type FigureHandle,
  type FigureOwnProps,
  mixN,
  type P2,
  type P3,
  PLINTH,
  rrect,
  turn,
  WEIGHT,
} from "../core/figure/Figure";
import { useWords } from "../core/language";

/** Its name and each part's words, for a language pack ("no-results-figure"). */
const WORDS = {
  label: "A results card with empty rows, a magnifying glass in front of it",
  say: { glass: "the glass, looking" },
};

const BASE = PLINTH + 2;
const FACE = -6.6;
const LENS = 3;
const LZ = PLINTH + 16;
const R_OUT = 8;
const R_IN = 6;
const HANDLE = -55;
/** The glass tipped back about x through its handle's foot, just so far that the rim's top rests on the card's face. */
const TIP = (Math.asin((LENS - FACE) / (LZ + R_OUT - PLINTH)) * 180) / Math.PI;

/** A rounded rectangle drawn on the card's face, in x and z. */
const onCard = (x0: number, z0: number, x1: number, z1: number, r: number): P3[] =>
  closed(rrect(x0, z0, x1, z1, r, 4)).map(([u, v]) => [u, FACE + 0.02, v] as P3);

export const noResults: FigureDef<{ look: number }> = {
  id: "no-results-figure",
  label: WORDS.label,
  parts: ["glass"],
  say: WORDS.say,
  rest: { look: 0 },
  answer: (part, reach) => ({ look: part === "glass" ? mixN(-8, -12, reach) : 0 }),
  christmas: { accent: "pine", red: false },
  build(sc, { look }) {
    // the slot runs y -11 and the glass's foot to about 4.8: equal margins front and back
    sc.plinth(-26, -16, 26, 10, PLINTH);
    // the card's slot, and the card standing in it
    sc.box(-22, -11, PLINTH, 22, -4.5, BASE, "body", 2);
    sc.box(-20, -9, BASE - 1, 20, -7, BASE + 27, "body", 2);
    sc.box(-18.6, -7, BASE + 0.5, 18.6, FACE, BASE + 25.5, "paper", 1.4);
    const n: P3 = [0, 1, 0];
    // the search bar and what was typed in it
    sc.detail(onCard(-15.5, BASE + 19.5, 15.5, BASE + 23.5, 2), "body", undefined, n);
    sc.detail(
      [
        [-12.5, FACE + 0.02, BASE + 21.5],
        [-4, FACE + 0.02, BASE + 21.5],
      ],
      "body",
      undefined,
      n,
    );
    // three result rows, ghosts: nothing in them
    for (const z of [14, 9, 4]) sc.line(onCard(-15.5, BASE + z, 15.5, BASE + z + 3.4, 1.4), "body", true, WEIGHT.fine);
    sc.part("glass", () => {
      const cx = 6 + look;
      // tipped on purpose: back about x through the handle's foot, so the rim leans on the card
      const m = turn("x", TIP, [0, LENS, PLINTH]);
      // the handle, down to the ground at a slant
      const a = (HANDLE * Math.PI) / 180;
      const d: P2 = [Math.cos(a), Math.sin(a)];
      const w: P2 = [-d[1] * 1.4, d[0] * 1.4];
      const at = (r: number): P2 => [cx + d[0] * r, LZ + d[1] * r];
      const p0 = at(R_OUT - 0.6);
      const p1 = at(R_OUT + 10.5);
      sc.prism(
        [
          [p0[0] + w[0], p0[1] + w[1]],
          [p1[0] + w[0], p1[1] + w[1]],
          [p1[0] - w[0], p1[1] - w[1]],
          [p0[0] - w[0], p0[1] - w[1]],
        ],
        LENS + 0.2,
        LENS + 1.6,
        "y",
        "body",
        m,
      );
      // the rim: a ring, cut through once so it can be drawn as one outline
      sc.prism(arcBand(cx, LZ, R_IN, R_OUT, 0, 360, 44), LENS, LENS + 1.8, "y", "accent", m);
    });
  },
};

/** Its props: a div's (its root's, so a className, a style, an id or a handler lands on it) and the figure's own. */
export type NoResultsFigureProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "ref"> & FigureOwnProps;

export const NoResultsFigure = forwardRef<FigureHandle, NoResultsFigureProps>(function NoResultsFigure(
  { label, labels, ...rest },
  ref,
) {
  const { label: name, say } = useWords("no-results-figure", WORDS, { label, say: labels });
  // the root is the core figure's: it carries data-mu-system and every prop given here
  return <Figure ref={ref} def={noResults} label={name} labels={say} data-mu-system="core" {...rest} />;
});
