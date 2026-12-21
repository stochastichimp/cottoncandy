"use client";

/* ══ Court button ══════════════════════════════════════════
   Version 2026-11-28: wired to the host (see the README's Changelog).
   Press to send: the ball rolls down a little court while it
   waits, drops through the net when it lands, and rims out when
   it fails.

   A submit button on the library's hardware: a 264 × 64 pill
   with a channel cut down it, a maple court in the channel, a
   hoop in the far end cap and the ball as the near one. The
   ball's roll is the wait; the drop through the net is the
   answer. It is one object, never a swap: the cover that says
   "Sending" is the body's own material lining the well, opened
   behind the ball by a window that rides with it (the lining
   holds still, so its inset ring keeps the cut sunken from the
   first frame), and it closes into "Sent".

   ── GEOMETRY (CSS px, from the pill's top left) ─────────
   The ball's radius is the end cap's (R 32), so at home it IS
   the cap. The channel is 12 in from the 32 cap, so its 20px
   ends stay concentric with the body. The hoop sits in the far
   cap (x 232) with a 23px rim: it fills the cap less the cut's
   inset. The cover ends at the ball's centre, so the ball always
   hides its edge, and it is clipped by a circle 1.3px outside the
   rim (the rim's stroke is 3.2), so when it closes it meets the
   rim with no gap, even while the rim shakes.

   ── MOTION WITH MASS (one clock, a clamped step) ────────
   One frame loop on motion's render step, stepped by at most 2.5
   frames, so a dropped frame never jumps.
   - Pending: the ball starts from rest on a critically damped
     curve towards 80% of the court (TAU 0.55s): fast at first,
     slowing as friction wins, never reaching the rim on its own.
     Roll = progress. Once it barely moves the loop parks.
   - Resolved: it carries its own speed into a drive to the hoop
     (a Hermite curve, so the speed never jumps), shrinking into
     the hoop over the drive's last 40% (to KIN, the scale that
     fits the rim, and on as it sinks: depth), the net gives as
     it drops through (swish), the rim nudges and one sparkle
     fades on its own; the cover closes on "Sent".
   - Rejected: it reaches the rim with speed, loses 45% of it in
     the hit (clang, the rim shakes) and coasts home on linear
     friction in 1.2s, to a stop; the court reads the miss.
   - Sent holds `resetAfter`, then the ball rolls back out of the
     net and home (1.25s) and it is ready again.
   Rotation is always distance / radius about one fixed axis, and
   the light never moves: the shading is baked once; only what is
   cut into the leather (seams, pebbles, scuffs) turns.

   ── THE BALL ────────────────────────────────────────────
   Orange pebbled leather with black seams under one key light up
   and to the left. Three canvases stacked in one clipped disc:
   the leather's colour (a gradient from the key) below, its light
   (a broad satin sheen; by night a neutral rim light) above, both
   painted once a theme, and between them the one that turns:
   five seeded scuffs, 2400 pebbles on a Fibonacci sphere (600 at
   1×), each a soft 3 × 3 dot (a 2 × 2 block at 1×) with a lit fleck,
   put straight into a pixel buffer, and the seams, a groove over a lit
   lip. Only that middle layer is redrawn, and only once the surface
   has moved a third of a device pixel; the lip, a faint highlight,
   fades out while it rolls fast (over 1 device px a frame), when
   it would blur away. Depth as it sinks is a dark disc's opacity.
   Flattened into one canvas (colour, turn and light stamped per
   frame, cut inside it) the same send cost 1.2–1.4× more main
   thread at 4× CPU than these layers, so they stay.

   ── THE HOOP ────────────────────────────────────────────
   Two small canvases either side of the ball: the hole and the
   back of the net, then the front of the net, the rim and the
   sparkle, so the ball can sink between them. The net is white
   nylon diamonds (14 cords; 8 and one span at 1×), each cord its
   own brightness; the rim and the sparkle are sprites baked once.
   They redraw only while the net moves; the shake is a transform.

   ── PROTOTYPE UNITS ─────────────────────────────────────
   The locked look was drawn at about 2.8 bitmap px per CSS px
   with shadowBlur in bitmap px, so its rim shadow is 1.5 and 5
   bitmap px: here blur × devicePixelRatio / PROTO.

   ── ACCENT ──────────────────────────────────────────────
   `accent` hands the one sparkle to --mu-signal; nothing painted
   changes colour.

   ── SOUND (off unless `sound`) ──────────────────────────
   A leather tap on the press, the swish on the frame the ball
   drops, the rim's clang on the frame it hits. */

import "../foundation.css";
import "./court-button.css";
import { cancelFrame, type FrameData, frame, useInView } from "motion/react";
import { type ComponentProps, type MouseEvent, useEffect, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ease, time, useLatest, useStill } from "../motion";
import { inGesture, type SoundName, useSound } from "../sounds";

/* the end cap's radius, and so the ball's */
const R = 32;
const X0 = R;
/* the hoop's centre (264 − R) and the rim's radius */
const HX = 232;
const RIM = 23;
/* the ball's scale when it just fits inside the rim's stroke */
const KIN = (RIM - 1.5) / R;
/* where a miss meets the rim: a third of the ball over it */
const XH = HX - RIM - 0.3 * R;
/* pending creeps to 80% of the court on a 0.55s time constant */
const REACH = 0.8 * (HX - X0);
const TAU = 0.55;
/* the drive into the hoop, the drop through the net, the miss's coast */
const T_DRIVE = 0.34;
const T_DROP = 0.32;
const COAST = 1.2;
/* the whole make, to when the net and the sparkle are still */
const MAKE_S = 1.76; // T_DRIVE + T_DROP + 1.1, written out: the sum ships as 1.7600000000000002
const BACK_S = 1.25;
/* a frame step never longer than 2.5 frames */
const STEP = 2.5 / 60;
/* the prototype's bitmap px per CSS px (see the header) */
const PROTO = 2.8;
/* reduced motion keeps one fade: --mu-enter, ease-out */
const FADE = { easing: `cubic-bezier(${ease.out})`, duration: 1e3 * time.enter } as const;
const TURN = Math.PI * 2;

