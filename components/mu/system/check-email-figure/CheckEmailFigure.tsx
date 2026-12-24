"use client";
// @mu-release 1.0.0

/* ══ Check email figure ════════════════════════════════════
   Check your email: an envelope standing on its stand, its flap open,
   and a slip half out of it with a sign-in code on it, four cells in
   the accent.

   The hand over the envelope draws the slip up out of it, the code in
   full view, and it slides back in.

   Pose: `rise`, the slip's lift out of the envelope (world units).
   Reach sets it (5 to 7). */

import "../core/tokens.css";
import { type ComponentProps, forwardRef } from "react";
import {
  Figure,
  type FigureDef,
  type FigureHandle,
  type FigureOwnProps,
  mixN,
  move,
  type P2,
  PLINTH,
} from "../core/figure/Figure";
import { useWords } from "../core/language";

/** Its name and each part's words, for a language pack ("check-email-figure"). */
const WORDS = { label: "An open envelope with a code slip half out of it", say: { envelope: "the code, coming out" } };

const BASE = PLINTH + 2.5;
const W = 15;
const BODY = 19;
const POCKET: P2[] = [
  [-W, 0],
  [W, 0],
  [W, 12.5],
  [0, 5.5],
  [-W, 12.5],
];

export const checkEmail: FigureDef<{ rise: number }> = {
  id: "check-email-figure",
  label: WORDS.label,
  parts: ["envelope"],
  say: WORDS.say,
  rest: { rise: 0 },
  answer: (part, reach) => ({ rise: part === "envelope" ? mixN(5, 7, reach) : 0 }),
  christmas: { accent: "red" },
  build(sc, { rise }) {
    sc.plinth(-21, -10, 21, 9, PLINTH);
    sc.box(-17, -6, PLINTH, 17, 5, BASE, "body", 2.5);
    // the envelope stands upright in its stand's slot
    const m = move(0, 0, BASE - 0.6);
    // the back, its flap open above it
    sc.box(-W, -1.4, 0, W, -0.8, BODY, "paper", 1, m);
    sc.prism(
      [
        [-W + 0.5, BODY - 0.5],
        [W - 0.5, BODY - 0.5],
        [0, BODY + 9],
      ],
      -1.4,
      -0.8,
      "y",
      "paper",
      m,
    );
    sc.part("envelope", () => {
      // the slip and its code
      const s = 5 + rise;
      sc.box(-11.5, -0.7, s, 11.5, -0.2, s + 16, "paper", 0.8, m);
      for (let k = 0; k < 4; k++) {
        const x = -6.9 + k * 4.6;
        sc.box(x - 1.7, -0.2, s + 10.4, x + 1.7, 0.3, s + 14, "accent", 0.6, m);
      }
    });
    // the front, a pocket cut down to a point in the middle
    sc.prism(POCKET, 0, 0.6, "y", "paper", m);
  },
};

/** Its props: a div's (its root's, so a className, a style, an id or a handler lands on it) and the figure's own. */
export type CheckEmailFigureProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "ref"> & FigureOwnProps;

export const CheckEmailFigure = forwardRef<FigureHandle, CheckEmailFigureProps>(function CheckEmailFigure(
  { label, labels, ...rest },
  ref,
) {
  const { label: name, say } = useWords("check-email-figure", WORDS, { label, say: labels });
  // the root is the core figure's: it carries data-mu-system and every prop given here
  return <Figure ref={ref} def={checkEmail} label={name} labels={say} data-mu-system="core" {...rest} />;
});
