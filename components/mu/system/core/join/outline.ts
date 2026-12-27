// @mu-release 1.0.0
/* ══ Join: the outline ═══════════════════════════════════════
   A strip and the box it opens into, as one closed path. In px of the
   shape's own ground, no markup, so it can be checked alone.

   `out` is the strip's far end, `near` the box's side by the strip, `far`
   its other one. The other way round the three only change order, and each
   corner still turns the right way, for the way round is read from the
   corner itself. */

export type Span = { top: number; bottom: number };
/** The strip across its length, and the box beside it. */
export type Shape = { row: Span; box: Span };
export type Ends = readonly [out: number, near: number, far: number];

type Point = [x: number, y: number, r: number];

/* a closed outline with a round corner at each point; one that bends the other way comes out hollow by itself */
const round = (points: Point[]) =>
  `${points
    .map(([x, y, r], i) => {
      const [ax, ay] = points.at(i - 1) as Point;
      const [bx, by] = points[(i + 1) % points.length] as Point;
      const [ux, uy, vx, vy] = [x - ax, y - ay, bx - x, by - y].map(Math.sign) as [number, number, number, number];
      return `${i ? "L" : "M"}${x - ux * r} ${y - uy * r}A${r} ${r} 0 0 ${ux * vy > uy * vx ? 1 : 0} ${x + vx * r} ${y + vy * r}`;
    })
    .join("")}Z`;

/** A shape with four corners alike. */
export const slab = (a: number, b: number, { top, bottom }: Span, r: number) =>
  round([
    [a, top, r],
    [b, top, r],
    [b, bottom, r],
    [a, bottom, r],
  ]);

/** The row, the bridge and the box as one outline: `end` the row's corner, `turn` the box's, which its hollow turns
 *  share. While it travels a turn shrinks as the two edges near each other. `down` stands it upright: a column over its
 *  box, every top and bottom above then a left and a right. */
export function outline({ row, box }: Shape, [out, near, far]: Ends, end: number, turn: number, down = false) {
  // one side's two edges, from the row to the box's far corner
  const half = (r: number, b: number): Point[] => {
    const hollow = Math.min(turn, Math.abs(r - b) / 2);
    const tail: Point = [out, r, Math.min(end, (row.bottom - row.top) / 2)];
    return hollow < 0.5 ? [tail, [far, r, turn]] : [tail, [near, r, hollow], [near, b, hollow], [far, b, turn]];
  };
  const all = [...half(row.top, box.top), ...half(row.bottom, box.bottom).reverse()];
  return round(down ? all.map(([x, y, r]) => [y, x, r]) : all);
}