const VARS = [
  "--court-button-ball",
  "--court-button-leather",
  "--court-button-wood",
  "--court-button-wall",
  "--court-button-hoop",
  "--court-button-line",
  "--court-button-rig",
  "--mu-signal",
] as const;

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : Math.min(v, b));
/* seeded, so every render is the same */
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const pos = (s: number) => REACH * (1 - (1 + s / TAU) * Math.exp(-s / TAU));
const vel = (s: number) => ((REACH * s) / TAU / TAU) * Math.exp(-s / TAU);
const herm = (x0: number, v0: number, x1: number, v1: number, T: number, u: number) => {
  const t = clamp(u / T);
  const t2 = t * t;
  const t3 = t2 * t;
  return (2 * t3 - 3 * t2 + 1) * x0 + (t3 - 2 * t2 + t) * T * v0 + (3 * t2 - 2 * t3) * x1 + (t3 - t2) * T * v1;
};

type V = readonly [number, number, number, number];
const sphere = (y: number, a: number, w: number): V => {
  const r = Math.sqrt(1 - y * y);
  return [Math.cos(a) * r, y, Math.sin(a) * r, w];
};
const PEB = Array.from({ length: 2400 }, (_, i) =>
  sphere(
    clamp(1 - (2 * i + 1) / 2400 + (hash(i * 3.3) - 0.5) * 0.004, -1),
    i * 2.39996 + (hash(i * 7.1) - 0.5) * 0.9,
    hash(i),
  ),
);
const SCUFF = Array.from({ length: 5 }, (_, i) =>
  sphere(hash(i * 9.1) * 2 - 1, hash(i * 4.7) * TURN, 0.25 + 0.3 * hash(i * 2.2)),
);
/* two great circles and two small ones (x = ±0.64): the ball's seams */
const SEAMS = [
  (u: number) => [0, Math.cos(u), Math.sin(u)],
  (u: number) => [Math.cos(u), 0, Math.sin(u)],
  (u: number) => [0.64, 0.77 * Math.cos(u), 0.77 * Math.sin(u)],
  (u: number) => [-0.64, 0.77 * Math.cos(u), 0.77 * Math.sin(u)],
];
/* the ball's own tilt: its seams sit at an angle to the roll */
const CX = Math.cos(0.5);
const SX = Math.sin(0.5);
const CZ = Math.cos(0.42);
const SZ = Math.sin(0.42);
const turn = (p: readonly number[], c: number, s: number) => {
  const [x, y, z] = p as V;
  const x1 = x * c + z * s;
  const z1 = z * c - x * s;
  const y2 = y * CX - z1 * SX;
  return [x1 * CZ - y2 * SZ, x1 * SZ + y2 * CZ, y * SX + z1 * CX] as const;
};

/* one frame of the shot: the ball's x, its roll (rl, rad), scale k, the depth's dim, its sink (sk, px),
   the net's give, the rim's shake (sh, px) and the sparkle (sp); short keys, as they ship */
type Shot = {
  x: number;
  rl: number;
  k: number;
  dim: number;
  sk: number;
  net: number;
  sh: number;
  sp: number;
};
const HOME: Shot = { x: X0, rl: 0, k: 1, dim: 0, sk: 0, net: 0, sh: 0, sp: 0 };
/* sent: the ball rests in the closed lining's end, centred in its seat, 2px in from the lining's 1px
   ring (radius 20 − 1 − 2), so no line crosses or touches it (owner, 1 Dec) */
const SENT: Shot = { ...HOME, x: HX, rl: (HX - X0) / R + 0.4, k: 17 / R, dim: 0.35 };
const at = (x: number): Shot => ({ ...HOME, x, rl: (x - X0) / R });

type State = "ready" | "pending" | "sent" | "missed";
export type CourtButtonState = State;
type Engine = {
  start: (quiet?: boolean) => number;
  home: () => void;
  settle: (ok: boolean, run: number) => void;
  go: () => void;
  halt: () => void;
  tint: (on?: boolean) => void;
};

export type CourtButtonLabels = { send?: string; sending?: string; sent?: string; missed?: string };

/* The root is the <button>: its other attributes, handlers and ref pass through. */
export type CourtButtonProps = Omit<ComponentProps<"button">, "children" | "type"> & {
  /** `"button"` (the default), or `"submit"` to press its form: the press runs as ever, and the form submits. */
  type?: "button" | "submit";
  /** The work. Return a promise: resolved, the ball goes in; rejected (or
      resolved with `false`), it rims out. Presses are ignored while it runs. */
  onPress?: () => unknown;
  /** Driven by the host (a form's pending, a mutation): a change to `pending` starts the roll, `sent` or
      `missed` lands it, `ready` rolls it home (from `pending`, the work ended without a failure: it goes in).
      With `state` and no `onPress`, a press only starts the roll and waits for the prop to land it. */
  state?: CourtButtonState;
  /** Called with each state it moves to, from a press or its own rewind; never as an echo of `state`. */
  onStateChange?: (state: CourtButtonState) => void;
  /** Every word it shows or says. */
  labels?: CourtButtonLabels;
  /** ms the "Sent" state holds before it rolls back, ready again; `false` stays sent. */
  resetAfter?: number | false;
  /** A tap on the press, the swish on a make, the rim on a miss: true, or a volume 0–1. Off by default. */
  sound?: boolean | number;
  /** Tints the one sparkle with your --mu-signal, and nothing else. */
  accent?: boolean;
};

