// @mu-release 1.0.0
/* ══ Figure: the scene ══════════════════════════════════════
   Pure (no DOM): the one camera, the solids a figure is built from, and
   the fit. A figure's build() fills a Scene in painter's order (back to
   front, the figure decides): solids (a 2D ring extruded along an axis,
   optionally turned), lines (a cable, a seam), small rings (a screw) and
   dots (an LED). Each solid knows its faces that face the eye, the ones
   that face away, and its corners; ./paint decides how they look.

   The camera is a true isometric one (45° turn, 35.26° tilt), so every
   edge sits on the 30° grid; every figure uses it, so a shelf of them
   reads as one family. */

export type P2 = [number, number];
export type P3 = [number, number, number];
/** What a solid is made of: the neutral body, paper (a sheet, a card or a badge: a step lighter by night, so it reads on the body), the one accent object, a ghost (not here yet), light (a beam, a glow: a soft tint of the accent, flat, never outlined or dashed), or a hole; `accent2` and `ghost2` are the same on the second accent, for a figure's second part (its def's `second`). */
export type Mat = "body" | "paper" | "accent" | "ghost" | "light" | "dark" | "accent2" | "ghost2";
export type Cam = { az: number; el: number };
export const ISO: Cam = { az: 45, el: 35.264 };
/** The plinth's height: every figure stands on it, and its parts stand on its top. */
export const PLINTH = 4;

export type Face = { pts: P3[]; n: P3; cap: boolean; ri?: number; cut?: boolean };
export type Solid = { kind: "solid"; mat: Mat; faces: Face[]; back: Face[]; corners: P3[]; id?: string; part?: string };
export type Line = {
  kind: "line";
  mat: Mat;
  pts: P3[];
  dash?: boolean;
  w?: number;
  detail?: boolean;
  n?: P3;
  part?: string;
};
/** A small dot of a set size on screen (an LED, a pin): its place and radius in frame units. */
export type Dot = { kind: "dot"; mat: Mat; at: P3; r: number; part?: string };
export type Item = Solid | Line | Dot;

/* ── matrices (row-major 3×4) ─────────────────────────── */
export type M = readonly [
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
  number,
];
export const I: M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0];
export function mul(a: M, b: M): M {
  const [a0, a1, a2, a3, a4, a5, a6, a7, a8, a9, a10, a11] = a;
  const [b0, b1, b2, b3, b4, b5, b6, b7, b8, b9, b10, b11] = b;
  return [
    a0 * b0 + a1 * b4 + a2 * b8,
    a0 * b1 + a1 * b5 + a2 * b9,
    a0 * b2 + a1 * b6 + a2 * b10,
    a0 * b3 + a1 * b7 + a2 * b11 + a3,
    a4 * b0 + a5 * b4 + a6 * b8,
    a4 * b1 + a5 * b5 + a6 * b9,
    a4 * b2 + a5 * b6 + a6 * b10,
    a4 * b3 + a5 * b7 + a6 * b11 + a7,
    a8 * b0 + a9 * b4 + a10 * b8,
    a8 * b1 + a9 * b5 + a10 * b9,
    a8 * b2 + a9 * b6 + a10 * b10,
    a8 * b3 + a9 * b7 + a10 * b11 + a11,
  ];
}
/** The determinant of a matrix's turn: negative when it mirrors. */
const det = ([a, b, c, , e, f, g, , i, j, k]: M) => a * (f * k - g * j) - b * (e * k - g * i) + c * (e * j - f * i);
export const move = (x: number, y: number, z: number): M => [1, 0, 0, x, 0, 1, 0, y, 0, 0, 1, z];
/** Scale by `k` about `at`. */
export const scale = (k: number, [x, y, z]: P3 = [0, 0, 0]): M => [
  k,
  0,
  0,
  x - k * x,
  0,
  k,
  0,
  y - k * y,
  0,
  0,
  k,
  z - k * z,
];
export function turn(axis: "x" | "y" | "z", deg: number, at: P3 = [0, 0, 0]): M {
  const c = Math.cos((deg * Math.PI) / 180);
  const s = Math.sin((deg * Math.PI) / 180);
  const r: M =
    axis === "x"
      ? [1, 0, 0, 0, 0, c, -s, 0, 0, s, c, 0]
      : axis === "y"
        ? [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0]
        : [c, -s, 0, 0, s, c, 0, 0, 0, 0, 1, 0];
  return mul(move(at[0], at[1], at[2]), mul(r, move(-at[0], -at[1], -at[2])));
}
export const ap = ([a, b, c, d, e, f, g, h, i, j, k, l]: M, [x, y, z]: P3): P3 => [
  a * x + b * y + c * z + d,
  e * x + f * y + g * z + h,
  i * x + j * y + k * z + l,
];
/** A ring as a closed path: its first point again at its end. */
export const closed: <T>(ring: readonly T[]) => T[] = (ring) => ring.concat(ring.slice(0, 1));
/** A rounded rectangle drawn as a closed line on a level z (a lip, an inset, a slot). */
export const loop = (x0: number, y0: number, x1: number, y1: number, r: number, z: number): P3[] =>
  closed(rrect(x0, y0, x1, y1, r, 4)).map(([x, y]) => [x, y, z] as P3);

