"use client";
// @mu-release 1.0.0

/* ══ Thinking figure ═══════════════════════════════════════
   Thinking it through: a light bulb standing in its socket on a small
   round stand, lit. The screw cap is threaded and sits down in the
   socket's opening, the glass is a pear, the filament hangs between its
   two wires inside, and a glow fills the glass round it, a highlight on
   its lit shoulder. The cap and the glow are the accent. The glass has
   no axis of its own, so it is drawn facing the eye.

   The hand over the bulb brightens it: the glow swells to fill more of
   the glass, and eases back when the hand leaves.

   Pose: `glow`, how bright (0…1). Reach sets how bright (0.7 to 1). */

import "../core/tokens.css";
import { type ComponentProps, forwardRef } from "react";
import {
  circle,
  Figure,
  type FigureDef,
  type FigureHandle,
  type FigureOwnProps,
  type M,
  mixN,
  type P2,
  type P3,
  PLINTH,
  viewVec,
} from "../core/figure/Figure";
import { useWords } from "../core/language";

/** Its name and each part's words, for a language pack ("thinking-figure"). */
const WORDS = {
  label: "A light bulb standing in its socket on a small round stand",
  say: { bulb: "the bulb, glowing brighter" },
};

/** The stand's top, the socket's top, and the cap's top (where the glass begins). */
const STAND = PLINTH + 2.4;
const SOCKET = STAND + 5;
const CAP = SOCKET + 5;
/** The glass: the cap's radius, the globe's centre above the cap and its radius. */
const NECK = 3.6;
const GZ = 13;
const GR = 9.5;

/** The glass, outlined in the plane that faces the viewer: a short neck flaring into the globe. */
const glass = (): P2[] => {
  const pts: P2[] = [
    [NECK, 0],
    [NECK, 1.6],
  ];
  for (let k = 0; k <= 40; k++) {
    const t = ((-58 + (296 * k) / 40) * Math.PI) / 180;
    pts.push([GR * Math.cos(t), GZ + GR * Math.sin(t)]);
  }
  pts.push([-NECK, 1.6], [-NECK, 0]);
  return pts;
};

export const thinking: FigureDef<{ glow: number }> = {
  id: "thinking-figure",
  label: WORDS.label,
  parts: ["bulb"],
  say: WORDS.say,
  rest: { glow: 0 },
  answer: (part, reach) => (part === "bulb" ? { glow: mixN(0.7, 1, reach) } : { glow: 0 }),
  christmas: { accent: "pine" },
  build(sc, { glow }) {
    sc.plinth(-14, -14, 14, 14, PLINTH);
    // the stand, its rim bevelled, and the socket's collar
    sc.cyl(0, 0, PLINTH, STAND, 9, "body");
    sc.cyl(0, 0, STAND, STAND + 0.6, 7.6, "body");
    sc.cyl(0, 0, STAND + 0.6, SOCKET, 5, "body");
    sc.detail(
      Array.from({ length: 17 }, (_, k) => {
        const a = ((-45 + (180 * k) / 16) * Math.PI) / 180;
        return [5.01 * Math.cos(a), 5.01 * Math.sin(a), SOCKET - 1.4] as P3;
      }),
    );
    // the socket's opening the cap stands down in
    sc.cyl(0, 0, SOCKET, SOCKET + 0.05, NECK + 0.6, "dark");
    sc.part("bulb", () => {
      // the screw cap, its threads round the side facing us, and a contact ring at its foot
      sc.cyl(0, 0, SOCKET, CAP, NECK, "accent");
      for (const z of [SOCKET + 1.2, SOCKET + 2.4, SOCKET + 3.6])
        sc.detail(
          Array.from({ length: 17 }, (_, k) => {
            const a = ((-45 + (180 * k) / 16) * Math.PI) / 180;
            return [(NECK + 0.01) * Math.cos(a), (NECK + 0.01) * Math.sin(a), z + 0.5 * Math.sin(a)] as P3;
          }),
          "accent",
        );
      // the glass, drawn on purpose from the camera (viewVec), in the plane facing the viewer, standing on the cap:
      // glass has no axis of its own, so a pear outline square to the grid would read as a flat plate
      const V = viewVec(sc.cam);
      const up: P3 = [-V[0] * V[2], -V[1] * V[2], 1 - V[2] * V[2]];
      const ul = Math.hypot(...up);
      const w: P3 = [up[0] / ul, up[1] / ul, up[2] / ul];
      const u: P3 = [w[1] * V[2] - w[2] * V[1], w[2] * V[0] - w[0] * V[2], w[0] * V[1] - w[1] * V[0]];
      const face: M = [u[0], w[0], V[0], 0, u[1], w[1], V[1], 0, u[2], w[2], V[2], CAP];
      sc.prism(glass(), -0.2, 0, "z", "paper", face);
      // the glow filling the glass round the filament, swelling as it brightens
      sc.prism(circle(0, GZ, GR - 3.2 + 1.6 * glow), 0.01, 0.05, "z", "accent", face);
      // the stem, the two wires and the coiled filament between them
      sc.detail(
        [
          [-1.2, 0.4, 0.1],
          [-1.2, 5, 0.1],
          [1.2, 5, 0.1],
          [1.2, 0.4, 0.1],
        ],
        "body",
        face,
      );
      sc.detail(
        [
          [-1.2, 5, 0.1],
          [-3.2, GZ, 0.1],
        ],
        "accent",
        face,
      );
      sc.detail(
        [
          [1.2, 5, 0.1],
          [3.2, GZ, 0.1],
        ],
        "accent",
        face,
      );
      sc.detail(
        Array.from({ length: 33 }, (_, k) => {
          const t = k / 32;
          const a = t * Math.PI * 2 * 5;
          return [-3.2 + 6.4 * t + 0.5 * Math.cos(a), GZ + 0.9 * Math.sin(a), 0.12] as P3;
        }),
        "body",
        face,
      );
      // a highlight on the glass, up on its lit shoulder
      sc.detail(
        Array.from({ length: 9 }, (_, k) => {
          const a = ((22 + k * 6) * Math.PI) / 180;
          return [(GR - 2) * Math.cos(a), GZ + (GR - 2) * Math.sin(a), 0.1] as P3;
        }),
        "body",
        face,
      );
    });
  },
};

/** Its props: a div's (its root's, so a className, a style, an id or a handler lands on it) and the figure's own. */
export type ThinkingFigureProps = Omit<ComponentProps<"div">, "children" | "defaultValue" | "ref"> & FigureOwnProps;

export const ThinkingFigure = forwardRef<FigureHandle, ThinkingFigureProps>(function ThinkingFigure(
  { label, labels, ...rest },
  ref,
) {
  const { label: name, say } = useWords("thinking-figure", WORDS, { label, say: labels });
  // the root is the core figure's: it carries data-mu-system and every prop given here
  return <Figure ref={ref} def={thinking} label={name} labels={say} data-mu-system="core" {...rest} />;
});
