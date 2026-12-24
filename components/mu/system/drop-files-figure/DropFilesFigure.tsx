"use client";
// @mu-release 1.0.0

/* ══ Drop files figure ═════════════════════════════════════
   Drop files here: a drop pad, its edge marked in dashes, and over it
   a big arrow pointing down, the accent, with two sheets waiting above
   it, dashed: files on their way in.

   The hand over the pad brings the arrow and the sheets down toward
   it, one after another, and they lift back.

   Pose: `arrow` and `sheets`, how far each has come down (world
   units). The sheets wait 120 ms after the arrow. */

import "../core/tokens.css";
import { type ComponentProps, forwardRef } from "react";
import {
  Figure,
  type FigureDef,
  type FigureHandle,
  type FigureOwnProps,
  loop,
  type P2,
  PLINTH,
} from "../core/figure/Figure";
import { useWords } from "../core/language";

/** Its name and each part's words, for a language pack ("drop-files-figure"). */
const WORDS = {
  label: "A drop pad with an arrow pointing down at it and two sheets above",
  say: { pad: "the pad, taking the files" },
};

const PAD = PLINTH + 2;
const ARROW = PAD + 6;
const SHEETS = ARROW + 22;
// the arrow's outline in x and z, its point at the bottom
const SHAPE: P2[] = [
  [-2.2, 14],
  [2.2, 14],
  [2.2, 6.5],
  [6.2, 6.5],
  [0, 0],
  [-6.2, 6.5],
  [-2.2, 6.5],
];

export const dropFiles: FigureDef<{ arrow: number; sheets: number }> = {
  id: "drop-files-figure",
  label: WORDS.label,
  parts: ["pad"],
  say: WORDS.say,
  rest: { arrow: 0, sheets: 0 },
  answer: (part) => (part === "pad" ? { arrow: 3.5, sheets: 5.5 } : { arrow: 0, sheets: 0 }),
  spread: (part, key) => (part === "pad" && key === "sheets" ? 120 : 0),
  christmas: { accent: "gold", red: false },
  build(sc, { arrow, sheets }) {
    sc.plinth(-24, -24, 24, 24, PLINTH);
    sc.box(-19, -19, PLINTH, 19, 19, PAD, "paper", 4);
    sc.detail(loop(-15.5, -15.5, 15.5, 15.5, 3, PAD), "body", undefined, undefined, true);
    sc.part("pad", () => {
      // the arrow first, standing up on the pad's centre line, square to the pad's edges, pointing down at it; its top
      // stays under the lower sheet at every reach
      sc.prism(
        SHAPE.map(([u, v]) => [u * 1.4, ARROW - arrow + v * 1.4] as P2),
        -1.4,
        1.4,
        "y",
        "accent",
      );
      // then the two sheets above it, dashed, level and square to the pad, the second just behind and above the first
      const z = SHEETS - sheets;
      sc.box(-8.5, -10.5, z + 1.6, 5.5, 7.5, z + 2.1, "ghost", 0.8);
      sc.box(-7, -9, z, 7, 9, z + 0.5, "ghost", 0.8);
    });
  },
};

/** Its props: a div's (its root's, so a className, a style, an id or a handler lands on it) and the figure's own. */
export type DropFilesFigureProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "ref"> & FigureOwnProps;

export const DropFilesFigure = forwardRef<FigureHandle, DropFilesFigureProps>(function DropFilesFigure(
  { label, labels, ...rest },
  ref,
) {
  const { label: name, say } = useWords("drop-files-figure", WORDS, { label, say: labels });
  // the root is the core figure's: it carries data-mu-system and every prop given here
  return <Figure ref={ref} def={dropFiles} label={name} labels={say} data-mu-system="core" {...rest} />;
});
