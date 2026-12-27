// @mu-release 1.0.0
/* ══ Figure: the painter ════════════════════════════════════
   Pure: a scene and its view become the inside of one <svg>, as a
   string, in the soft matter look:
   - each face filled with a soft gradient by how it faces the light
     (tops lightest, the left side lighter than the right);
   - a crisp silhouette, darker than the inner edges: drawn as a wide
     stroke under the faces, which then cover its inner half, so the
     outline follows the true shape (a notch, a tab) and corners meet
     clean;
   - lighter inner edges where faces meet: each cap's rim, and each
     corner a side turns at;
   - small made parts (seams, vents, screws, LEDs) as thin lines and dots;
   - one dash for every ghost ("not here yet");
   - light (a beam, a glow) as a soft flat tint of the accent, with no outline;
   - one soft shadow, cast down and a little to the right, under the first solid (scene SHADOW).
   `colour(role)` says how a role is written: a CSS variable for the live
   figure, a hex for an export. */

import {
  dot as dot3,
  type Face,
  H,
  hull,
  type Mat,
  onFrame,
  type P2,
  type P3,
  type Scene,
  shadowOf,
  type View,
  W,
  WEIGHT,
} from "./scene";
import type { Role } from "./tones";

export type Colour = (role: Role) => string;
const f2 = (n: number) => (Math.round(n * 100) / 100).toString();
const path = (pts: P2[], close = true) => `M${pts.map((p) => `${f2(p[0])} ${f2(p[1])}`).join("L")}${close ? "Z" : ""}`;
const side = (n: P3) => {
  const l = Math.max(0, n[1]);
  const r = Math.max(0, n[0]);
  return r / (l + r || 1);
};
const NS = 'vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"';
/** Under this, both ways, on the 240 frame, a face is a speck and is not drawn. */
const SPECK = 0.5;
/** A line's colours by what it is made of: its stroke, then its colour as a small made part. */
const LINE: Partial<Record<Mat, readonly [Role, Role]>> = {
  accent: ["asil", "ainner"],
  accent2: ["xsil", "xinner"],
  ghost: ["ghost", "ghost"],
  ghost2: ["xghost", "xghost"],
};
/** A line drawn on its own in an accent: the colour of its own lit side, so a thin mark still reads as the colour. */
const STROKE: Partial<Record<Mat, Role>> = { accent: "al1", accent2: "xl1" };
/** The one dash for every ghost outline. */
export const DASH = "2.5 2";

/** The defs a painted figure uses (its gradients and its shadow's blur), ids prefixed by `uid`; `two` adds the second
 *  accent's, for a figure with a second part. */
export function defs(uid: string, c: Colour, two = false): string {
  // every id is the figure's uid (React's useId live, the figure's id and colours in an export) and a fixed suffix
  const id = (suffix: string) => `id="${uid}-${suffix}"`;
  const g = (name: string, a: Role, b: Role) =>
    `<linearGradient ${id(name)} x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="${c(a)}"/><stop offset="1" stop-color="${c(b)}"/></linearGradient>`;
  return (
    `<defs><filter ${id("blur")} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>` +
    g("b-top", "top0", "top1") +
    g("b-l", "l0", "l1") +
    g("b-r", "r0", "r1") +
    g("a-top", "atop0", "atop1") +
    g("a-l", "al0", "al1") +
    g("a-r", "ar0", "ar1") +
    g("p-top", "ptop0", "ptop1") +
    g("p-l", "pl0", "pl1") +
    g("p-r", "pr0", "pr1") +
    (two ? g("x-top", "xtop0", "xtop1") + g("x-l", "xl0", "xl1") + g("x-r", "xr0", "xr1") : "") +
    "</defs>"
  );
}

