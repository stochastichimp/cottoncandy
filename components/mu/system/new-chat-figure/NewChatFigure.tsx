"use client";
// @mu-release 1.0.0

/* ══ New chat figure ═══════════════════════════════════════
   Start a conversation: three speech cards in a neat stack on a plinth,
   each set a step back from the one on it, square to the grid, the top
   one's three lines drawn as dashed ghosts (nothing said yet) with a
   caret lying flat at the start of the first, and a send key beside the
   stack, the accent: the thing that will act.

   The hand over the cards types the lines in, one after another, the
   caret riding the end of the text; leaving, they fade back to ghosts.
   Over the send key: it clicks down and all three lines type in.

   Pose: `type`, how much is typed (0 none, 1 the first line, … 3 all),
   `lift`, the top card rising off the stack, and `press`, the send key
   going down (0…1). Reach sets how much a hand over the cards types. */

import "../core/tokens.css";
import { type ComponentProps, forwardRef } from "react";
import {
  clamp,
  Figure,
  type FigureDef,
  type FigureHandle,
  type FigureOwnProps,
  loop,
  mixN,
  type P2,
  type P3,
  PLINTH,
  rrect,
  WEIGHT,
} from "../core/figure/Figure";
import { useWords } from "../core/language";

/** Its name and each part's words, for a language pack ("new-chat-figure"). */
const WORDS = {
  label: "A stack of speech cards with nothing written yet, and a send key",
  say: { cards: "the cards, typing", send: "the send key, pressed" },
};

const CARD_T = 3.6;
/** The stack, bottom to top: each card's offset, square to the grid and stepped back so all three read. */
const STACK: P2[] = [
  [-11, -9],
  [-8.5, -5.5],
  [-6, -2],
];
/** The top card's three lines: their place across it and their length. */
const LINES: P2[] = [
  [-5.5, 22],
  [-0.5, 15],
  [4.5, 19],
];

/** A speech card's outline: a rounded card with a short tail at its front left. */
function speech(x0: number, y0: number, x1: number, y1: number, r: number): P2[] {
  const ring = rrect(x0, y0, x1, y1, r, 4);
  // the front edge runs from the fourth point of the second corner to the third corner: the tail sits on it
  const at = x0 + r;
  ring.splice(10, 0, [at + 13, y1], [at + 2, y1 + 6.5], [at + 6, y1]);
  return ring;
}

export const newChat: FigureDef<{ type: number; lift: number; press: number }> = {
  id: "new-chat-figure",
  label: WORDS.label,
  parts: ["cards", "send"],
  say: WORDS.say,
  rest: { type: 0, lift: 0, press: 0 },
  pops: ["press"],
  answer: (part, reach) =>
    part === "cards"
      ? { type: mixN(1.6, 3, reach), lift: 2, press: 0 }
      : part === "send"
        ? { type: 3, lift: 0, press: 1 }
        : { type: 0, lift: 0, press: 0 },
  spread: (part, key) => (part === "send" && key === "type" ? 160 : 0),
  christmas: { accent: "gold", red: false },
  build(sc, { type, lift, press }) {
    // the stack spans x -31…14, y -21…16.5 (the top card's tail), the key x 20…34: equal margins all round
    sc.plinth(-36.5, -26, 39.5, 21.5, PLINTH);
    sc.part("cards", () => {
      STACK.forEach(([dx, dy], i) => {
        const top = i === STACK.length - 1;
        const z0 = PLINTH + i * CARD_T + (top ? lift : 0);
        const z1 = z0 + CARD_T;
        // a hair of air between cards, so each reads as its own
        sc.prism(speech(dx - 20, dy - 12, dx + 20, dy + 12, 5), z0 + (i ? 0.5 : 0), z1, "z", "body");
        if (!top) return;
        // the lines: typed text as ink, the rest still a ghost; the caret rides the end of the text
        // who is speaking: a small round mark at its top left
        sc.screw([dx - 14.5, dy - 5.5, z1 + 0.01], 2.4, "z");
        let caret: P3 = [dx - 10, dy + (LINES[0]?.[0] ?? 0), z1];
        LINES.forEach(([ly, len], k) => {
          const f = clamp(type - k);
          const x0 = dx - 10;
          const y = dy + ly;
          const xe = x0 + len * f;
          if (f > 0.02)
            sc.line(
              [
                [x0, y, z1],
                [xe, y, z1],
              ],
              "body",
              false,
              WEIGHT.line,
            );
          if (f < 0.98)
            sc.detail(
              [
                [xe + (f > 0.02 ? 1.2 : 0), y, z1],
                [x0 + len, y, z1],
              ],
              "ghost",
              undefined,
              undefined,
              true,
            );
          if (type >= k) caret = [Math.min(xe + 1.2, x0 + len + 1.2), y, z1];
        });
        // the caret lies flat in the card's plane, across the line it waits on
        sc.line(
          [
            [caret[0], caret[1] - 1.8, caret[2]],
            [caret[0], caret[1] + 1.8, caret[2]],
          ],
          "body",
          false,
          WEIGHT.line,
        );
      });
    });
    // the send key: the accent, with a ring inset and an arrow on its top
    sc.part("send", () => {
      const z1 = PLINTH + 6 - 2 * press;
      sc.box(20, -8, PLINTH, 34, 6, z1, "accent", 3.5);
      sc.detail(loop(22.5, -5.5, 31.5, 3.5, 2.2, z1), "accent");
      sc.detail(
        [
          [30, -1, z1],
          [24, -1, z1],
        ],
        "accent",
      );
      sc.detail(
        [
          [26.4, -3.4, z1],
          [24, -1, z1],
          [26.4, 1.4, z1],
        ],
        "accent",
      );
    });
  },
};

/** Its props: a div's (its root's, so a className, a style, an id or a handler lands on it) and the figure's own. */
export type NewChatFigureProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "ref"> & FigureOwnProps;

export const NewChatFigure = forwardRef<FigureHandle, NewChatFigureProps>(function NewChatFigure(
  { label, labels, ...rest },
  ref,
) {
  const { label: name, say } = useWords("new-chat-figure", WORDS, { label, say: labels });
  // the root is the core figure's: it carries data-mu-system and every prop given here
  return <Figure ref={ref} def={newChat} label={name} labels={say} data-mu-system="core" {...rest} />;
});
