"use client";
// @mu-release 1.0.0

/* ══ Uploading figure ══════════════════════════════════════
   Going up: a lift's call panel standing square on its foot, its face
   toward us, its up button lit. The plate is screwed at its corners, a
   small floor display sits at its top showing the up arrow, and the two
   round buttons sit in their bezels below, up over down, each with a
   raised arrow. The lit up button is the accent.

   The hand over the panel presses the up button: it sinks into its
   bezel, with one small overshoot, and rises again when the hand
   leaves; it stays lit.

   Pose: `press`, how far the up button is pressed (0…1). Reach sets how
   far (0.8 to 1). */

import "../core/tokens.css";
import { type ComponentProps, forwardRef } from "react";
import {
  circle,
  Figure,
  type FigureDef,
  type FigureHandle,
  type FigureOwnProps,
  type Mat,
  mixN,
  type P2,
  type P3,
  PLINTH,
  rrect,
  WEIGHT,
} from "../core/figure/Figure";
import { useWords } from "../core/language";

/** Its name and each part's words, for a language pack ("uploading-figure"). */
const WORDS = { label: "A lift call panel, its up button lit", say: { panel: "the up button, pressed" } };

/** The plate: its half width, its foot and top, its face (y). */
const HALF = 9.5;
const FOOT = PLINTH + 2.6;
const TOP = FOOT + 32;
const FACE = 0;
/** The buttons: their centres (z), the bezel's and the button's radius, and how far a button stands out. */
const UP = FOOT + 17;
const DOWN = FOOT + 7;
const BEZEL = 4.4;
const BUTTON = 3.3;
const STAND = 1.4;

/** An arrow on a face at (x, z), pointing up (1) or down (-1), size s. */
const arrow = (z: number, dir: 1 | -1, s: number, y: number): P3[] => [
  [-s, y, z - dir * s * 0.5],
  [0, y, z + dir * s * 0.7],
  [s, y, z - dir * s * 0.5],
];

export const uploading: FigureDef<{ press: number }> = {
  id: "uploading-figure",
  label: WORDS.label,
  parts: ["panel"],
  say: WORDS.say,
  rest: { press: 0 },
  pops: ["press"],
  answer: (part, reach) => (part === "panel" ? { press: mixN(0.8, 1, reach) } : { press: 0 }),
  christmas: { accent: "pine" },
  build(sc, { press }) {
    sc.plinth(-16, -9.5, 16, 8.5, PLINTH);
    sc.part("panel", () => {
      // the foot, and the plate standing in it, screwed at its corners
      sc.box(-HALF - 2, -5, PLINTH, HALF + 2, 4, FOOT, "body", 1.4);
      sc.box(-HALF, -2, FOOT, HALF, FACE, TOP, "body", 2);
      for (const [x, z] of [
        [-HALF + 2, FOOT + 2],
        [HALF - 2, FOOT + 2],
        [-HALF + 2, TOP - 2],
        [HALF - 2, TOP - 2],
      ] as const)
        sc.screw([x, FACE + 0.01, z], 0.7, "y");
      // the floor display at the top, the up arrow lit in it
      sc.prism(rrect(-HALF + 3.2, TOP - 8.5, HALF - 3.2, TOP - 3.5, 1), FACE, FACE + 0.4, "y", "dark");
      sc.line(arrow(TOP - 6.2, 1, 1.8, FACE + 0.41), "accent", false, WEIGHT.mark);
      // the buttons in their bezels: up (lit, pressed by the hand) over down
      for (const [z, dir] of [
        [UP, 1],
        [DOWN, -1],
      ] as const) {
        const lit = dir === 1;
        const mat: Mat = lit ? "accent" : "body";
        const out = STAND - (lit ? 1.1 * press : 0);
        sc.prism(circle(0, z, BEZEL), FACE, FACE + 0.7, "y", "body");
        sc.prism(circle(0, z, BUTTON), FACE + 0.7, FACE + 0.7 + out, "y", mat);
        // a raised arrow on the button's face: up on the lit one, down on the other
        const f = FACE + 0.7 + out;
        // its head, and its stem from under the head, so it reads as an arrow
        const raised: P2[] = [
          [-1.8, z - dir * 0.75],
          [0, z + dir * 1.95],
          [1.8, z - dir * 0.75],
          [0.65, z - dir * 0.75],
          [0.65, z - dir * 2.05],
          [-0.65, z - dir * 2.05],
          [-0.65, z - dir * 0.75],
        ];
        sc.prism(raised, f, f + 0.4, "y", lit ? "paper" : "body");
      }
    });
  },
};

/** Its props: a div's (its root's, so a className, a style, an id or a handler lands on it) and the figure's own. */
export type UploadingFigureProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "ref"> & FigureOwnProps;

export const UploadingFigure = forwardRef<FigureHandle, UploadingFigureProps>(function UploadingFigure(
  { label, labels, ...rest },
  ref,
) {
  const { label: name, say } = useWords("uploading-figure", WORDS, { label, say: labels });
  // the root is the core figure's: it carries data-mu-system and every prop given here
  return <Figure ref={ref} def={uploading} label={name} labels={say} data-mu-system="core" {...rest} />;
});