/* ── camera ───────────────────────────────────────────── */
export function viewVec(c: Cam): P3 {
  const a = (c.az * Math.PI) / 180;
  const e = (c.el * Math.PI) / 180;
  return [Math.sin(a) * Math.cos(e), Math.cos(a) * Math.cos(e), Math.sin(e)];
}
export function proj(c: Cam, p: P3): P2 {
  const a = (c.az * Math.PI) / 180;
  const e = (c.el * Math.PI) / 180;
  const x1 = p[0] * Math.cos(a) - p[1] * Math.sin(a);
  const y1 = p[0] * Math.sin(a) + p[1] * Math.cos(a);
  return [x1, -p[2] * Math.cos(e) + y1 * Math.sin(e)];
}
export const dot = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const sub = (a: P3, b: P3): P3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a: P3): P3 => {
  const l = Math.hypot(a[0], a[1], a[2]) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};

/* ── rings ────────────────────────────────────────────── */
export function rrect(u0: number, v0: number, u1: number, v1: number, r = 0, seg = 4): P2[] {
  const rr = Math.max(0, Math.min(r, (u1 - u0) / 2, (v1 - v0) / 2));
  if (rr <= 0)
    return [
      [u0, v0],
      [u1, v0],
      [u1, v1],
      [u0, v1],
    ];
  const out: P2[] = [];
  const cs: [number, number, number][] = [
    [u1 - rr, v0 + rr, -90],
    [u1 - rr, v1 - rr, 0],
    [u0 + rr, v1 - rr, 90],
    [u0 + rr, v0 + rr, 180],
  ];
  for (const [cx, cy, a0] of cs)
    for (let i = 0; i <= seg; i++) {
      const a = ((a0 + (90 * i) / seg) * Math.PI) / 180;
      out.push([cx + rr * Math.cos(a), cy + rr * Math.sin(a)]);
    }
  return out;
}
export function circle(cu: number, cv: number, r: number, n = 28): P2[] {
  return Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2;
    return [cu + r * Math.cos(a), cv + r * Math.sin(a)] as P2;
  });
}
/** A band along an arc as one closed outline (u, v): out along radius `r1` from `a0` to `a1` (degrees), back along
 *  `r0`. A hood, a handle, a progress band, or a ring cut once (0 to 360). */
export function arcBand(cu: number, cv: number, r0: number, r1: number, a0: number, a1: number, n = 24): P2[] {
  const at = (r: number, k: number): P2 => {
    const a = ((a0 + ((a1 - a0) * k) / n) * Math.PI) / 180;
    return [cu + r * Math.cos(a), cv + r * Math.sin(a)];
  };
  return Array.from({ length: 2 * n + 2 }, (_, k) => (k > n ? at(r0, 2 * n + 1 - k) : at(r1, k)));
}
/** The one tick (u, v, a unit high), down to its corner and up: scale it and lay it in its face's plane. */
export const TICK: readonly P2[] = [
  [-1.3, 0.1],
  [-0.3, -1],
  [1.5, 1.2],
];

