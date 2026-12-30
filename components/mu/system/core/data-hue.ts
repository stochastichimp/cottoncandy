// @mu-release 1.0.0

/* ══ cottoncandy core: the hue of a series ═════════════════
   Installed once, at components/mu/system/core/data-hue.ts. A thing with
   a colour of its own (a model, a shop, a team) keeps it wherever it is
   drawn: its line in a picture, its bar, its dot, the tile its mark
   sits on. Eight hues, each with a value by day and one by
   night (amber for a thin line, gold where a disk or a bar is filled);
   and grey, red and pale for what has none.

   Put the class `DATA` on your root. In CSS, `dataHue(hue)` is the colour where it stands, day or night;
   `dataTile(hue)` dresses the core Plate in it. In a canvas, give the
   engine `DATA_INKS` among its colours and read one with `dataInk`. */

import "./data-hue.css";
import type { CSSProperties, ReactNode } from "react";
import type { RGB, Scene } from "./light";

export const DATA_HUES = [
  "mint",
  "coral",
  "blue",
  "violet",
  "pink",
  "sky",
  "amber",
  "gold",
  "grey",
  "red",
  "pale",
] as const;
/** The class that brings them in: on the root of whatever draws them, and everything inside reads them. */
export const DATA = "mu-data";
export type DataHue = (typeof DATA_HUES)[number];
/** Such a thing where a list names it: what a log, a sheet or a comparison is handed for each. `mark` is its logo or
 *  sign. */
export type Hued = { id: string; name: string; hue: DataHue; mark?: ReactNode };

type DataInk = `data-${DataHue}-${"day" | "night"}`;
/** Every hue's two names, for a canvas's `colors`. */
export const DATA_INKS = DATA_HUES.flatMap((h) => [`data-${h}-day`, `data-${h}-night`] as const) as DataInk[];
/** A hue as a canvas has read it, in the light it stands in. */
export const dataInk = (s: Pick<Scene<DataInk>, "ink" | "night">, hue: DataHue): RGB =>
  s.ink[`data-${hue}-${s.night ? "night" : "day"}`];

/** The colour where it stands, as a CSS value. */
export const dataHue = (hue: DataHue): string =>
  `color-mix(in srgb, var(--mu-data-${hue}-night) calc(100% * var(--mu-night)), var(--mu-data-${hue}-day))`;

/** The style that dresses a core Plate or a CardHeader (with `hue="blue"`) in a hue: its tile soft on the card, its
 *  mark a shade deeper by day. */
export const dataTile = (hue: DataHue) =>
  ({
    "--mu-plate-own": `color-mix(in srgb, ${dataHue(hue)} calc(13% + 5% * var(--mu-night)), transparent)`,
    "--mu-plate-own-sign": `color-mix(in srgb, black calc(22% - 22% * var(--mu-night)), ${dataHue(hue)})`,
  }) as CSSProperties;
