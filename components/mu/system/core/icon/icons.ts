// @mu-release 1.0.0
/* Every core part and piece takes its glyphs from here: swap the icon set in this one file. The state marks (done,
   failed, asking…) are the core's own (marks), because they carry meaning; everything else is an icon. */
import { createLucideIcon } from "lucide-react";

export * from "lucide-react";

/** One line that goes two ways: where traffic is shared out. */
export const ShareOut = createLucideIcon("share-out", [
  ["path", { d: "M2.5 12h5c4 0 4-6.5 8-6.5h6M7.5 12c4 0 4 6.5 8 6.5h6", key: "ways" }],
  ["path", { d: "m18 2.5 3.5 3-3.5 3M18 15.5l3.5 3-3.5 3", key: "heads" }],
]);

/** Stop: a small filled square, half the grid (whole pixels at every size), quieter than a box glyph. An outlined one
 *  reads as an unticked box. */
export const Stop = createLucideIcon("stop", [
  ["rect", { x: 6, y: 6, width: 12, height: 12, rx: 2.5, fill: "currentColor", stroke: "none", key: "stop" }],
]);
