"use client";
// @mu-release 1.0.0

/* ══ Setup workspace figure ════════════════════════════════
   Set up your workspace, three steps: a stepper, three round keys on a
   track. The first is done, pressed down with a tick on it; the
   second, the accent, is next, raised with its number; the third waits
   with its number. The way done, from the first key to the second, is a
   strip in the track's groove, in the second accent (`second`: the
   track). The tick and the numbers lie flat on the keys' tops.

   The hand over the second key presses it: it sinks with a click, its
   number turns to a tick, and the strip glides on toward the third.

   Pose: `press`, the second key's press (0…1), past half way showing
   its tick, and `fill`, how far the strip runs on from the second key
   toward the third (0…1, half way at 1). */

import "../core/tokens.css";
import { type ComponentProps, forwardRef } from "react";
import {
  circle,
  closed,
  Figure,
  type FigureDef,
  type FigureHandle,
  type FigureOwnProps,
  mixN,
  type P2,
  type P3,
  PLINTH,
  TICK,
  WEIGHT,
} from "../core/figure/Figure";
import { useWords } from "../core/language";

/** Its name and each part's words, for a language pack ("setup-workspace-figure"). */
const WORDS = {
  label: "A stepper of three keys, the first done and the second next",
  say: { next: "step two, next" },
  second: "Track",
};

const BAR = PLINTH + 3;
// the bar's ends are round (its corner radius is half its depth), so the end keys sit on those round ends' centres:
// all three on one line, equal gaps, each well concentric with what it sits in
const HALF = 8.5;
const XS = [-(25 - HALF), 0, 25 - HALF] as const;
// keys a little narrower than the bar is deep, so the gold between them reads
const R = 4.6;
const TRACK = 1.5;
const UP = 4;
// a done key sits a little lower than a waiting one, still on the same line
const DOWN = 2.8;

// a mark lying in a key's top, square on the grid: the glyph's x runs along -y and its y along -x, the top face's own
// axes as the eye sees them (x up to the right, y up to the left)
const glyph = (cx: number, z: number, pts: readonly P2[], s = 1.8): P3[] =>
  pts.map(([gx, gy]): P3 => [cx - gy * s, -gx * s, z]);
const TWO: P2[] = [
  [-1, 0.9],
  [-0.5, 1.5],
  [0.5, 1.5],
  [1, 1],
  [1, 0.4],
  [-1, -1.5],
  [1.1, -1.5],
];
const THREE: P2[] = [
  [-1, 1.1],
  [-0.4, 1.55],
  [0.5, 1.55],
  [1, 1.05],
  [0.9, 0.35],
  [-0.1, 0],
  [0.95, -0.4],
  [1.05, -1.05],
  [0.5, -1.55],
  [-0.4, -1.55],
  [-1, -1.1],
];

export const setupWorkspace: FigureDef<{ press: number; fill: number }> = {
  id: "setup-workspace-figure",
  label: WORDS.label,
  parts: ["next"],
  say: WORDS.say,
  rest: { press: 0, fill: 0 },
  pops: ["press"],
  answer: (part) => (part === "next" ? { press: 1, fill: 1 } : { press: 0, fill: 0 }),
  second: { say: WORDS.second },
  christmas: { accent: "pine", accent2: "gold" },
  build(sc, { press, fill }) {
    sc.plinth(-30.5, -14, 30.5, 14, PLINTH);
    sc.box(-25, -HALF, PLINTH, 25, HALF, BAR, "body", HALF);
    // the groove along the bar, first key to last, and the keys' wells, under the strip
    sc.detail([
      [XS[0], 0, BAR],
      [XS[2], 0, BAR],
    ]);
    for (const x of XS) sc.detail(closed(circle(x, 0, R + 0.8, 28)).map(([u, v]) => [u, v, BAR] as P3));
    // the way done, the second part: a strip in the groove from the first key on, wide enough to read at card size
    sc.box(XS[0], -TRACK, BAR, mixN(XS[1], XS[2], fill * 0.5), TRACK, BAR + 0.35, "accent2", TRACK);
    // a key; its tick tells the state, so it is a mark, its number a drawn line
    const key = (x: number, h: number, mat: "paper" | "accent", done: boolean, digit: P2[]) => {
      sc.cyl(x, 0, BAR, BAR + h, R, mat, undefined, 32);
      if (done) sc.line(glyph(x, BAR + h + 0.02, TICK), "body", false, WEIGHT.mark);
      else sc.line(glyph(x, BAR + h + 0.02, digit), "body", false, WEIGHT.line);
    };
    key(XS[0], DOWN, "paper", true, TWO);
    sc.part("next", () => {
      key(XS[1], mixN(UP, DOWN, press), "accent", press > 0.5, TWO);
    });
    key(XS[2], UP, "paper", false, THREE);
  },
};

/** Its props: a div's (its root's, so a className, a style, an id or a handler lands on it) and the figure's own. */
export type SetupWorkspaceFigureProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "ref"> &
  FigureOwnProps;

export const SetupWorkspaceFigure = forwardRef<FigureHandle, SetupWorkspaceFigureProps>(function SetupWorkspaceFigure(
  { label, labels, ...rest },
  ref,
) {
  const { label: name, say } = useWords("setup-workspace-figure", WORDS, { label, say: labels });
  // the root is the core figure's: it carries data-mu-system and every prop given here
  return <Figure ref={ref} def={setupWorkspace} label={name} labels={say} data-mu-system="core" {...rest} />;
});
