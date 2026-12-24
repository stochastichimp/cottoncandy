"use client";
// @mu-release 1.0.0

/* ══ Upload done figure ════════════════════════════════════
   Upload complete: a cloud standing on its plinth, and against its face
   a big tick, the accent, its ends and its corner rounded, inside the
   cloud's outline: your files are up.

   The hand over the cloud has the tick hop and land again, and the
   cloud rise a little with it.

   Pose: `hop`, the tick's lift, and `lift`, the cloud's (world units).
   Reach sets the hop (2 to 2.5). */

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

/** Its name and each part's words, for a language pack ("upload-done-figure"). */
const WORDS = { label: "A cloud with a tick in front of it", say: { cloud: "the cloud, your files up" } };

// the cloud: a flat-bottomed base and three puffs, in x and z about a middle, outlined as one
const BASE = { x0: -15, x1: 15, top: 8 };
const PUFFS: [number, number, number][] = [
  [-8.5, 8, 6.5],
  [1.5, 12, 9],
  [10.5, 7.5, 6],
  [-15, 4, 4],
  [15, 4, 4],
];
const MID: P2 = [0, 7];
function cloud(): P2[] {
  const out: P2[] = [];
  for (let k = 0; k < 120; k++) {
    const a = (k / 120) * Math.PI * 2;
    const d: P2 = [Math.cos(a), Math.sin(a)];
    // how far the ray from the middle reaches before it leaves every shape
    let far = 0;
    for (const [cx, cz, r] of PUFFS) {
      const ox = MID[0] - cx;
      const oz = MID[1] - cz;
      const b = ox * d[0] + oz * d[1];
      const c = ox * ox + oz * oz - r * r;
      const disc = b * b - c;
      if (disc >= 0) far = Math.max(far, -b + Math.sqrt(disc));
    }
    // the base: a box from the ground to its top, the ray's exit from it
    const tx = d[0] > 0 ? (BASE.x1 - MID[0]) / d[0] : d[0] < 0 ? (BASE.x0 - MID[0]) / d[0] : Infinity;
    const tz = d[1] > 0 ? (BASE.top - MID[1]) / d[1] : d[1] < 0 ? (0 - MID[1]) / d[1] : Infinity;
    far = Math.max(far, Math.min(tx, tz));
    // nothing below the ground
    const z = MID[1] + d[1] * far;
    out.push([MID[0] + d[0] * far, Math.max(0, z)]);
  }
  return out;
}
const CLOUD = cloud();

// the tick: the core's, 4.5 to the unit, from A down to its corner B and up to C, H either side, round at its ends
// and its outer corner
const K = 4.5;
const B0: P2 = [-2, -0.5];
const [CU, CV] = TICK[1] ?? [0, 0];
const [A, B, C] = TICK.map(([u, v]): P2 => [B0[0] + K * (u - CU), B0[1] + K * (v - CV)]) as [P2, P2, P2];
const H = 1.7;
const deg = (p: P2) => (Math.atan2(p[1], p[0]) * 180) / Math.PI;
/** A segment's unit normal on its left (the tick's inner side). */
const left = (p: P2, q: P2): P2 => {
  const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
  return [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
};
const arc = ([cx, cy]: P2, a0: number, a1: number, n = 8): P2[] =>
  Array.from({ length: n + 1 }, (_, k) => {
    const a = ((a0 + ((a1 - a0) * k) / n) * Math.PI) / 180;
    return [cx + H * Math.cos(a), cy + H * Math.sin(a)] as P2;
  });
const N1 = left(A, B);
const N2 = left(B, C);
// the inner corner, where the two inner edges meet
const inner = (): P2 => {
  const p: P2 = [A[0] + H * N1[0], A[1] + H * N1[1]];
  const q: P2 = [B[0] + H * N2[0], B[1] + H * N2[1]];
  const d1: P2 = [B[0] - A[0], B[1] - A[1]];
  const d2: P2 = [C[0] - B[0], C[1] - B[1]];
  const t = ((q[0] - p[0]) * d2[1] - (q[1] - p[1]) * d2[0]) / (d1[0] * d2[1] - d1[1] * d2[0]);
  return [p[0] + t * d1[0], p[1] + t * d1[1]];
};
const T1 = deg(N1);
const T2 = deg(N2);
const MARK: P2[] = [
  [A[0] + H * N1[0], A[1] + H * N1[1]],
  inner(),
  [C[0] + H * N2[0], C[1] + H * N2[1]],
  ...arc(C, T2, T2 - 180),
  ...arc(B, T2 - 180, T1 - 180),
  ...arc(A, T1 - 180, T1 - 360),
];

export const uploadDone: FigureDef<{ hop: number; lift: number }> = {
  id: "upload-done-figure",
  label: WORDS.label,
  parts: ["cloud"],
  say: WORDS.say,
  rest: { hop: 0, lift: 0 },
  pops: ["hop"],
  answer: (part, reach) => (part === "cloud" ? { hop: mixN(2, 2.5, reach), lift: 1 } : { hop: 0, lift: 0 }),
  spread: (part, key) => (part === "cloud" && key === "lift" ? 60 : 0),
  christmas: { accent: "pine", red: false },
  build(sc, { hop, lift }) {
    sc.plinth(-23, -9, 23, 7, PLINTH);
    sc.part("cloud", () => {
      sc.prism(
        CLOUD.map(([u, v]) => [u, PLINTH + lift + v] as P2),
        -5,
        0,
        "y",
        "paper",
      );
      sc.prism(
        MARK.map(([u, v]) => [u, PLINTH + 7 + hop + v] as P2),
        0,
        2.8,
        "y",
        "accent",
      );
    });
  },
};

/** Its props: a div's (its root's, so a className, a style, an id or a handler lands on it) and the figure's own. */
export type UploadDoneFigureProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "ref"> & FigureOwnProps;

export const UploadDoneFigure = forwardRef<FigureHandle, UploadDoneFigureProps>(function UploadDoneFigure(
  { label, labels, ...rest },
  ref,
) {
  const { label: name, say } = useWords("upload-done-figure", WORDS, { label, say: labels });
  // the root is the core figure's: it carries data-mu-system and every prop given here
  return <Figure ref={ref} def={uploadDone} label={name} labels={say} data-mu-system="core" {...rest} />;
});
