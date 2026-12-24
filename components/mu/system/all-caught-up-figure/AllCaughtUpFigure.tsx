"use client";
// @mu-release 1.0.0

/* ══ All caught up figure ══════════════════════════════════
   All caught up: a neat pile of notification cards, every one read,
   each card a little behind the one above it, and a big tick standing
   on the top card, its ends and its corner rounded. The tick is the
   accent.

   The hand over the cards squares the pile up, one on another; over
   the tick it hops and lands again.

   Pose: `mess`, how far the pile fans back (0 squared, 1 at rest),
   and `hop`, the tick's lift (world units). Reach sets the hop (2 to
   3.5). */

import "../core/tokens.css";
import { type ComponentProps, forwardRef } from "react";
import {
  Figure,
  type FigureDef,
  type FigureHandle,
  type FigureOwnProps,
  mixN,
  type P2,
  PLINTH,
  TICK,
} from "../core/figure/Figure";
import { useWords } from "../core/language";

/** Its name and each part's words, for a language pack ("all-caught-up-figure"). */
const WORDS = {
  label: "A neat pile of read notification cards with a tick on top",
  say: { stack: "the cards, squared up", tick: "the tick" },
};

const CARDS = 4;
const T = 1.7;
const top = PLINTH + CARDS * T;
/** The top card's middle (x, y): the pile fans back from it, so it sits forward and right of the plinth's middle. */
const CX = 2;
const CY = 3;

// the tick: the core's tick scaled up, a stroke from A down to its corner B and up to C, `H` either side,
// its ends and its outer corner round
const [A, B, C] = TICK.map(([u, v]) => [5 * u, 5 * v + 4] as P2) as [P2, P2, P2];
const H = 1.7;
// each leg's unit normal on the inner (upper) side, and its angle in degrees
const normal = (p: P2, q: P2): P2 => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
};
const n1 = normal(A, B);
const n2 = normal(B, C);
const deg = ([x, y]: P2) => (Math.atan2(y, x) * 180) / Math.PI;
const arc = ([cx, cy]: P2, a0: number, a1: number, n = 8): P2[] =>
  Array.from({ length: n + 1 }, (_, k) => {
    const a = ((a0 + ((a1 - a0) * k) / n) * Math.PI) / 180;
    return [cx + H * Math.cos(a), cy + H * Math.sin(a)];
  });
const miter = H / (1 + n1[0] * n2[0] + n1[1] * n2[1]);
const STROKE: P2[] = [
  // the inner side, from A to the corner to C
  [A[0] + H * n1[0], A[1] + H * n1[1]],
  [B[0] + miter * (n1[0] + n2[0]), B[1] + miter * (n1[1] + n2[1])],
  [C[0] + H * n2[0], C[1] + H * n2[1]],
  // round over C, back down the outer side, round the corner, up to A and round over it
  ...arc(C, deg(n2), deg(n2) - 180),
  ...arc(B, deg(n2) - 180, deg(n1) - 180),
  ...arc(A, deg(n1) - 180, deg(n1) - 360),
];

export const allCaughtUp: FigureDef<{ mess: number; hop: number }> = {
  id: "all-caught-up-figure",
  label: WORDS.label,
  parts: ["stack", "tick"],
  say: WORDS.say,
  rest: { mess: 1, hop: 0 },
  pops: ["hop"],
  play: "tick",
  answer: (part, reach) =>
    part === "tick"
      ? { mess: 1, hop: mixN(2, 3.5, reach) }
      : part === "stack"
        ? { mess: 0, hop: 0 }
        : { mess: 1, hop: 0 },
  christmas: { accent: "gold", red: false },
  build(sc, { mess, hop }) {
    sc.plinth(-21, -18, 21, 18, PLINTH);
    sc.part("stack", () => {
      for (let i = 0; i < CARDS; i++) {
        // each card a step behind the one above it
        const back = (CARDS - 1 - i) * mess;
        const dx = -1.4 * back;
        const dy = -2 * back;
        const z = PLINTH + i * T;
        sc.box(CX - 15 + dx, CY - 11 + dy, z, CX + 15 + dx, CY + 11 + dy, z + T, "paper", 3);
      }
      // the top card: who it was from, and two lines of what it said
      sc.cyl(CX - 9.5, CY + 4.5, top, top + 0.5, 2.6, "body", undefined, 24);
      sc.detail([
        [CX - 5, CY + 6.2, top],
        [CX + 9, CY + 6.2, top],
      ]);
      sc.detail([
        [CX - 5, CY + 3, top],
        [CX + 4, CY + 3, top],
      ]);
      sc.detail([
        [CX - 11, CY - 1, top],
        [CX + 11, CY - 1, top],
      ]);
    });
    sc.part("tick", () => {
      const lift = top + H + 1 + hop;
      sc.prism(
        STROKE.map(([u, v]) => [CX + 0.5 + u, v + lift] as P2),
        CY - 6.2,
        CY - 3.2,
        "y",
        "accent",
      );
    });
  },
};

/** Its props: a div's (its root's, so a className, a style, an id or a handler lands on it) and the figure's own. */
export type AllCaughtUpFigureProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "ref"> & FigureOwnProps;

export const AllCaughtUpFigure = forwardRef<FigureHandle, AllCaughtUpFigureProps>(function AllCaughtUpFigure(
  { label, labels, ...rest },
  ref,
) {
  const { label: name, say } = useWords("all-caught-up-figure", WORDS, { label, say: labels });
  // the root is the core figure's: it carries data-mu-system and every prop given here
  return <Figure ref={ref} def={allCaughtUp} label={name} labels={say} data-mu-system="core" {...rest} />;
});
