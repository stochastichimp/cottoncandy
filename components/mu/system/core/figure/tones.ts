// @mu-release 1.0.0
/* ══ Figure: the tones ══════════════════════════════════════
   Every colour a figure paints, written once as a mix of three things:
   the ink, the ground it stands on (the card), and one accent (the
   figure's `--mu-figure-accent`; the charts' first series when left
   out). Each role has one form and two sets of numbers, day and night:
   - the live figure's CSS writes each role as color-mix over the core
     tokens, its numbers as `--mu-figure-k-*` set where the theme is set,
     so the nearest theme wins and a buyer's palette is followed;
   - an exported SVG gets the same mixes done here, in OKLab with
     premultiplied alpha, the way the browser mixes them, so a copied
     figure matches the live one.
   The accent is held like a chart series: its lightness kept at 0.58 or
   under by day and 0.66 or over by night, so any colour a buyer picks
   keeps 3:1 on the card. */

/** A colour: one of the three, the second accent, plain black, transparent, or a mix
 *  (`[a, percent of a, b]`). */
export type Spec<N = number> =
  | "ink"
  | "card"
  | "accent"
  | "accent2"
  | "black"
  | "transparent"
  | readonly [Spec<N>, N, Spec<N>];
export type Role =
  | "top0"
  | "top1"
  | "l0"
  | "l1"
  | "r0"
  | "r1"
  | "atop0"
  | "atop1"
  | "al0"
  | "al1"
  | "ar0"
  | "ar1"
  | "ptop0"
  | "ptop1"
  | "pl0"
  | "pl1"
  | "pr0"
  | "pr1"
  | "sil"
  | "inner"
  | "asil"
  | "ainner"
  | "hole"
  | "led"
  | "shadow"
  | "ghost"
  | "xtop0"
  | "xtop1"
  | "xl0"
  | "xl1"
  | "xr0"
  | "xr1"
  | "xsil"
  | "xinner"
  | "xghost";
export const ROLES: readonly Role[] = [
  "top0",
  "top1",
  "l0",
  "l1",
  "r0",
  "r1",
  "atop0",
  "atop1",
  "al0",
  "al1",
  "ar0",
  "ar1",
  "ptop0",
  "ptop1",
  "pl0",
  "pl1",
  "pr0",
  "pr1",
  "sil",
  "inner",
  "asil",
  "ainner",
  "hole",
  "led",
  "shadow",
  "ghost",
  "xtop0",
  "xtop1",
  "xl0",
  "xl1",
  "xr0",
  "xr1",
  "xsil",
  "xinner",
  "xghost",
];
export type Theme = "day" | "night";

/* ── the forms: one per role, its numbers in slots ───────── */
const m: <N>(a: Spec<N>, p: N, b: Spec<N>) => Spec<N> = (a, p, b) => [a, p, b];
/** A role's form from its numbers. */
type Form = <N>(k: (i: number) => N) => Spec<N>;
/** The accent `a`% over the ink `i`% over the card: every face fill. A body face takes no accent (0%): the neutrals stay
 *  on the ink and the card, so only the accent object carries the colour (lead, 10 Dec). */
const face: Form = (k) => m("accent", k(0), m("ink", k(1), "card"));
const inkOf: Form = (k) => m("ink", k(0), "card");
const accentInk: Form = (k) => m("accent", k(0), "ink");
/** The second accent's faces and edges: the accent's own forms and numbers, on the second colour. */
const face2: Form = (k) => m("accent2", k(0), m("ink", k(1), "card"));
const accent2Ink: Form = (k) => m("accent2", k(0), "ink");
const FORM: Record<Role, <N>(k: (i: number) => N) => Spec<N>> = {
  top0: face,
  top1: face,
  l0: face,
  l1: face,
  r0: face,
  r1: face,
  atop0: face,
  atop1: face,
  al0: face,
  al1: face,
  ar0: face,
  ar1: face,
  ptop0: face,
  ptop1: face,
  pl0: face,
  pl1: face,
  pr0: face,
  pr1: face,
  sil: inkOf,
  inner: inkOf,
  led: inkOf,
  asil: accentInk,
  ainner: accentInk,
  hole: (k) => m("black", k(0), m("ink", k(1), "card")),
  shadow: (k) => m("black", k(0), m("ink", k(1), "transparent")),
  ghost: (k) => m("accent", k(0), "card"),
  // the second accent: a second idea in a figure (what is done beside what is now, where a thing goes beside it)
  xtop0: face2,
  xtop1: face2,
  xl0: face2,
  xl1: face2,
  xr0: face2,
  xr1: face2,
  // the second part is a small mark (a tick, a light, a slot), so its lines carry its colour nearly whole, not the ink
  xsil: accent2Ink,
  xinner: accent2Ink,
  xghost: (k) => m("accent2", k(0), "card"),
};