/* ── the builder ──────────────────────────────────────── */
export class Scene {
  items: Item[] = [];
  /** The part being built (a hand or a key can pick it); its items carry its name. */
  private cur: string | undefined;
  declare readonly cam: Cam;
  constructor(cam: Cam = ISO) {
    this.cam = cam;
  }
  /** Builds a part: everything fn adds belongs to it (its hit area is their outline at rest). */
  part(name: string, fn: () => void) {
    const was = this.cur;
    this.cur = name;
    const from = this.items.length;
    fn();
    for (const it of this.items.slice(from)) it.part ??= name;
    this.cur = was;
  }
  /** A ring (u, v) extruded from a0 to a1 along an axis: z (u=x, v=y), x (u=y, v=z), y (u=x, v=z). The ring at a1 is
   *  `k` times the one at a0, about the axis (u = v = 0), so a k under 1 tapers it. */
  prism(ring: P2[], a0: number, a1: number, axis: "x" | "y" | "z", mat: Mat, m: M = I, id?: string, k = 1): Solid {
    const to = (u: number, v: number, a: number): P3 =>
      axis === "z" ? [u, v, a] : axis === "x" ? [a, u, v] : [u, a, v];
    const lo = ring.map(([u, v]) => ap(m, to(u, v, a0)));
    const hi = ring.map(([u, v]) => ap(m, to(u * k, v * k, a1)));
    const all = [...lo, ...hi];
    const V = viewVec(this.cam);
    const faces: Face[] = [];
    const back: Face[] = [];
    // which way is out, from the ring's winding (not its middle), so a notch or a tail in a ring faces the right way:
    // the ring's turn, the extrusion's direction, and the handedness of the axis and of the matrix
    let area = 0;
    ring.forEach(([u0, v0], i) => {
      const [u1, v1] = ring[(i + 1) % ring.length] ?? [u0, v0];
      area += u0 * v1 - u1 * v0;
    });
    const sign = Math.sign(area) * Math.sign(a1 - a0) * (axis === "y" ? -1 : 1) * Math.sign(det(m));
    const put = (pts: P3[], n: P3, cap: boolean, ri?: number, cut?: boolean) =>
      (dot(n, V) > 1e-6 ? faces : back).push({ pts, n, cap, ri, cut });
    // a ring with a hole is one outline, cut once to go in and out: the two walls of that cut are inside the solid
    const near = (a?: P2, b?: P2) => !!a && !!b && Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 1e-9;
    const next = (i: number) => ring[(i + 1) % ring.length];
    const cut = (i: number) =>
      !near(ring[i], next(i)) && ring.some((p, k) => near(p, next(i)) && near(next(k), ring[i]));
    lo.forEach((a, i) => {
      const j = (i + 1) % lo.length;
      const b = lo[j] ?? a;
      const a1 = hi[i] ?? a;
      const b1 = hi[j] ?? b;
      const c = norm(cross(sub(b, a), sub(a1, a)));
      put([a, b, b1, a1], [c[0] * sign, c[1] * sign, c[2] * sign], false, i, cut(i));
    });
    const up = norm(sub(ap(m, to(0, 0, a1)), ap(m, to(0, 0, a0))));
    put([...lo].reverse(), [-up[0], -up[1], -up[2]], true);
    // a far end narrowed to a point has no rim to draw
    if (k !== 0) put(hi, up, true);
    // far faces first, so a style that paints each face sees them in order
    const depth = (f: Face) =>
      dot(
        f.pts.reduce<P3>((s, p) => [s[0] + p[0], s[1] + p[1], s[2] + p[2]], [0, 0, 0]),
        V,
      );
    faces.sort((a, b) => Number(a.cap) - Number(b.cap) || depth(a) - depth(b));
    back.sort((a, b) => depth(a) - depth(b));
    const s: Solid = { kind: "solid", mat, faces, back, corners: all, id };
    this.items.push(s);
    return s;
  }
  box(
    x0: number,
    y0: number,
    z0: number,
    x1: number,
    y1: number,
    z1: number,
    mat: Mat = "body",
    r = 0,
    m: M = I,
    id?: string,
  ) {
    return this.prism(rrect(x0, y0, x1, y1, r), z0, z1, "z", mat, m, id);
  }
  cyl(cx: number, cy: number, z0: number, z1: number, r: number, mat: Mat = "body", m: M = I, n = 28) {
    return this.prism(circle(cx, cy, r, n), z0, z1, "z", mat, m);
  }
  /** A round solid narrowing (or widening) from radius r0 at z0 to r1 at z1: a pot, a funnel, a pencil's point.
   *  Radii are 0 or more; 0 at either end is a point. */
  cone(cx: number, cy: number, z0: number, z1: number, r0: number, r1: number, mat: Mat = "body", m: M = I, n = 28) {
    const at = mul(m, move(cx, cy, 0));
    const k = r1 / r0;
    // a point at the near end has no ring to scale: build it from the far end instead
    return Number.isFinite(k)
      ? this.prism(circle(0, 0, r0, n), z0, z1, "z", mat, at, undefined, k)
      : this.prism(circle(0, 0, r1, n), z1, z0, "z", mat, at, undefined, r0 / r1 || 0);
  }
  line(pts: P3[], mat: Mat = "body", dash = false, w?: number) {
    this.items.push({ kind: "line", mat, pts, dash, w });
  }
  /** A small made part drawn as a thin line on a face (a seam, a vent, a label line), through an optional matrix. */
  detail(pts: P3[], mat: Mat = "body", m: M = I, n?: P3, dash = false) {
    // a part on a face that turns away from the eye is not drawn
    if (n) {
      const o = ap(m, [0, 0, 0]);
      const w = ap(m, n);
      if (dot([w[0] - o[0], w[1] - o[1], w[2] - o[2]], viewVec(this.cam)) <= 0.05) return;
    }
    this.items.push({ kind: "line", mat, pts: pts.map((p) => ap(m, p)), detail: true, dash });
  }
  /** A small ring on a face (a screw head): centre, radius, the face's normal axis. */
  screw(c: P3, r: number, axis: "x" | "y" | "z", m: M = I) {
    const pts: P3[] = [];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const u = r * Math.cos(a);
      const v = r * Math.sin(a);
      pts.push(
        axis === "z"
          ? [c[0] + u, c[1] + v, c[2]]
          : axis === "x"
            ? [c[0], c[1] + u, c[2] + v]
            : [c[0] + u, c[1], c[2] + v],
      );
    }
    this.detail(pts, "body", m);
  }
  dot(at: P3, r: number, mat: Mat = "body", m: M = I) {
    this.items.push({ kind: "dot", mat, at: ap(m, at), r });
  }
  /** The ground every figure stands on: a low rounded slab (h tall) with a lip drawn once just inside its top edge. */
  plinth(x0: number, y0: number, x1: number, y1: number, h = PLINTH, r = 5) {
    this.box(x0, y0, 0, x1, y1, h, "body", r);
    this.detail(
      closed(rrect(x0 + 2.5, y0 + 2.5, x1 - 2.5, y1 - 2.5, Math.max(0, r - 1.5), 5)).map(([x, y]) => [x, y, h] as P3),
    );
  }
}

