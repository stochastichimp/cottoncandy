// @mu-release 1.0.0
/* The topics' hues, and the one a name takes: a tile's (Plate) and a face's (Avatar). */

/** The topics' hues, none pink and none a failure's red (`--mu-tile-*` and `--mu-sign-*`, core/tokens.css). */
export const PLATE_HUES = ["blue", "green", "violet", "amber", "cyan", "lime", "orange"] as const;
export type PlateHue = (typeof PLATE_HUES)[number];
/** The hue a name takes, the same every time and whatever its case: for a bar or a dot beside its tile. */
export const hueOf = (name: string): PlateHue => {
  let n = 0;
  for (const c of name.trim().toLowerCase()) n = (Math.imul(n, 29) + (c.codePointAt(0) ?? 0)) >>> 0;
  return PLATE_HUES[n % PLATE_HUES.length] as PlateHue;
};