export function CourtButton({
  type = "button",
  state: asked,
  onStateChange,
  onPress,
  labels,
  resetAfter = 2400,
  accent,
  sound,
  className,
  onClick,
  ref,
  ...rest
}: CourtButtonProps) {
  const still = useStill();
  const sfx = useSound(sound);
  const L = { send: "Shoot to send", sending: "Sending", sent: "Sent", missed: "Missed · try again", ...labels };
  const root = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLButtonElement, []);
  const [state, setOwn] = useState<State>("ready");
  const [court, setCourt] = useState("rest");
  const [label, setLabel] = useState("sending");
  const [busy, setBusy] = useState(false);
  const [say, setSay] = useState("");
  const inView = useInView(root);
  const live = useLatest({ still, inView, resetAfter, sfx, L, accent, asked, onStateChange });
  /* every move is told, unless it is the one the prop asked for */
  const [setState] = useState(() => (next: State) => {
    setOwn(next);
    if (next !== live.current.asked) live.current.onStateChange?.(next);
  });
  const api = useRef<Engine | null>(null);

  useEffect(() => {
    const el = root.current;
    const art = el?.firstElementChild as HTMLElement | null;
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (!el || !art || !probe) return;
    const $ = <T extends Element = HTMLElement>(s: string) => art.querySelector(s) as T;
    const ball = $(".cb-ball");
    const shade = $(".cb-shade");
    const leather = $(".cb-leather");
    const skin = $<HTMLCanvasElement>(".cb-turn");
    const depth = $(".cb-depth");
    const back = $<HTMLCanvasElement>(".cb-hoop");
    const front = $<HTMLCanvasElement>(".cb-front");
    const covers = $(".cb-covers");
    const cover = $(".cb-cover");
    const print = $(".cb-print");
    const word = (w: string) => $(`[data-w="${w}"]`);
    const fade = (...els: Element[]) => {
      /* visible from its first frame, before React marks the word on show */
      for (const e of els) e.animate({ opacity: [0, 1], visibility: "visible" }, FADE);
    };

    /* ── colours: read once a theme, any CSS colour as #rrggbb ── */
    let P: string[][] = [];
    let rig = 0;
    let line = "";
    let sig = "";
    let tinted: boolean | undefined;
    /* painted and read back, so oklch() or a wide-gamut colour arrives as sRGB hex too */
    const hex = (c: string) => {
      probe.fillStyle = c;
      probe.fillRect(0, 0, 1, 1);
      return `#${[...probe.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((v) => v.toString(16).padStart(2, "0")).join("")}`;
    };
    const c = (g: number, i: number) => P[g]?.[i] ?? "";
    const A = (h: string, a: number) =>
      h +
      Math.round(clamp(a) * 255)
        .toString(16)
        .padStart(2, "0");
    const bgr = (h: string) => {
      const n = Number.parseInt(h.slice(1), 16);
      return ((n & 255) << 16) | (n & 0xff00) | (n >> 16);
    };

    /* ── canvases at the screen's density ── */
    let D = 1;
    let Z = 1;
    let N = 64;
    let small = false;
    const fit = (cv: HTMLCanvasElement, w: number, h = w) => {
      const W = Math.round(w * D);
      const H = Math.round(h * D);
      if (cv.width !== W || cv.height !== H) {
        cv.width = W;
        cv.height = H;
      }
      const g = cv.getContext("2d") as CanvasRenderingContext2D;
      g.setTransform(W / w, 0, 0, H / h, 0, 0);
      g.clearRect(0, 0, w, h);
      g.globalCompositeOperation = "source-over";
      g.globalAlpha = 1;
      return g;
    };
    const make = (w: number) => {
      const cv = document.createElement("canvas");
      return [cv, fit(cv, w)] as const;
    };
    const stops = (gr: CanvasGradient, ...v: (number | string)[]) => {
      for (let i = 0; i < v.length; i += 2) gr.addColorStop(v[i] as number, v[i + 1] as string);
      return gr;
    };
    const arc = (g: CanvasRenderingContext2D, x: number, y: number, r: number, a = 0, b = TURN) => {
      g.beginPath();
      g.arc(x, y, r, a, b);
    };
    let rimC = make(1);
    let sparkC = rimC;
    let scuffC = rimC;
    let img = new ImageData(1, 1);
    let buf = new Uint32Array(1);

    /* the court: walls, maple, boards, lines, keys and the cut's shade, painted once a theme */
    const paintCourt = () => {
      const g = fit($<HTMLCanvasElement>(".cb-court"), 240, 40);
      g.fillStyle = stops(g.createLinearGradient(0, 0, 0, 40), 0, c(3, 0), 0.3, c(3, 1), 0.72, c(3, 1), 1, c(3, 2));
      g.fillRect(0, 0, 240, 40);
      g.fillStyle = stops(g.createLinearGradient(0, 11, 0, 31), 0, c(2, 0), 0.5, c(2, 1), 1, c(2, 2));
      g.fillRect(8, 11, 214, 20);
      /* ten rows of boards, each board its own seeded tone (±8%), ends staggered */
      for (let i = 0; i < 10; i++) {
        const y = 11 + i * 2;
        for (let x = 8 - hash(i * 5.3) * 40, j = 0; x < 222; j++) {
          const len = 34 + hash(i * 17 + j) * 36;
          const t = hash(i * 31 + j * 7) - 0.5;
          const x0 = Math.max(8, x);
          g.globalAlpha = t > 0 ? t * 0.32 * (rig ? 0.8 : 1) : -t * 0.3;
          g.fillStyle = c(2, t > 0 ? 3 : 4);
          g.fillRect(x0, y, Math.min(x + len, 222) - x0, 2);
          g.fillStyle = c(2, 5);
          g.globalAlpha = 0.28;
          if (x > 8) g.fillRect(x, y, 0.5, 2);
          x += len;
        }
        g.globalAlpha = 0.22;
        g.fillRect(8, y + 1.75, 214, 0.5);
      }
      /* the varnish takes the key: a soft reflection, brightest up-left */
      g.globalAlpha = 1;
      const v = c(2, 6);
      g.fillStyle = stops(
        g.createLinearGradient(8, 0, 222, 0),
        0,
        A(v, 0),
        0.25,
        A(v, rig ? 0.12 : 0.24),
        0.55,
        A(v, 0),
      );
      g.fillRect(8, 11, 214, 11);
      /* the keys, stained, and the lines, painted */
      g.strokeStyle = line;
      g.lineWidth = 1;
      for (const x0 of [8, 196]) {
        g.globalAlpha = 0.22;
        g.fillStyle = c(2, 7);
        g.fillRect(x0, 15, 22, 12);
        g.globalAlpha = 1;
        g.strokeRect(x0 + 0.5, 15.5, 21, 11);
        /* the key's half circle, opening toward the court's middle */
        const a = x0 < 9 ? -Math.PI / 2 : Math.PI / 2;
        arc(g, x0 < 9 ? 30 : x0, 21, 6, a, a + Math.PI);
        g.stroke();
      }
      g.strokeRect(8.5, 12.5, 214, 17);
      /* the cut's shade: the wall's lip over the court, and the top of the channel */
      const k = c(2, 8);
      for (const [y, a] of [
        [11, 0.5],
        [0, 0.55],
      ] as const) {
        g.fillStyle = stops(g.createLinearGradient(0, y, 0, y + 6), 0, A(k, a), 1, A(k, 0));
        g.fillRect(0, y, 240, 6);
      }
    };

    /* sprites: the ball's base and sheen, the rim, the sparkle */
    const bake = () => {
      /* the leather's colour and its light are still layers either side of
         the turning one, painted once a theme: a frame draws only what turns */
      const bg = fit($<HTMLCanvasElement>(".cb-base"), 64);
      bg.fillStyle = stops(
        bg.createRadialGradient(32 - 0.36 * R, 32 - 0.4 * R, 0.05 * R, 32, 32, 1.02 * R),
        0,
        c(0, 0),
        0.4,
        c(0, 1),
        0.8,
        c(0, 2),
        1,
        c(0, 3),
      );
      arc(bg, 32, 32, R);
      bg.fill();
      const og = fit($<HTMLCanvasElement>(".cb-sheen"), 64);
      /* leather is satin: a broad key sheen with a soft shoulder, no hard spot */
      const sx = 32 - 0.38 * R;
      const sy = 32 - 0.44 * R;
      const sh = og.createRadialGradient(sx, sy, 0, sx, sy, 0.8 * R);
      const s = c(1, 5);
      stops(sh, 0, A(s, rig ? 0.26 : 0.38), 0.3, A(s, rig ? 0.08 : 0.12), 1, A(s, 0));
      og.fillStyle = sh;
      og.fillRect(0, 0, 64, 64);
      if (rig) {
        /* by night a neutral rim light holds the lower-right limb */
        const o = 32 - 0.25 * R;
        const rl = og.createRadialGradient(o, o, 0, o, o, 1.354 * R);
        const l = c(1, 6);
        stops(rl, 0, A(l, 0), 0.86, A(l, 0), 1, A(l, 0.28));
        og.fillStyle = rl;
        og.fillRect(0, 0, 64, 64);
      }
      /* one soft scuff, stamped where each one has rolled to */
      scuffC = make(64);
      scuffC[1].fillStyle = stops(scuffC[1].createRadialGradient(32, 32, 0, 32, 32, 32), 0, c(1, 4), 1, A(c(1, 4), 0));
      scuffC[1].fillRect(0, 0, 64, 64);
      img = og.createImageData(N, N);
      buf = new Uint32Array(img.data.buffer);

      /* the rim: orange-painted steel, two soft shadows, a glint where the key catches it */
      rimC = make(80);
      const rg = rimC[1];
      const black = c(4, 6);
      rg.lineWidth = 3.2;
      rg.strokeStyle = c(4, 3);
      for (const [blur, oy, a] of [
        [1.5, 1, 0.5],
        [5, 3, 0.3],
      ] as const) {
        rg.shadowColor = A(black, a);
        rg.shadowBlur = (blur * D) / PROTO;
        rg.shadowOffsetY = (oy * D) / PROTO;
        arc(rg, 40, 40, RIM);
        rg.stroke();
      }
      rg.shadowColor = A(black, 0);
      const paint = rg.createLinearGradient(40 - RIM, 40 - RIM, 40 + RIM, 40 + RIM);
      stops(paint, 0, c(4, 0), 0.45, c(4, 1), 1, c(4, 2));
      rg.strokeStyle = paint;
      rg.lineWidth = 2.6;
      arc(rg, 40, 40, RIM);
      rg.stroke();
      rg.strokeStyle = A(c(4, 4), rig ? 0.6 : 0.85);
      rg.lineWidth = 0.9;
      arc(rg, 40, 40, RIM + 0.5, Math.PI * 1.08, Math.PI * 1.42);
      rg.stroke();

      /* the one sparkle: a four-point flare, neutral */
      sparkC = make(32);
      const fg = sparkC[1];
      tinted = live.current.accent;
      const f = tinted ? sig : c(4, 7);
      fg.globalCompositeOperation = "lighter";
      for (const [len, ang, w] of [
        [15, 0, 0.75],
        [15, Math.PI / 2, 0.75],
        [6, Math.PI / 4, 0.5],
        [6, -Math.PI / 4, 0.5],
      ] as const) {
        fg.save();
        fg.translate(16, 16);
        fg.rotate(ang);
        const lg = fg.createLinearGradient(-len, 0, len, 0);
        stops(lg, 0, A(f, 0), 0.5, A(f, 1), 1, A(f, 0));
        fg.fillStyle = lg;
        fg.beginPath();
        fg.ellipse(0, 0, len, w, 0, 0, TURN);
        fg.fill();
        fg.restore();
      }
      const core = fg.createRadialGradient(16, 16, 0, 16, 16, 5.25);
      stops(core, 0, A(f, 0.9), 1, A(f, 0));
      fg.fillStyle = core;
      fg.fillRect(0, 0, 32, 32);
    };

    let S: Shot = { ...HOME };
    const isIn = () => S.k < 0.995 && Math.abs(S.x - HX) < RIM + R * S.k;

    /* ── the ball: the base, then what is cut into the leather, turned; then the light ── */
    /* a pebble is a soft dot written into a pixel buffer: from 2× a 3 × 3
       stamp whose edges fall off with its radius, at 1× a 2 × 2 block; its
       lit fleck is one pixel. A few writes each, where a drawn disc is a path */
    const put4 = (j: number, a: number, w: number) => {
      const al = (a * 255) | 0;
      if (al > (buf[j] ?? 0) >>> 24) buf[j] = (al << 24) | w;
    };
    const dot = (cx: number, cy: number, rad: number, a: number, w: number) => {
      const i = (cy | 0) * N + (cx | 0);
      if (small) for (const j of [0, 1, N, N + 1]) put4(i + j, a, w);
      else {
        const e = a * clamp(rad - 0.5);
        const q = a * clamp(rad - 0.91);
        put4(i, a, w);
        for (const j of [1, -1, N, -N]) put4(i + j, e, w);
        for (const j of [N + 1, N - 1, 1 - N, -1 - N]) put4(i + j, q, w);
      }
    };
    const drawBall = () => {
      const g = fit(skin, 64);
      const k = N / 64;
      const co = Math.cos(S.rl);
      const si = Math.sin(S.rl);
      /* the pebbles: a dark dot each, and a lit fleck up-left of it */
      buf.fill(0);
      const d0 = (small ? 1.1 : 0.704) * k;
      const pw = bgr(c(1, 2));
      const fw = bgr(c(1, 3));
      const fk = rig ? 0.12 : 0.2;
      /* at 1× a 2 × 2 block centred on the dot */
      const nudge = small ? 0.5 : 0;
      /* the turn as a matrix, so 2400 pebbles cost 9 multiplies each and no garbage */
      const [a0, a1, a2] = turn([1, 0, 0], co, si);
      const [b0, b1, b2] = turn([0, 1, 0], co, si);
      const [c0, c1, c2] = turn([0, 0, 1], co, si);
      for (let i = 0; i < 2400; i += small ? 4 : 1) {
        const [u, v, w, h] = PEB[i] as V;
        const z = u * a2 + v * b2 + w * c2;
        if (z < 0.08) continue;
        const x = u * a0 + v * b0 + w * c0;
        const y = u * a1 + v * b1 + w * c1;
        const px = (32 + x * R) * k;
        const py = (32 + y * R) * k;
        const d = d0 * (0.4 + 0.6 * z);
        dot(px - nudge, py - nudge, d * 0.6, (0.16 + 0.14 * h) * z, pw);
        buf[((py - d * 0.3) | 0) * N + ((px - d * 0.3) | 0)] =
          (((fk * clamp(0.6 - 0.5 * (x * 0.6 + y * 0.75)) * z * 255) | 0) << 24) | fw;
      }
      g.putImageData(img, 0, 0);
      /* a few seeded scuffs that roll with it */
      for (const s of SCUFF) {
        const [x, y, z] = turn(s, co, si);
        if (z < 0.15) continue;
        const rr = R * s[3] * (0.5 + 0.5 * z);
        g.globalAlpha = 0.16 * z;
        g.drawImage(scuffC[0], 32 + x * R - rr, 32 + y * R - rr, 2 * rr, 2 * rr);
      }
      /* the seams: sunk, with a lit lip below the groove */
      const seam = (dx: number, dy: number) => {
        g.beginPath();
        for (const f of SEAMS)
          for (let i = 0, on = false; i <= 36; i++) {
            const [x, y, z] = turn(f((i / 36) * TURN), co, si);
            if (z > 0.02) {
              if (on) g.lineTo(32 + x * R + dx, 32 + y * R + dy);
              else g.moveTo(32 + x * R + dx, 32 + y * R + dy);
            }
            on = z > 0.02;
          }
        g.stroke();
      };
      g.lineCap = "round";
      /* the lip is a faint highlight: rolling fast it blurs away, so it
         fades out above 1 device px a frame (and a frame skips its pass) */
      g.strokeStyle = c(1, 1);
      g.globalAlpha = 0.28 * clamp(1.5 - speed / 2);
      g.lineWidth = R * 0.05;
      if (g.globalAlpha) seam(0.5, 0.7);
      g.globalAlpha = 1;
      g.strokeStyle = c(1, 0);
      g.lineWidth = R * 0.07;
      seam(0, 0);
    };

    /* ── the hoop ── three rings of the net, the lower two pulled down as it gives */
    const ring = (k: number, s: number) =>
      [
        [40, 40, RIM],
        [39, 43 + 2 * s, RIM * 0.72 - 1.5 * s],
        [38, 45.5 + 5 * s, RIM * 0.46 - 1.5 * s],
      ][k] as [number, number, number];
    const net = (g: CanvasRenderingContext2D, isFront: boolean, alpha: number) => {
      const s = S.net;
      const n0 = small ? 8 : 14;
      let n = 0;
      for (let k = 0; k < (small ? 1 : 2); k++) {
        const [ax, ay, ar] = ring(k, s);
        const [bx, by, br] = ring(small ? 2 : k + 1, s);
        for (let j = 0; j < n0; j++)
          for (const sg of [-1, 1]) {
            const a = (j / n0) * TURN + (k % 2 ? Math.PI / n0 : 0);
            const b = a + (sg * Math.PI) / n0;
            n++;
            if (Math.sin(a) > 1e-6 !== isFront) continue;
            g.globalAlpha = alpha * (0.82 + 0.18 * hash(n * 1.7));
            g.beginPath();
            g.moveTo(ax + Math.cos(a) * ar, ay + Math.sin(a) * ar);
            g.lineTo(bx + Math.cos(b) * br, by + Math.sin(b) * br);
            g.stroke();
          }
      }
      g.globalAlpha = alpha * 0.9;
      g.beginPath();
      for (const k of small ? [2] : [1, 2]) {
        const [x, y, r] = ring(k, s);
        g.moveTo(x + (isFront ? r : -r), y);
        g.arc(x, y, r, isFront ? 0 : Math.PI, isFront ? Math.PI : TURN);
      }
      g.stroke();
      g.globalAlpha = 1;
    };
    const drawHoop = () => {
      let g = fit(back, 80);
      const [hx, hy] = ring(2, S.net);
      const hole = g.createRadialGradient(hx, hy, 0, 40, 40, RIM);
      stops(hole, 0, A(c(4, 6), 0.6), 1, A(c(4, 6), 0.18));
      g.fillStyle = hole;
      arc(g, 40, 40, RIM);
      g.fill();
      g.strokeStyle = c(4, 6);
      g.lineWidth = 1.6;
      g.translate(0.6, 1);
      net(g, false, 0.3);
      g.translate(-0.6, -1);
      const w = small ? 1.25 : 1.05;
      g.strokeStyle = c(4, 5);
      g.lineWidth = w;
      net(g, false, 0.75);
      const inNet = isIn();
      g = fit(front, 80);
      g.strokeStyle = c(4, 5);
      g.lineWidth = inNet ? 1.1 : w;
      net(g, true, inNet ? 0.7 : 0.85);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(rimC[0], 0, 0);
      if (S.sp > 0) {
        /* where the flexed rim lines the key up with the eye: its upper left */
        g.globalCompositeOperation = "lighter";
        g.globalAlpha = S.sp;
        const z = sparkC[0].width / 2;
        g.drawImage(sparkC[0], (40 - RIM * 0.66) * D - z, (40 - RIM * 0.68) * D - z);
      }
    };

    /* ── writing the frame: read the box first, then write only what changed ── */
    const memo = new Map<string, string>();
    const put = (e: HTMLElement, p: string, v: string) => {
      const key = e.className + p;
      if (memo.get(key) !== v) {
        memo.set(key, v);
        e.style.setProperty(p, v);
      }
    };
    let ballKey = "";
    let was = 0;
    let speed = 0;
    let hoopKey = "";
    const paint = () => {
      const r = el.getBoundingClientRect();
      /* v is in the page's px (a rect), the correction in the button's own (zoomed) px */
      const snap = (v: number) => (Math.round((v * D) / Z) - (v * D) / Z) / D;
      const px = (v: number) => Math.round(v * D) / D;
      const { x, k, sk, sh } = S;
      const inNet = isIn();
      put(art, "transform", `translate(${snap(r.left)}px,${snap(r.top)}px)`);
      put(ball, "transform", `translate(${px(x - X0)}px,${px(sk)}px) scale(${k})`);
      put(ball, "z-index", inNet ? "0" : "2");
      put(shade, "opacity", `${clamp((k - 0.9) / 0.1)}`);
      put(
        leather,
        "clip-path",
        inNet && R * k <= RIM - 1
          ? `circle(${(RIM - 1) / k}px at ${32 + (HX + sh - x) / k}px ${32 - sk / k}px)`
          : "none",
      );
      const cv = px(Math.min(HX, x) - HX);
      put(cover, "transform", `translateX(${cv}px)`);
      put(print, "transform", `translateX(${-cv}px)`);
      for (const h of [back, front]) put(h, "transform", `translateX(${sh}px)`);
      /* the rim's cut only exists once the cover reaches it, so the cover
         rolls under no mask while it waits; once sent (until it rolls back) the
         hoop is gone and the lining closes round the ball, uncut */
      const o = (v: number) => (v + sh).toFixed(2);
      put(
        covers,
        "clip-path",
        x > HX - 2 * RIM && (lock < 2 || ph)
          ? `path(evenodd,"M0 0H240V40H0ZM${o(244.3)} 20A24.3 24.3 0 1 0 ${o(195.7)} 20A24.3 24.3 0 1 0 ${o(244.3)} 20Z")`
          : "none",
      );
      put(depth, "opacity", `${S.dim}`);
      speed = Math.abs(S.rl - was) * R * D;
      was = S.rl;
      /* redraw once the surface has moved a third of a device pixel */
      const bk = `${Math.round(S.rl * R * D * 3)} ${speed > 1}`;
      if (bk !== ballKey) {
        ballKey = bk;
        drawBall();
      }
      const hk = `${S.net.toFixed(3)} ${S.sp.toFixed(3)} ${inNet}`;
      if (hk !== hoopKey) {
        hoopKey = hk;
        drawHoop();
      }
    };

    /* ── a theme or a density: read, bake, repaint ── */
    let mq: MediaQueryList | null = null;
    const build = () => {
      const cs = getComputedStyle(el);
      const val = (n: (typeof VARS)[number]) => cs.getPropertyValue(n).trim();
      P = VARS.slice(0, 5).map((n) => val(n).split(/\s+/).map(hex));
      line = val("--court-button-line");
      sig = hex(val("--mu-signal"));
      rig = Number(val("--court-button-rig")) || 0;
      /* a host may show it larger with CSS zoom (a showcase stage does): the canvases are drawn at that size,
         never stretched, so the density is the screen's times the zoom the button sits under */
      Z = (el as HTMLElement & { currentCSSZoom?: number }).currentCSSZoom || 1;
      D = (window.devicePixelRatio || 1) * Z;
      N = Math.round(64 * D);
      small = D < 1.5;
      mq?.removeEventListener("change", later);
      mq = matchMedia(`(resolution: ${D}dppx)`);
      mq.addEventListener("change", later);
      paintCourt();
      bake();
      ballKey = hoopKey = "";
      paint();
    };
    /* a theme change waits a frame; one that lands after unmount builds nothing */
    let gone = false;
    const later = () => requestAnimationFrame(() => gone || build());

    /* ── the clock: phase, its time, and events fired once a phase ── */
    let ph = 0; // 0 still, 1 pending, 2 make, 3 miss, 4 back
    let lock = 0; // 0 ready, 1 busy, 2 sent
    let run = 0;
    let t = 0;
    let x1 = X0;
    let v1 = 0;
    let res: boolean | null = null;
    let ev = 0;
    let looping = false;
    let hold = 0;
    const once = (b: number) => {
      const first = !(ev & b);
      ev |= b;
      return first;
    };
    const done = (next: State) => {
      ph = 0;
      lock = next === "sent" ? 2 : 0;
      setBusy(false);
      setState(next);
      /* "Sent" holds from when the make lands, not from the answer: frames that never
         ran (a hidden tab, off screen) can't skip it and re-arm the button. Reduced
         motion shows the result at once, so it holds the make's length too and goes
         home when full motion does */
      const { resetAfter: after, still: calm } = live.current;
      clearTimeout(hold);
      if (next === "sent" && after !== false) hold = window.setTimeout(rewind, (calm ? MAKE_S * 1000 : 0) + after);
      return false;
    };
    /* a run the host started without a person's press lands in silence (FOUNDATION, Sound) */
    let hush = false;
    const play = (n: SoundName) => hush || live.current.sfx(n);
    const step = (dt: number) => {
      const { L: words } = live.current;
      t += Math.min(dt, STEP);
      if (ph === 1) {
        if (res === null) {
          S = at(X0 + pos(t));
          return t < 1 || vel(t) > 0.02;
        }
        x1 = X0 + pos(t);
        v1 = vel(t);
        ph = res ? 2 : 3;
        t = ev = 0;
      }
      if (ph === 2) {
        const vEnd = (0.375 * (HX - x1)) / T_DRIVE;
        if (t < T_DRIVE) {
          const dz = clamp((t / T_DRIVE - 0.6) / 0.4);
          S = at(herm(x1, v1, HX, vEnd, T_DRIVE, t));
          S.k = 1 - (1 - KIN) * dz * dz * (3 - 2 * dz);
          S.dim = 0.2 * dz;
          S.net = 0.5 * dz;
          return true;
        }
        const v = t - T_DRIVE;
        const w = clamp(v / T_DROP);
        const o = v - T_DROP;
        if (once(1)) play("swish");
        S = {
          x: HX,
          rl: (HX - X0) / R + 0.4 * w,
          k: KIN - (KIN - SENT.k) * w * (2 - w),
          dim: 0.2 + 0.15 * w,
          /* it sinks into the net, then settles to its seat's centre as the net does */
          sk: 3 * w * (2 - w) * (1 - clamp(o / 0.4)),
          /* the leftover speed: a nudge against the back of the rim */
          sh: 2 * Math.exp(-v * 14) * Math.sin(v * 40) * Math.min(1, vEnd / 60),
          /* the net gives as the ball passes, then settles */
          net: o < 0 ? 0.5 + 0.5 * Math.sin(w * Math.PI) : 0.5 * Math.exp(-o * 6) * Math.cos(o * 18),
          sp: v > 0.04 ? Math.exp(-(v - 0.04) * 5) * Math.min(1, (v - 0.04) / 0.06) : 0,
        };
        if (o > 0.125 && once(2)) {
          setLabel("sent");
          setSay(words.sent);
        }
        if (o < 1.1) return true;
        S = { ...SENT };
        return done("sent");
      }
      if (ph === 3) {
        /* it reaches the rim with speed, loses 45% of it, and coasts home on linear friction */
        const vOut = (2 * (XH - X0)) / COAST;
        const Td = clamp((2 * (XH - x1)) / (v1 + vOut / 0.55), 0.08, 0.4);
        if (t < Td) {
          S = at(herm(x1, v1, XH, Math.min(vOut / 0.55, (2.5 * (XH - x1)) / Td), Td, t));
          return true;
        }
        const v = t - Td;
        const s = Math.min(v, COAST);
        if (once(1)) {
          play("rim");
          setLabel("none");
        }
        S = at(XH - vOut * s + (vOut * s * s) / (2 * COAST));
        S.sh = 2 * Math.exp(-v * 10) * Math.sin(v * 64);
        if (v >= COAST && once(2)) {
          setCourt("missed");
          setSay(words.missed);
        }
        if (v < COAST + 0.3) return true;
        S = { ...HOME };
        return done("missed");
      }
      if (ph === 4) {
        /* out of the net (growing as it leaves it) and home */
        const s = clamp(t);
        const x = HX - (HX - X0) * s * s * (3 - 2 * s);
        const grow = clamp(Math.abs(HX - x) / (RIM + R));
        S = {
          ...at(x),
          rl: (x - X0) / R + 0.4 * (1 - s),
          k: SENT.k + (1 - SENT.k) * grow,
          dim: 0.35 * (1 - grow),
        };
        if (t > 0.95 && once(1)) setCourt("rest");
        if (t < BACK_S) return true;
        S = { ...HOME };
        return done("ready");
      }
      return false;
    };
    const tick = (f: FrameData) => {
      const more = step(f.delta / 1000);
      paint();
      if (!more) halt();
    };
    const go = () => {
      if (!looping && ph && live.current.inView) {
        looping = true;
        frame.render(tick, true);
      }
    };
    const halt = () => {
      looping = false;
      cancelFrame(tick);
    };
    /* after a make: the hold, then back home */
    const rewind = () => {
      if (live.current.still) {
        S = { ...HOME };
        setCourt("rest");
        setLabel("none");
        done("ready");
        paint();
        fade(ball, word("rest"));
        return;
      }
      ph = 4;
      t = ev = 0;
      setLabel("none");
      go();
    };

    api.current = {
      start: (quiet) => {
        if (lock) return 0;
        const { still: calm, L: words } = live.current;
        hush = !!quiet;
        play("ball-tap");
        lock = 1;
        res = null;
        setBusy(true);
        setState("pending");
        setSay(words.sending);
        if (calm) {
          setCourt("wait");
          fade(word("wait"));
        } else {
          ph = 1;
          t = ev = 0;
          setCourt("play");
          setLabel("sending");
          go();
        }
        return ++run;
      },
      settle: (ok, id) => {
        if (id !== run || lock !== 1) return;
        const { still: calm, L: words } = live.current;
        if (!calm) {
          res = ok;
          go();
          return;
        }
        /* reduced motion: no roll, the result fades in where full motion lands */
        play(ok ? "swish" : "rim");
        S = ok ? { ...SENT } : { ...HOME };
        setCourt(ok ? "play" : "missed");
        setLabel(ok ? "sent" : "none");
        setSay(ok ? words.sent : words.missed);
        done(ok ? "sent" : "missed");
        paint();
        if (ok) fade(cover, ball);
        else fade(word("missed"));
      },
      home: () => {
        clearTimeout(hold);
        if (lock === 2) rewind();
        else if (!ph && !lock) {
          setCourt("rest");
          done("ready");
          fade(word("rest"));
        }
      },
      go,
      halt,
      tint: (on) => {
        if (on !== tinted) build();
      },
    };

    build();
    /* a theme change re-reads and repaints (a frame later, once the new style has applied) */
    const watch = new MutationObserver(later);
    watch.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", later);
    return () => {
      gone = true;
      run = -1; // a promise that settles after unmount finds no run to finish
      halt();
      clearTimeout(hold);
      watch.disconnect();
      scheme.removeEventListener("change", later);
      mq?.removeEventListener("change", later);
      api.current = null;
    };
  }, [live, setState]);

  /* off screen: no frames; back on screen, the clock carries on */
  useEffect(() => {
    if (inView) api.current?.go();
    else api.current?.halt();
  }, [inView]);
  useEffect(() => {
    api.current?.tint(accent);
  }, [accent]);

  /* the run the host's `state` lands */
  const run = useRef(0);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the prop is the trigger, never the state it moved
  useEffect(() => {
    const a = api.current;
    if (!a || !asked || asked === state) return;
    if (asked === "ready" && state !== "pending") return a.home();
    if (state !== "pending") run.current = a.start(!inGesture());
    if (asked !== "pending") a.settle(asked !== "missed", run.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the prop is the trigger, never the state it moved
  }, [asked]);

  const press = (e: MouseEvent<HTMLButtonElement>) => {
    onClick?.(e);
    /* a submit its form refuses (a required field left empty) never rolls: the browser says why */
    const f = type === "submit" && !e.currentTarget.formNoValidate && e.currentTarget.form;
    if (f && !f.noValidate && !f.checkValidity()) return;
    const a = api.current;
    const id = e.defaultPrevented || !a ? 0 : a.start();
    run.current = id;
    /* a busy or sent button never submits its form twice */
    if (!id) e.preventDefault();
    if (id && (onPress || !asked))
      Promise.resolve()
        .then(onPress)
        .then(
          (v) => v !== false,
          () => false,
        )
        .then((ok) => a?.settle(ok, id));
  };

  /* rest first, so data-mu, data-slot and the item's own aria win */
  return (
    <>
      <button
        {...rest}
        ref={root}
        type={type}
        data-mu
        data-slot="court-button"
        data-state={state}
        data-court={court}
        data-label={label}
        /* the name follows the word on show (WCAG 2.5.3): "Sent" from the swish, "Missed" from the rim-out */
        aria-label={
          state === "ready"
            ? L.send
            : label === "sent" || state === "sent"
              ? L.sent
              : court === "missed" || state === "missed"
                ? L.missed
                : L.sending
        }
        aria-busy={busy || undefined}
        aria-disabled={busy || state === "sent" || undefined}
        className={cn("court-button", className)}
        onClick={press}
      >
        <span className="cb-art" aria-hidden="true">
          <span className="cb-channel">
            <canvas className="cb-court" />
            <i className="cb-mid" />
            <span className="cb-word" data-w="rest">
              {L.send}
            </span>
            <span className="cb-word" data-w="wait">
              {L.sending}
            </span>
            <span className="cb-word" data-w="missed">
              {L.missed}
            </span>
            <span className="cb-covers">
              <span className="cb-cover">
                <span className="cb-print">
                  <span className="cb-sending">{L.sending}</span>
                  <span className="cb-sent">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M4.8 12l5.4 5.4 9-10.8" vectorEffect="non-scaling-stroke" />
                    </svg>
                    {L.sent}
                  </span>
                </span>
              </span>
            </span>
          </span>
          <canvas className="cb-hoop" />
          <canvas className="cb-hoop cb-front" />
          <span className="cb-ball">
            <i className="cb-shade" />
            <span className="cb-leather">
              <span className="cb-skin">
                <canvas className="cb-base" />
                <canvas className="cb-turn" />
                <canvas className="cb-sheen" />
                <i className="cb-depth" />
              </span>
            </span>
          </span>
        </span>
      </button>
      <span role="status" aria-live="polite" className="sr-only">
        {say}
      </span>
    </>
  );
}
