"use client";
// @mu-release 1.0.0

/* ══ Not found figure ══════════════════════════════════════
   This page isn't here: a chain of two links lying on the plinth in a
   row along x, broken apart, a gap between them and a short slash
   either side of it where they broke. The loose link is the accent.

   The hand over the loose link has it slide back toward the other,
   fall short, and settle where it was.

   Pose: `apart`, how far the loose link slides back (world units).
   Reach sets it (1.2 to 1.8). */

import "../core/tokens.css";
import { type ComponentProps, forwardRef } from "react";
import {
  Figure,
  type FigureDef,
  type FigureHandle,
  type FigureOwnProps,
  type Mat,
  mixN,
  type P2,
  type P3,
  PLINTH,
  WEIGHT,
} from "../core/figure/Figure";
import { useWords } from "../core/language";

/** Its name and each part's words, for a language pack ("not-found-figure"). */
const WORDS = { label: "A chain of two links, broken apart", say: { link: "the loose link, falling short" } };

const THICK = 2.8;
/** A link: the straight run between its round ends, its outer and inner radius. */
const L = 12;
const R = 5.2;
const RI = 2.6;
/** Each link's centre from the gap's middle, along x. */
const SPAN = 16;
const K = 12;

/** A link's outline round its centre: a stadium at radius `r`, from its far (-x) end round and back. */
function stadium(c: P2, r: number): P2[] {
  const arc = (cu: number, a0: number): P2[] =>
    Array.from({ length: K + 1 }, (_, k) => {
      const a = ((a0 + (180 * k) / K) * Math.PI) / 180;
      return [c[0] + cu + r * Math.cos(a), c[1] + r * Math.sin(a)];
    });
  const left = arc(-L / 2, 90);
  // from the far end's middle: down its lower half, the near end, and up the far end's upper half
  return [...left.slice(K / 2), ...arc(L / 2, -90), ...left.slice(0, K / 2 + 1)];
}

export const notFound: FigureDef<{ apart: number }> = {
  id: "not-found-figure",
  label: WORDS.label,
  parts: ["link"],
  say: WORDS.say,
  rest: { apart: 0 },
  answer: (part, reach) => ({ apart: part === "link" ? mixN(1.2, 1.8, reach) : 0 }),
  christmas: { accent: "gold", red: false },
  build(sc, { apart }) {
    // the links run x -27.2…27.2 and y -5.2…5.2: equal margins all round
    sc.plinth(-31, -9, 31, 9, PLINTH);
    // each link one solid: its outer ring, then its inner ring back, cut once at its far end, out of sight
    const link = (c: P2, mat: Mat) =>
      sc.prism([...stadium(c, R), ...stadium(c, RI).reverse()], PLINTH, PLINTH + THICK, "z", mat);
    link([-SPAN, 0], "paper");
    // where they broke: a slash either side of the gap's middle
    const slash = (62 * Math.PI) / 180;
    for (const s of [-1, 1]) {
      const p = (r: number): P3 => [s * 1.3 + Math.cos(slash) * r, Math.sin(slash) * r, PLINTH + 0.02];
      sc.line([p(-2.6), p(2.6)], "body", false, WEIGHT.mark);
    }
    sc.part("link", () => {
      link([SPAN - apart, 0], "accent");
    });
  },
};

/** Its props: a div's (its root's, so a className, a style, an id or a handler lands on it) and the figure's own. */
export type NotFoundFigureProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "ref"> & FigureOwnProps;

export const NotFoundFigure = forwardRef<FigureHandle, NotFoundFigureProps>(function NotFoundFigure(
  { label, labels, ...rest },
  ref,
) {
  const { label: name, say } = useWords("not-found-figure", WORDS, { label, say: labels });
  // the root is the core figure's: it carries data-mu-system and every prop given here
  return <Figure ref={ref} def={notFound} label={name} labels={say} data-mu-system="core" {...rest} />;
});
