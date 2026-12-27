// @mu-release 1.0.0

/* ══ An agent's flat face ════════════════════════════════════
   The face a chat list draws by itself: a robot's head, a dark screen and two eyes, flat, a few shapes in code, so there is
   no picture to load. Drawn on whole pixels at 16 (a menu), 24 and 28 (a task), 32 (a folded list's strip) and 36 (a
   row), in the agent's colour, one of eight, a step lighter by night, or in grey. What the agent is at stands on it as
   one dot, where a core orb's stands: running lilac, asking amber, failed cherry, cut out of what is under it
   (`--mu-bot-cut`).

   A list takes another face through its `face`: it is handed what this one is (AgentFaceProps), so a core bot, an
   avatar or your own picture stands in its place. */

import "../core/tokens.css";
import "./entity-row.css";
import type { ReactNode } from "react";
import type { Step } from "../core/key/Key";

/** An agent's identity: one of eight colours: blue, teal, green, honey, coral, violet, slate and sky, in this order. */
export type AgentTint = "navy" | "petrol" | "sage" | "sand" | "clay" | "plum" | "graphite" | "silver";

/** What a face is told of its agent. */
export type AgentFaceProps = {
  /** 16 in a menu, 24 or 28 beside a task, 32 in a folded list, 36 in a row. */
  size: 16 | Exclude<Step, 40>;
  /** Its colour; left out, grey. */
  tint?: AgentTint;
  /** The agent's initial, for a face that draws one. */
  initial?: string;
  /** What it is at: the dot. */
  mark?: "running" | "asking" | "failed";
  /** At work, where the row's face says more than its dot (`unreadOnFace`). */
  working?: boolean;
  /** How many are unread, where the row's face holds them (`unreadOnFace`). */
  unread?: number;
};
/** A list's own faces, in place of the flat one: `(face) => <Bot {...face} />`. */
export type AgentFaceSlot = (face: AgentFaceProps) => ReactNode;

/* the drawing at each size: the head, the screen and the eyes, each [x, y, width, height, corner], on whole pixels */
const DRAWN = {
  16: [
    [1, 2, 14, 12, 4.5],
    [3, 5, 10, 6, 3],
    [5, 6, 2, 4, 1],
    [9, 6, 2, 4, 1],
  ],
  24: [
    [2, 3, 20, 18, 7],
    [5, 7, 14, 10, 4],
    [8, 10, 2, 4, 1],
    [14, 10, 2, 4, 1],
  ],
  28: [
    [2, 3, 24, 22, 8],
    [6, 8, 16, 12, 5],
    [9, 11, 3, 6, 1.5],
    [16, 11, 3, 6, 1.5],
  ],
  32: [
    [2, 4, 28, 24, 9],
    [6, 9, 20, 14, 6],
    [11, 13, 3, 6, 1.5],
    [18, 13, 3, 6, 1.5],
  ],
  36: [
    [2, 4, 32, 28, 10],
    [7, 10, 22, 16, 7],
    [11, 15, 4, 6, 2],
    [21, 15, 4, 6, 2],
  ],
} as const;

/** The flat face. The name beside it says who it is, so a reader hears nothing of it. */
export const AgentFace = ({ size, tint, mark }: AgentFaceProps) => (
  <span data-slot="bot" className="mu-entity-row-face" data-size={size} data-tint={tint} aria-hidden="true">
    <svg width={size} height={size} aria-hidden="true">
      {DRAWN[size].map(([x, y, width, height, rx]) => (
        <rect key={x} x={x} y={y} width={width} height={height} rx={rx} />
      ))}
    </svg>
    {mark && <span className="mu-entity-row-face-mark" data-mark={mark} />}
  </span>
);
