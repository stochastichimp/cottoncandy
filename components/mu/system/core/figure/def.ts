// @mu-release 1.0.0
/* ══ Figure: the definition ═════════════════════════════════
   What a figure item writes (FigureDef), and the two things made from
   it without a browser: its scene at a pose, and the view that fits it.
   No React and no CSS here, so an export or a check runs anywhere. */

import type { Tone } from "../key/Key";
import { fit, ISO, type P2, Scene, type View } from "./scene";

/** A Christmas colour by name (figure.css names each once as hex, `--mu-figure-<name>`). */
export type ChristmasHue = "pine" | "red" | "gold";

/** A figure's pose: one number per thing that moves (an angle in degrees, a travel in world units, a 0..1 stage). */
export type Pose = Record<string, number>;

export type FigureDef<P extends Pose = Pose> = {
  /** The item's id, written as data-slot. */
  id: string;
  /** What it is, said when it has no label of its own: "A socket panel with one plug out". */
  label: string;
  /** The parts a hand or a key can pick, in key order (words, never shown). */
  parts: readonly string[];
  /** How each part is said; the word itself when left out. */
  say?: Readonly<Record<string, string>>;
  /** A status tone the figure carries by its meaning (a failure is cherry); a buyer's accent never overrides it. */
  tone?: Tone;
  rest: P;
  /** The pose a part asks for at `reach` 0..1 (0.5 the shipped feel). `aim` is the hand in the box, -1..1 each way,
   *  for a figure that turns toward it; null without a hand. Values left out stay at rest. */
  answer(part: string | null, reach: number, aim: P2 | null): Partial<P>;
  /** How long (ms) a value waits before it moves, for a part: the spread from the hand. */
  spread?(part: string | null, key: keyof P & string): number;
  /** The values that land with one small overshoot (core `spring.pop`): a body that seats, hops or clicks home. Every
   *  other value glides (core `spring.glide`); a value that shows a measure always glides, so it lands exactly.
   *  Written through `infer` on purpose: the same keys as `keyof P & string`, but TypeScript 5 then checks a
   *  figure's own pose against the plain `FigureDef` by shape, so `<Figure def={…}>` takes it in a buyer's app.
   *  A generic helper that builds `pops` for an open `P` must cast. */
  pops?: readonly (keyof P extends infer K ? K & string : never)[];
  /** The part whose answer loops when the figure is asked to `play`: the figure's one idea. The first part when left
   *  out. */
  play?: string;
  /** Its colours at Christmas, set across the shelf so no two neighbours match (pine green, Christmas red or champagne
   *  gold; `accent2` only with a `second` part), and `red: false` on a figure red must never touch (a tick, a search,
   *  a lock: anything that could read as a failure). A figure with a status tone has none: its tone wins. */
  christmas?: { accent: ChristmasHue; accent2?: ChristmasHue; red?: false };
  /** The figure's real second part, when it has one (the way already done, where a plug goes): its name in the second
   *  colour picker (`say`). Its pieces are built in `accent2` (or `ghost2`); without it the figure has one accent. */
  second?: { say: string };
  /** Does `aim` matter with no part under the hand? (a figure that follows the hand anywhere). */
  follows?: boolean;
  /** Builds the figure at a pose into the scene, back to front, naming each part's pieces. */
  build(sc: Scene, pose: P): void;
};

/** The pose a part asks for: the rest, with the answer's values over it (a value the answer leaves out stays at rest). */
export function poseOf<P extends Pose>(def: FigureDef<P>, part: string | null, reach: number, aim: P2 | null): P {
  const out: Pose = { ...def.rest };
  for (const [k, x] of Object.entries(def.answer(part, reach, aim))) if (typeof x === "number") out[k] = x;
  return out as P;
}

/** A figure's scene at a pose. */
export function sceneOf<P extends Pose>(def: FigureDef<P>, pose: P): Scene {
  const sc = new Scene(ISO);
  def.build(sc, pose);
  return sc;
}

/** The view that fits a figure's rest (sized by it) and every part's strongest answer (and, for one that follows the
 *  hand, its four far corners), so nothing leaves the box at any reach. */
export function viewOf(def: FigureDef): View {
  const rest = poseOf(def, null, 0.5, null);
  const poses = [null, ...def.parts].flatMap((p) => [0, 1].map((k) => poseOf(def, p, k, null)));
  if (def.follows)
    for (const a of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ] as P2[])
      for (const p of [null, ...def.parts]) poses.push(poseOf(def, p, 1, a));
  return fit(
    sceneOf(def, rest),
    poses.map((p) => sceneOf(def, p)),
  );
}