/** A sagging cable from a to b, dropping `sag` at its middle, as points. */
export function cable(a: P3, b: P3, sag: number, n = 14): P3[] {
  return Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n;
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t - sag * 4 * t * (1 - t)] as P3;
  });
}

/* ── hull and fit ─────────────────────────────────────── */
export function hull(input: P2[]): P2[] {
  const ps = [...input].sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  if (ps.length < 3) return ps;
  const t = (o: P2, p: P2, q: P2) => (p[0] - o[0]) * (q[1] - o[1]) - (p[1] - o[1]) * (q[0] - o[0]);
  const lo: P2[] = [];
  const up: P2[] = [];
  // pops the chain's last point while it turns the wrong way to p
  const add = (chain: P2[], p: P2) => {
    for (;;) {
      const a = chain[chain.length - 2];
      const b = chain[chain.length - 1];
      if (!a || !b || t(a, b, p) > 0) break;
      chain.pop();
    }
    chain.push(p);
  };
  for (const p of ps) add(lo, p);
  for (const p of [...ps].reverse()) add(up, p);
  return lo.slice(0, -1).concat(up.slice(0, -1));
}

export const W = 240;
export const H = 180;
/** The figures' line weights, px on the 240 frame: every stroke a figure draws is one of these, so a set reads as one
 *  hand. seam: where two faces of one solid meet; hair: an inner edge and a small made part; fine: a dashed ghost and a
 *  state that is off; line: a drawn line (a cable, a typed line, a glyph); mark: a sign that must read at card size (a
 *  tick, a slash, a lit signal); wire: a made wire (a shackle, a handle); track: a progress track; band: a zone on a
 *  dial; edge: a solid's silhouette (drawn under its faces, so half of it shows). */
