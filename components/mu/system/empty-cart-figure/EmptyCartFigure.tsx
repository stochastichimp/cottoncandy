"use client";
// @mu-release 1.0.0

/* ══ Empty cart figure ═════════════════════════════════════
   Your cart is empty: a paper shopping bag standing open, nothing in
   it, its handles the accent, leaning out over its rim.

   The hand over the bag stands its handles up, ready to carry, and
   they lean back out: still empty.

   Pose: `flop`, how far the handles lean out (degrees, 0 upright). */

import "../core/tokens.css";
import { type ComponentProps, forwardRef } from "react";
import {
  arcBand,
  Figure,
  type FigureDef,
  type FigureHandle,
  type FigureOwnProps,
  PLINTH,
  turn,
} from "../core/figure/Figure";
import { useWords } from "../core/language";

/** Its name and each part's words, for a language pack ("empty-cart-figure"). */
const WORDS = { label: "A paper shopping bag, open and empty", say: { bag: "the bag, empty" } };

const X = 9;
const Y = 6;
const TALL = 21;
const T = 0.6;
const RIM = PLINTH + TALL;

export const emptyCart: FigureDef<{ flop: number }> = {
  id: "empty-cart-figure",
  label: WORDS.label,
  parts: ["bag"],
  say: WORDS.say,
  rest: { flop: 30 },
  answer: (part) => ({ flop: part === "bag" ? 0 : 30 }),
  christmas: { accent: "red" },
  build(sc, { flop }) {
    sc.plinth(-18, -16, 18, 16, PLINTH);
    // a handle: a solid half-ring standing on one rim, as thick as the wall, turned out about the rim
    const handle = (y: number, out: number) => {
      sc.prism(
        arcBand(0, RIM - 0.4, 3.8, 4.8, 0, 180),
        y - T / 2,
        y + T / 2,
        "y",
        "accent",
        turn("x", out, [0, y, RIM]),
      );
    };
    sc.part("bag", () => {
      // the back handle (leaning out to -y), and the walls from the back round to the front, the floor inside
      handle(-Y + T / 2, flop);
      sc.box(-X, -Y, PLINTH, X, -Y + T, RIM, "paper", 0);
      sc.box(-X, -Y, PLINTH, -X + T, Y, RIM, "paper", 0);
      sc.box(-X + T, -Y + T, PLINTH, X - T, Y - T, PLINTH + 0.8, "paper", 0);
      sc.box(X - T, -Y, PLINTH, X, Y, RIM, "paper", 0);
      sc.box(-X, Y - T, PLINTH, X, Y, RIM, "paper", 0);
      // the fold under the rim, on the front
      sc.detail(
        [
          [-X, Y + 0.02, RIM - 3],
          [X, Y + 0.02, RIM - 3],
        ],
        "body",
        undefined,
        [0, 1, 0],
      );
      // its side folded in: the gusset's crease, a V down from the rim
      sc.detail(
        [
          [X + 0.02, -Y, RIM - 3],
          [X + 0.02, Y, RIM - 3],
        ],
        "body",
        undefined,
        [1, 0, 0],
      );
      sc.detail(
        [
          [X + 0.02, -Y + 0.3, RIM],
          [X + 0.02, 0, RIM - 8],
          [X + 0.02, Y - 0.3, RIM],
        ],
        "body",
        undefined,
        [1, 0, 0],
      );
      sc.detail(
        [
          [X + 0.02, 0, RIM - 8],
          [X + 0.02, 0, PLINTH + 3],
        ],
        "body",
        undefined,
        [1, 0, 0],
      );
      handle(Y - T / 2, -flop);
    });
  },
};

/** Its props: a div's (its root's, so a className, a style, an id or a handler lands on it) and the figure's own. */
export type EmptyCartFigureProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "ref"> & FigureOwnProps;

export const EmptyCartFigure = forwardRef<FigureHandle, EmptyCartFigureProps>(function EmptyCartFigure(
  { label, labels, ...rest },
  ref,
) {
  const { label: name, say } = useWords("empty-cart-figure", WORDS, { label, say: labels });
  // the root is the core figure's: it carries data-mu-system and every prop given here
  return <Figure ref={ref} def={emptyCart} label={name} labels={say} data-mu-system="core" {...rest} />;
});
