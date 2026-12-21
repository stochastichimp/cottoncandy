// @mu-release 1.0.0
/* ══ Figure: the export ═════════════════════════════════════
   A figure's rest pose as static code, from the same painter as the
   live figure, in a chosen accent and theme:
   - toSVG: one clean <svg>, every colour written out (no variables, no
     script), its strokes in the frame's units so it scales as a picture;
   - toReact: the same picture as a small React component file.
   A picture carries no tokens, so it is written in hex: exportColours reads
   them off a live figure (figure.css names each once), and a page with no
   figure on it can pass its own.
   What this writes is the live rest pose, colour for colour, in light
   and dark (held to that by the figures' live-against-export check). */

import type { Tone } from "../key/Key";
import { type FigureDef, type Pose, poseOf, sceneOf, viewOf } from "./def";
import { paint, svgOf } from "./paint";
import { held, type Palette, type Role, staticTones, type Theme } from "./tones";

const STATUS = ["ok", "fail", "ask", "work", "info"] as const;
const PRESETS = ["blue", "lilac", "violet", "mint", "magenta", "graphite"] as const;
const HUES = ["pine", "gold", "red"] as const;
type Light = { ink: string; card: string } & Record<Tone, string>;
/** The hex an export is written in: our ink, ground and status colours by day and by night, the presets' day colours
 *  (FIGURE_ACCENTS' `x`) and the Christmas ones. */
export type ExportColours = {
  day: Light;
  night: Light;
  presets: Record<(typeof PRESETS)[number], string>;
  christmas: Record<(typeof HUES)[number], string>;
};
/** The export's colours, read off a live figure (any element inside one's root, or the root). */
export function exportColours(figure: Element): ExportColours {
  const css = getComputedStyle(figure);
  const v = (name: string) => css.getPropertyValue(`--mu-figure-${name}`).trim();
  const light = (at: string): Light =>
    Object.fromEntries(["ink", "card", ...STATUS].map((k) => [k, v(`x-${at}${k}`)])) as Light;
  return {
    day: light(""),
    night: light("night-"),
    presets: Object.fromEntries(PRESETS.map((k) => [k, v(`x-${k}`)])) as ExportColours["presets"],
    christmas: Object.fromEntries(HUES.map((k) => [k, v(k)])) as ExportColours["christmas"],
  };
}

export type ExportOptions = {
  /** The hex it is written in (exportColours of a figure on the page). */
  colours: ExportColours;
  /** The accent as hex (#rrggbb); the blue preset when left out. A figure's status tone wins over it. */
  accent?: string;
  /** Whose light the picture is in: day (default) or night. */
  theme?: Theme;
  /** Its own ink and ground, as hex, when it sits on a surface that is not our card. */
  ink?: string;
  ground?: string;
  /** Fills the frame with the ground (an opaque picture); off by default, so it sits on any surface of its theme. */
  background?: boolean;
  /** Its width in px (the height is three quarters of it); 240 when left out. */
  width?: number;
  /** Its name, for a picture that is not beside words that say it; decorative (aria-hidden) when left out. */
  title?: string;
  /** A pose other than rest (a film's frame, a still of an answer); rest when left out. */
  pose?: Pose;
  /** The ids its gradients use, so two on one page never meet: when left out, the figure's id, theme and colours, so
   *  two different figures, or one figure in two colourings, never share a gradient. */
  id?: string;
  /** The second accent as hex, for a figure with a second part (its def's `second`); the accent when left out, so the
   *  figure is one colour. A figure's status tone wins over it too. */
  accent2?: string;
};

/** The palette an export is painted in: the theme's ink and ground, both accents held as a chart series is, or the
 *  figure's status colour for both. */
export function paletteOf(def: Pick<FigureDef, "tone">, o: ExportOptions): Palette {
  const theme = o.theme ?? "day";
  const base = o.colours[theme];
  const status = def.tone ? base[def.tone] : undefined;
  const first = o.accent ?? o.colours.presets.blue;
  return {
    ink: o.ink ?? base.ink,
    card: o.ground ?? base.card,
    accent: status ?? held(first, theme),
    accent2: status ?? held(o.accent2 ?? first, theme),
  };
}

/** The static SVG of a figure's rest pose (or `pose`). */
export function toSVG(def: FigureDef, o: ExportOptions): string {
  const pal = paletteOf(def, o);
  const tones = staticTones(o.theme ?? "day", pal);
  const c = (r: Role) => tones[r];
  const pose = o.pose ?? poseOf(def, null, 0.5, null);
  const uid = (o.id ?? [def.id, (o.theme ?? "day")[0], pal.accent, pal.accent2].join("-")).replace(
    /[^a-zA-Z0-9-]/g,
    "",
  );
  const inner = paint(sceneOf(def, pose), viewOf(def), uid, c);
  const bg = o.background ? pal.card : undefined;
  return scaled(svgOf(inner, { title: o.title, width: o.width, uid, c, bg, two: def.second !== undefined }));
}
/** In a picture the strokes scale with it (the live figure keeps them one pixel thin at any size). */
const scaled = (svg: string) => svg.replaceAll(' vector-effect="non-scaling-stroke"', "");

const camel = (a: string) => a.replace(/-([a-z])/g, (_, ch: string) => ch.toUpperCase());
const pascal = (id: string) =>
  id
    .split(/[^a-zA-Z0-9]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");

/** The same picture as a React component file (TSX), its props spread on the <svg>. */
export function toReact(def: FigureDef, o: ExportOptions): string {
  const name = `${pascal(def.id)}Figure`;
  const svg = toSVG(def, o)
    .replace(/ (?!aria-|data-)([a-z]+(?:-[a-z]+)+)=/g, (_, a: string) => ` ${camel(a)}=`)
    .replace(/ class=/g, " className=")
    .replace(/ xmlns="[^"]+"/, "")
    .replace(/<svg ([^>]*)>/, (_, attrs: string) => `<svg ${attrs} {...props}>`)
    .replace(/></g, ">\n      <");
  return `import type { SVGProps } from "react";

export function ${name}(props: SVGProps<SVGSVGElement>) {
  return (
    ${svg}
  );
}
`;
}