export const WEIGHT = {
  seam: 0.5,
  hair: 0.75,
  fine: 1,
  line: 1.5,
  mark: 2,
  wire: 2.6,
  track: 3.4,
  band: 5.2,
  edge: 2.4,
} as const;
export type View = { s: number; ox: number; oy: number };
const pointsOf = (sc: Scene): P2[] => {
  const pts: P2[] = [];
  for (const it of sc.items)
    for (const p of it.kind === "solid" ? it.corners : it.kind === "line" ? it.pts : [it.at]) pts.push(proj(sc.cam, p));
  return pts;
};
const boxOf = (pts: P2[]) => {
  let x0 = Infinity;
  let x1 = -Infinity;
  let y0 = Infinity;
  let y1 = -Infinity;
  for (const [x, y] of pts) {
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
  }
  return { x0, x1, y0, y1 };
};
/** The shelf every figure stands on: its rest is sized to one optical box (80% of the frame across, 74% up) and
 *  centred across, its lowest point on one ground line (88% down); an answer that would leave the frame (6% margin)
 *  shrinks the figure until it fits. `rest` first, then the poses to keep inside. */
/** Where the one soft shadow falls: the first solid's foot, moved this far over the ground (world units). Mostly down
 *  the frame and a little to the right, so it reads as cast and stays inside the frame's margin. */
export const SHADOW: P3 = [7, 1, 0];
/** The shadow's outline points: the first solid's foot, cast. Empty when the scene does not stand on a solid. */
export function shadowOf(sc: Scene): P3[] {
  const first = sc.items[0];
  if (first?.kind !== "solid") return [];
  return first.corners.filter((p) => p[2] < 0.01).map((p) => [p[0] + SHADOW[0], p[1] + SHADOW[1], 0] as P3);
}
export function fit(rest: Scene, more: Scene[] = []): View {
  const r = boxOf(pointsOf(rest));
  // every pose, and the rest pose's shadow: nothing drawn may reach the frame's margin
  const all = boxOf([...[rest, ...more].flatMap(pointsOf), ...shadowOf(rest).map((p) => proj(rest.cam, p))]);
  const mid = (r.x0 + r.x1) / 2;
  const ground = H * 0.88;
  const s = Math.min(
    (W * 0.8) / Math.max(1, r.x1 - r.x0),
    (H * 0.74) / Math.max(1, r.y1 - r.y0),
    (ground - H * 0.06) / Math.max(1, r.y1 - all.y0),
    (W / 2 - W * 0.06) / Math.max(1, mid - all.x0, all.x1 - mid),
    all.y1 > r.y1 ? (H * 0.97 - ground) / (all.y1 - r.y1) : Infinity,
  );
  return { s, ox: W / 2 - s * mid, oy: ground - s * r.y1 };
}
/** A point of the scene on the frame. */
export const onFrame = (v: View, cam: Cam, p: P3): P2 => {
  const [x, y] = proj(cam, p);
  return [v.ox + v.s * x, v.oy + v.s * y];
};
/** Is p inside the convex polygon? */
export function inside(poly: readonly P2[], p: P2) {
  if (poly.length < 3) return false;
  let sign = 0;
  for (const [i, a] of poly.entries()) {
    const b = poly[(i + 1) % poly.length] ?? a;
    const c = (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
    if (c !== 0) {
      if (sign === 0) sign = Math.sign(c);
      else if (Math.sign(c) !== sign) return false;
    }
  }
  return true;
}
/** Each part's hit area: the outline of its items on the frame. */
export function partsOf(sc: Scene, v: View): Map<string, P2[]> {
  const by = new Map<string, P2[]>();
  for (const it of sc.items) {
    if (!it.part) continue;
    const pts = (it.kind === "solid" ? it.corners : it.kind === "line" ? it.pts : [it.at]).map((p) =>
      onFrame(v, sc.cam, p),
    );
    by.set(it.part, [...(by.get(it.part) ?? []), ...pts]);
  }
  for (const [k, ps] of by) by.set(k, hull(ps));
  return by;
}
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const mixN = (a: number, b: number, t: number) => a + (b - a) * t;
/** Smoothstep 0..1 over [a, b] of t: one leg of a pose that runs in stages. */
export const leg = (t: number, a: number, b: number) => {
  const u = clamp((t - a) / (b - a));
  return u * u * (3 - 2 * u);
};