/** Day: light from above, so tops are lightest; a crisp dark silhouette, lighter inner edges. */
const DAY: Record<Role, readonly number[]> = {
  top0: [0, 0],
  top1: [0, 3],
  l0: [0, 7],
  l1: [0, 11],
  r0: [0, 15],
  r1: [0, 20],
  atop0: [52, 0],
  atop1: [68, 0],
  al0: [88, 0],
  al1: [100, 0],
  ar0: [84, 100],
  ar1: [72, 100],
  ptop0: [0, 0],
  ptop1: [0, 3],
  pl0: [0, 7],
  pl1: [0, 11],
  pr0: [0, 15],
  pr1: [0, 20],
  sil: [78],
  inner: [30],
  led: [18],
  asil: [45],
  ainner: [55],
  hole: [0, 55],
  shadow: [0, 9],
  ghost: [80],
  xtop0: [52, 0],
  xtop1: [68, 0],
  xl0: [88, 0],
  xl1: [100, 0],
  xr0: [84, 100],
  xr1: [72, 100],
  xsil: [88],
  xinner: [80],
  xghost: [80],
};
/** Night: still lit from above (tops lightest), a pale crisp outline, inner edges a step quieter, the accent bright. */
const NIGHT: Record<Role, readonly number[]> = {
  top0: [0, 24],
  top1: [0, 19],
  l0: [0, 13],
  l1: [0, 10],
  r0: [0, 7],
  r1: [0, 5],
  atop0: [72, 100],
  atop1: [85, 100],
  al0: [100, 0],
  al1: [88, 0],
  ar0: [70, 0],
  ar1: [60, 0],
  ptop0: [0, 36],
  ptop1: [0, 31],
  pl0: [0, 25],
  pl1: [0, 21],
  pr0: [0, 18],
  pr1: [0, 15],
  sil: [82],
  inner: [24],
  led: [14],
  asil: [40],
  ainner: [50],
  hole: [55, 0],
  shadow: [55, 0],
  ghost: [80],
  xtop0: [72, 100],
  xtop1: [85, 100],
  xl0: [100, 0],
  xl1: [88, 0],
  xr0: [70, 0],
  xr1: [60, 0],
  xsil: [92],
  xinner: [85],
  xghost: [80],
};
export const TONES = { day: DAY, night: NIGHT } as const;

/* ── CSS: color-mix over the tokens ───────────────────────── */
const cssOf = (s: Spec<string>): string =>
  typeof s === "string"
    ? s === "ink"
      ? "var(--mu-ink)"
      : s === "card"
        ? "var(--mu-figure-ground)"
        : s === "accent"
          ? "var(--mu-figure-lit)"
          : s === "accent2"
            ? "var(--mu-figure-lit-2)"
            : s === "black"
              ? "var(--mu-figure-black)"
              : "transparent"
    : `color-mix(in oklab, ${cssOf(s[0])} ${s[1]}, ${cssOf(s[2])})`;
/** The roles, as figure.css declares them on the figure (`--mu-figure-<role>: color-mix(…)`). */
export const cssRoles = () =>
  ROLES.map((r) => `--mu-figure-${r}: ${cssOf(FORM[r]((i) => `var(--mu-figure-k-${r}-${i})`))};`).join("\n");
/** The numbers (`--mu-figure-k-<role>-<slot>`), as figure.css sets them on the figure: the day's, moved toward the
 *  night's by --mu-night (0 by day, 1 by night: the nearest theme's, so a data-mu-theme island gets its own). */
export const cssNumbers = () =>
  ROLES.map((r) =>
    TONES.day[r]
      .map((d, i) => {
        const n = TONES.night[r][i] ?? d;
        const k = `--mu-figure-k-${r}-${i}`;
        return d === n
          ? `${k}: ${d}%;`
          : `${k}: calc(${d}% ${n < d ? "-" : "+"} ${Math.abs(n - d)}% * var(--mu-night));`;
      })
      .join(" "),
  ).join("\n");

