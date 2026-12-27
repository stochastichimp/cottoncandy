// @mu-release 1.0.0
/* ══ cottoncandy core: a calendar's shades ══════════════════
   Installed once, at components/mu/system/core/shade.ts. What a day's
   parts share to draw a thing in its calendar's own colour, with no look
   of its own: a colour is one of the set's eight by its number, or any
   colour of yours, and either comes out in the same six shades
   (core/tokens.css: paper, name, detail, mark, past, past-name), day and
   night. A number reads the made shade; a colour of your own goes through
   the same recipe where it is used. */

/** A calendar's colour: 1 to 8 of the set (`--mu-calendar-1..8`), or any CSS colour of yours. */
export type ShadeColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | (string & {});

/** `paper` the block, `name` the words on it, `detail` its time and its sign, `mark` a dot or a sign on the page,
 *  `past` and `past-name` the same block once it is over. */
export type Shade = "paper" | "name" | "detail" | "mark" | "past" | "past-name";

/** One shade of a colour, as a CSS value: `shadeOf(3, "paper")`, `shadeOf("#0f766e", "name")`. */
export const shadeOf = (color: ShadeColor, shade: Shade) =>
  typeof color === "number" ? `var(--mu-calendar-${color}-${shade})` : `oklch(from ${color} var(--mu-shade-${shade}))`;
