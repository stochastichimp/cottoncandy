"use client";
// @mu-release 1.0.0

/* ══ Offline figure ════════════════════════════════════════
   You're offline: an antenna on its round foot, a status light on the
   foot's front, its tip the accent, and its signal drawn round the tip
   as three arcs either side, in the upright plane across the foot,
   faint and dashed, a slash through them: no signal.

   The hand over the antenna has the arcs try to form, nearest first,
   one by one; they go solid, then fade back to dashes.

   Pose: `a0`, `a1`, `a2`: each arc's strength, nearest first (0
   dashed, 1 solid); each glides. Each arc waits 140 ms after the one
   before. */

import "../core/tokens.css";
import { type ComponentProps, forwardRef } from "react";
import {
  Figure,
  type FigureDef,
  type FigureHandle,
  type FigureOwnProps,
  type P3,
  PLINTH,
  WEIGHT,
} from "../core/figure/Figure";
import { useWords } from "../core/language";

/** Its name and each part's words, for a language pack ("offline-figure"). */
const WORDS = { label: "An antenna with its signal arcs dashed", say: { antenna: "the antenna, trying for a signal" } };

const BASE = PLINTH + 3.5;
const TIP = BASE + 19;
const RADII = [5, 8.5, 12] as const;
type Pose = { a0: number; a1: number; a2: number };

export const offline: FigureDef<Pose> = {
  id: "offline-figure",
  label: WORDS.label,
  parts: ["antenna"],
  say: WORDS.say,
  rest: { a0: 0, a1: 0, a2: 0 },
  answer: (part) => (part === "antenna" ? { a0: 1, a1: 1, a2: 1 } : { a0: 0, a1: 0, a2: 0 }),
  spread: (part, key) => (part === "antenna" ? 140 * Number(key.slice(1)) : 0),
  christmas: { accent: "pine", red: false },
  build(sc, pose) {
    sc.plinth(-14, -14, 14, 14, PLINTH);
    // the base: a round foot, a status light on its front
    sc.cyl(0, 0, PLINTH, BASE, 8.5, "body", undefined, 40);
    sc.dot([0, 8.55, BASE - 1.6], 0.6, "body");
    sc.cyl(0, 0, BASE, BASE + 1.2, 3.4, "body", undefined, 24);
    sc.part("antenna", () => {
      // the mast, and its tip
      sc.cyl(0, 0, BASE + 1.2, TIP, 0.8, "body", undefined, 16);
      sc.cyl(0, 0, TIP, TIP + 3, 2.4, "accent", undefined, 20);
      // the arcs, either side of the tip in the upright x plane through it
      const c: P3 = [0, 0, TIP + 1.5];
      const at = (u: number, v: number): P3 => [c[0] + u, c[1], c[2] + v];
      RADII.forEach((r, i) => {
        const on = (pose[`a${i}` as keyof Pose] ?? 0) > 0.5;
        for (const [a0, a1] of [
          [-45, 45],
          [135, 225],
        ] as const) {
          const pts: P3[] = [];
          for (let k = 0; k <= 14; k++) {
            const a = ((a0 + ((a1 - a0) * k) / 14) * Math.PI) / 180;
            pts.push(at(r * Math.cos(a), r * Math.sin(a)));
          }
          sc.line(pts, on ? "accent" : "body", !on, on ? WEIGHT.mark : WEIGHT.fine);
        }
      });
      // no signal: a slash through the arcs, centred on them, drawn last so a solid arc never covers it; its
      // fall of 4.5 over 12 along x reads as a 45° stroke on screen, so it stays clear of the mast's foot
      sc.line([at(-12, 4.5), at(12, -4.5)], "body", false, WEIGHT.mark);
    });
  },
};

/** Its props: a div's (its root's, so a className, a style, an id or a handler lands on it) and the figure's own. */
export type OfflineFigureProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "ref"> & FigureOwnProps;

export const OfflineFigure = forwardRef<FigureHandle, OfflineFigureProps>(function OfflineFigure(
  { label, labels, ...rest },
  ref,
) {
  const { label: name, say } = useWords("offline-figure", WORDS, { label, say: labels });
  // the root is the core figure's: it carries data-mu-system and every prop given here
  return <Figure ref={ref} def={offline} label={name} labels={say} data-mu-system="core" {...rest} />;
});