/* ── static: the same mixes, done here ────────────────────── */
type RGBA = [number, number, number, number];
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const gam = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function toLab([r, g, b, a]: RGBA): RGBA {
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const l = Math.cbrt(0.4122214708 * R + 0.5363325363 * G + 0.0514459929 * B);
  const mm = Math.cbrt(0.2119034982 * R + 0.6806995451 * G + 0.1073969566 * B);
  const s = Math.cbrt(0.0883024619 * R + 0.2817188376 * G + 0.6299787005 * B);
  return [
    0.2104542553 * l + 0.793617785 * mm - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * mm + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * mm - 0.808675766 * s,
    a,
  ];
}
function fromLab([L, A, Bb, a]: RGBA): RGBA {
  const l = (L + 0.3963377774 * A + 0.2158037573 * Bb) ** 3;
  const mm = (L - 0.1055613458 * A - 0.0638541728 * Bb) ** 3;
  const s = (L - 0.0894841775 * A - 1.291485548 * Bb) ** 3;
  const c = (x: number) => Math.min(1, Math.max(0, gam(x)));
  return [
    c(4.0767416621 * l - 3.3077115913 * mm + 0.2309699292 * s),
    c(-1.2684380046 * l + 2.6097574011 * mm - 0.3413193965 * s),
    c(-0.0041960863 * l - 0.7034186147 * mm + 1.707614701 * s),
    a,
  ];
}
/** Parses #rgb, #rrggbb or #rrggbbaa. */
export function parseHex(hex: string): RGBA | null {
  const h = hex.trim().replace(/^#/, "");
  const full = h.length === 3 ? [...h].map((c) => c + c).join("") : h;
  if (!/^[0-9a-f]{6}([0-9a-f]{2})?$/i.test(full)) return null;
  const n = (i: number) => Number.parseInt(full.slice(i, i + 2), 16) / 255;
  return [n(0), n(2), n(4), full.length === 8 ? n(6) : 1];
}
export const toHex = ([r, g, b, a]: RGBA) => {
  const x = (v: number) =>
    Math.round(v * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${x(r)}${x(g)}${x(b)}${a < 1 ? x(a) : ""}`;
};
/* color-mix in oklab with premultiplied alpha, as CSS does */
function mixLab(a: RGBA, p: number, b: RGBA): RGBA {
  const A = toLab(a);
  const B = toLab(b);
  const t = p / 100;
  const al = A[3] * t + B[3] * (1 - t);
  if (al === 0) return [0, 0, 0, 0];
  const ch = (x: number, y: number) => (x * A[3] * t + y * B[3] * (1 - t)) / al;
  return fromLab([ch(A[0], B[0]), ch(A[1], B[1]), ch(A[2], B[2]), al]);
}
/** A colour's lightness held the way a chart series is (0.58 or under by day, 0.66 or over by night), hue and chroma
 *  kept; as CSS does it, in OKLCH, which shares OKLab's lightness. By day a gold or yellow (hue 72 to 112, eased in
 *  over 8 degrees at each end) may rise to 0.74, as figure.css's --mu-figure-hold does: held at 0.58 it reads khaki. */
export function held(hex: string, theme: Theme): string {
  const c = parseHex(hex);
  if (!c) return hex;
  const [L, A, B, a] = toLab(c);
  const h = ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360;
  const ease = (v: number) => Math.min(1, Math.max(0, v));
  const top = 0.58 + 0.16 * ease((h - 72) / 8) * ease((112 - h) / 8);
  const l = theme === "day" ? Math.min(L, top) : Math.max(L, 0.66);
  return toHex(fromLab([l, A, B, a]));
}
/** The palette an export is painted in: ink, card, accent and second accent as hex. */
export type Palette = { ink: string; card: string; accent: string; accent2: string };
function resolve(s: Spec, p: Palette): RGBA {
  if (typeof s !== "string") return mixLab(resolve(s[0], p), s[1], resolve(s[2], p));
  if (s === "black") return [0, 0, 0, 1];
  if (s === "transparent") return [0, 0, 0, 0];
  return parseHex(p[s]) ?? [0, 0, 0, 1];
}
/** Every role's colour for a theme and palette, as hex (with alpha where it has some). The accent is used as given:
 *  hold it first (`held`) to match the live figure. */
export function staticTones(theme: Theme, p: Palette): Record<Role, string> {
  const out = {} as Record<Role, string>;
  for (const r of ROLES) {
    const k = TONES[theme][r];
    out[r] = toHex(
      resolve(
        FORM[r]((i) => k[i] ?? 0),
        p,
      ),
    );
  }
  return out;
}