/** The figure, painted: everything inside the <svg> after its defs. */
export function paint(sc: Scene, v: View, uid: string, c: Colour): string {
  // o: a point of the scene, onto the frame
  const o = (p: P3) => onFrame(v, sc.cam, p);
  const out: string[] = [];
  const stroke = (d: string, col: string, w: number, dash = false, cls = "") =>
    out.push(
      `<path${cls ? ` class="${cls}"` : ""} d="${d}" fill="none" stroke="${col}" stroke-width="${w}"${dash ? ` stroke-dasharray="${DASH}"` : ""} ${NS}/>`,
    );
  const facePath = (f: Face) => path(f.pts.map(o));
  // a cap's rim: a ring is one outline, in to its hole and out again, so an edge it has there and back is no edge
  const rim = (f: Face) => {
    const q = f.pts.map((p) => path([o(p)], false).slice(1));
    const to = (i: number) => q[(i + 1) % q.length];
    const has = new Set(q.map((p, i) => `${p}L${to(i)}`));
    const twice = q.map((p, i) => p !== to(i) && has.has(`${to(i)}L${p}`));
    const from = twice.indexOf(true);
    if (from < 0) return facePath(f);
    let d = "";
    for (let k = 1; k < q.length; k++) {
      const i = (from + k) % q.length;
      if (!twice[i]) d += `${twice[(i + q.length - 1) % q.length] ? `M${q[i]}` : ""}L${to(i)}`;
    }
    return d;
  };
  // a face seen edge-on or too small to see (under SPECK of the frame both ways) is left out: a speck, never a part;
  // so is a cut's wall, inside the solid
  const seen = (f: Face) => {
    if (f.cut) return false;
    const q = f.pts.map(o);
    const xs = q.map((p) => p[0]);
    const ys = q.map((p) => p[1]);
    return Math.max(...xs) - Math.min(...xs) >= SPECK || Math.max(...ys) - Math.min(...ys) >= SPECK;
  };

  // the one shadow: the first solid's foot, cast down and to the right, softened
  const foot = shadowOf(sc);
  if (foot.length) out.push(`<path d="${path(hull(foot.map(o)))}" fill="${c("shadow")}" filter="url(#${uid}-blur)"/>`);

  for (const it of sc.items) {
    if (it.kind === "dot") {
      const [x, y] = o(it.at);
      out.push(
        `<circle cx="${f2(x)}" cy="${f2(y)}" r="${f2(it.r * v.s * 0.9)}" fill="${c(it.mat === "accent" ? "al1" : it.mat === "accent2" ? "xl1" : "led")}" stroke="${c("inner")}" stroke-width="${WEIGHT.hair}" vector-effect="non-scaling-stroke"/>`,
      );
      continue;
    }
    if (it.kind === "line") {
      const d = path(it.pts.map(o), false);
      // a small made part: dropped when the figure is drawn small (figure.css), so it reads as the object first
      if (it.detail) stroke(d, c(LINE[it.mat]?.[1] ?? "inner"), WEIGHT.hair, it.dash, "mu-figure-part");
      // a stroke that is itself the coloured part (a tick, a handle, a band) is the colour, not its outline's darker ink
      else stroke(d, c(STROKE[it.mat] ?? LINE[it.mat]?.[0] ?? "sil"), it.w ?? WEIGHT.line, it.dash);
      continue;
    }
    const accent = it.mat === "accent" || it.mat === "accent2";
    const second = it.mat === "accent2";
    const caps = it.faces.filter((f) => f.cap);
    if (it.mat === "ghost" || it.mat === "ghost2") {
      const g = c(it.mat === "ghost" ? "ghost" : "xghost");
      for (const f of caps) stroke(facePath(f), g, WEIGHT.fine, true);
      stroke(path(hull(it.corners.map(o))), g, WEIGHT.fine, true);
      continue;
    }
    if (it.mat === "light") {
      for (const f of it.faces.filter(seen))
        out.push(`<path d="${facePath(f)}" fill="${c("ghost")}" fill-opacity=".32"/>`);
      continue;
    }
    const hole = it.mat === "dark";
    // the silhouette: a wide stroke under every visible face; the faces cover its inner half
    const faces = it.faces.filter(seen);
    if (!hole) for (const f of faces) stroke(facePath(f), c(second ? "xsil" : accent ? "asil" : "sil"), WEIGHT.edge);
    for (const f of faces) {
      const t = f.cap ? "top" : side(f.n) > 0.5 ? "r" : "l";
      const fill = hole
        ? c("hole")
        : `url(#${uid}-${second ? "x" : accent ? "a" : it.mat === "paper" ? "p" : "b"}-${t})`;
      out.push(
        `<path d="${facePath(f)}" fill="${fill}" stroke="${fill}" stroke-width="${WEIGHT.seam}" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`,
      );
    }
    if (hole) continue;
    const inner = c(second ? "xinner" : accent ? "ainner" : "inner");
    // the corners: between neighbouring visible sides that turn from the light tone to the dark, or turn sharply
    const sides = it.faces.filter((f) => !f.cap).sort((a, b) => (a.ri ?? 0) - (b.ri ?? 0));
    const ring = sides.length + it.back.filter((f) => !f.cap).length;
    for (const a of sides) {
      const b = sides.find((f) => f.ri === ((a.ri ?? 0) + 1) % ring);
      if (!b || a.cut || b.cut) continue;
      const sharp = dot3(a.n, b.n) < 0.82;
      const flip = side(a.n) > 0.5 !== side(b.n) > 0.5;
      const [, p1, p2] = a.pts;
      if (p1 && p2 && (sharp || flip)) stroke(path([o(p1), o(p2)], false), inner, WEIGHT.hair);
    }
    for (const f of caps) stroke(rim(f), inner, WEIGHT.hair);
  }
  return out.join("");
}

/** The whole <svg>, for an export or the server's picture: a 4:3 frame, its title when it is not decorative. */
export function svgOf(
  inner: string,
  opts: { title?: string; width?: number; uid: string; c: Colour; bg?: string; two?: boolean },
): string {
  const w = opts.width ?? W;
  const h = Math.round((w * H) / W);
  const t = opts.title
    ? `<title>${opts.title.replace(/[<&>]/g, (ch) => (ch === "<" ? "&lt;" : ch === ">" ? "&gt;" : "&amp;"))}</title>`
    : "";
  const bg = opts.bg ? `<rect width="${W}" height="${H}" fill="${opts.bg}"/>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${w}" height="${h}"${opts.title ? ' role="img"' : ' aria-hidden="true"'}>${t}${defs(opts.uid, opts.c, opts.two)}${bg}${inner}</svg>`;
}
