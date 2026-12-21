"use client";

/* ══ Daylight switch ═══════════════════════════════════════
   Version 2026-11-28: wired to the host (see the README's Changelog).
   A light/dark switch drawn as one body in a glass well. The
   switch turns the light, not a picture: the moon's terminator
   sweeps across the same sphere until it overexposes into the
   sun. By night, fine stars, now and then a star's glint or a
   shooting star; by day, three soft clouds lit by that sun.

   ── EVERYTHING READS ONE NUMBER ─────────────────────────
   The knob's x is a motion value; p = x / travel (0 night … 1
   day). The canvases repaint from p's change events, in motion's
   own render step (the one that moves the knob), so they never
   trail it by a frame; a drag re-renders nothing and a still
   switch paints nothing. p is not mirrored into a CSS variable on
   the root any more: nothing reads it, and a variable written on
   the root every frame restyles the whole item (about 30 ms a
   second of the run at 4×).

   ── ONE VALUE, TWO WRITERS ──────────────────────────────
   A drag writes x directly; anything else (a click, a key, the
   end of a drag) hands x to one no-bounce spring that starts
   from x's own velocity. So a flick keeps its speed, and a
   second press mid-run turns the knob round without a dead stop.
   A drag decides under the finger: the state flips as the knob
   crosses the middle (with a 2px hysteresis, so a trembling
   finger can't flicker the page's theme). A cancel (a scroll
   took over, Escape) puts the state back to where it started.

   ── ONE SPHERE, ONE TURNING LIGHT ───────────────────────
   The body is shaded per device pixel: the light swings from
   112° off the view axis (a thin cool crescent; the rest lit
   faintly by earthshine) to 6° (full face, warm, pushed past
   white so the tone shoulder blooms it). The maria fade as it
   overexposes. All maths is in linear light; one soft shoulder
   from 0.72 maps it to the screen.

   ── WHAT IS PAINTED WHEN ────────────────────────────────
   Per-pixel work can't run every frame at full cost, so the
   scene is four canvases and two CSS shadows, each painted only
   when it changes:
   · sky: smooth, so a 2N×N grid (N ≤ 32) the browser scales up;
     while it moves, on half that grid (a quarter of the work).
   · the body: normals, maria and coverage are baked once per
     size and density; a repaint is a dot product and two tables.
     Inside the body the sky's distance-to-sun terms are 0, so
     the sky behind it is one column, not a lookup per pixel.
     While it moves it is painted at 2/3 of the density and
     scaled (0.44 of the work, hidden by the motion; half the
     density softened the limb visibly mid-drag); at rest, or
     150ms into a held drag, at full density.
   · stars: drawn once per theme into a sprite (16, seeded; 4
     brighter at 2 device px so they read at 64px), stamped
     with the sparkle, faded by the canvas's opacity.
   · clouds: lit once per size, density and theme (when the page is idle, or
     first needed: it is the costly bake), faded by opacity and
     drifted by a compositor translate: no main thread at all
     while they drift.
   · the well's shadows (contact shadow under the body, shadow
     under the upper rim) are CSS: black at the alpha that is a
     multiply in linear light; the contact one rides the knob's
     transform, and only their strength is set per paint.
   Colours are read at mount and on a theme change, never per
   frame (a getComputedStyle per frame forces a style recalc).

   ── ONE SPARKLE AT A TIME ───────────────────────────────
   Only at rest, on screen and with motion allowed: by night a
   star glints every 7.3s, and a shooting star crosses every 6–9s
   (seeded), skipped when its flight would meet a glint; by day
   the clouds drift. A press, a drag or travel stops them at once.
   Reduced motion is the still lit scene: no glint, no meteor, no
   drift, and the knob jumps.

   ── WHY IT IS NOT A CONTROL HEIGHT ──────────────────────
   Controls in a row sit at --mu-control-sm|md|lg. This one is an
   illustrated object: a lit sphere, stars and clouds need about
   56px of sky to read, so it keeps its own default and is placed
   on its own, like a picture. Below 100px the clouds drop their
   fine tufts. `size` is rounded to a whole px; the inset rounds
   too, so the pill, knob and travel land on whole pixels at any
   size, odd ones included (45 → inset 4, knob 37), and the knob
   stays concentric with the track's ends.

   ── SOUND (off unless `sound`) ──────────────────────────
   The switch clicks where the state flips: on the press, or
   under the finger as a drag crosses the middle. Day and night
   are two cuts of one click, night a little darker. */

import "../foundation.css";
import "./daylight-switch.css";
import {
  animate,
  cancelFrame,
  domAnimation,
  frame,
  LazyMotion,
  type MotionValue,
  useMotionValue,
  useSpring,
  useTransform,
  useVelocity,
} from "motion/react";
import * as m from "motion/react-m";
import { type ComponentProps, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useCssVars, useStill } from "../motion";
import { useSound } from "../sounds";

/* The sky needs room for a body, stars and clouds, so the switch
   is drawn at 2:1 and defaults to 56px tall; every other size
   below is a fraction of the height. */
const DEFAULT_SIZE = 56;
const INSET_K = 0.09;

/* The crossing is a spring with no bounce: a sunrise doesn't
   overshoot, and a control never jitters. 0.55s is slow enough
   to see the dusk band pass and quick enough to feel like a
   switch; being a spring it starts at once and keeps a drag's
   release velocity. */
const CROSS = { type: "spring", visualDuration: 0.55, bounce: 0 } as const;
/* px the pointer must travel before a press becomes a drag */
const DRAG_SLOP = 3;
/* px past the middle before a drag flips the state */
const FLIP_HYST = 2;
/* Press squeezes the knob to --mu-press-scale (read live, so it is
   1 under reduced motion). Critically damped (ζ ≈ 1.0), so it
   never overshoots, and ω ≈ 39/s lands it within about the
   --mu-press 100ms. */
const PRESS_SPRING = { type: "spring", stiffness: 1500, damping: 78 } as const;
/* The release is slower than the press (POLISH, Press: 180–220ms):
   the same knob, so the same mass (1) and still critically damped
   (ζ ≈ 1.0), on a softer spring, ω ≈ 24/s, 95% back in about 200ms. */
const RELEASE_SPRING = { type: "spring", stiffness: 560, damping: 47 } as const;
const PRESS_FALLBACK = 0.97;
/* Smooths the speed the stretch reads. Overdamped and quick, so
   the knob is round again within a few frames of stopping. */
const SPEED_FOLLOW = { stiffness: 900, damping: 60, mass: 0.5 } as const;
/* The crossing peaks at about ω/e ≈ 3.5 travels per second; the
   stretch reaches its cap there. Area is kept (scaleY = 1 / scaleX). */
const PEAK_SPEED = 3.5;
const STRETCH_MAX = 0.06;

/* The sky grid's rows at most: the sky and shade are smooth, and
   32 rows put 3 samples inside the sun's 0.1-height bloom. */
const GRID = 32;
/* Sunlight on a cloud is brighter than white paper: the lit domes
   go past white and the tone shoulder rolls them off. */
const CLOUD_SUN = 1.44;
/* The clouds come round again every 2.2 widths of height (the
   strip holds two copies that far apart; CSS drifts it at 1.8%
   of the height a second, so a lap is 122s). */
const LAP = 2.2;
/* the clouds sit in the left 1.1 heights of the strip */
const CLOUD_W = 1.1;
/* Sparkles, in seconds from the moment night comes to rest: a
   glint every 7.3s from 0.8s; a shooting star from 2s, then
   every 6–9s, living 0.6s. A glint lasts ±0.45s, so a meteor
   whose middle is within 0.8s of one is skipped. */
const GLINT_EVERY = 7.3;
const GLINT_AT = 0.8;
const GLINT_HALF = 0.45;
const METEOR_AT = 2;
const METEOR_LIFE = 0.6;
const METEOR_CLEAR = 0.8;
/* a held drag gets its full-density body this long after it stops */
const SETTLE_MS = 150;
/* how long after mount the clouds are baked, if it isn't day yet */
const CLOUD_BAKE_MS = 900;

/* The scene's colours, in this order (see daylight-switch.css). */
const NAMES = [
  "night",
  "night-low",
  "zenith",
  "horizon",
  "haze",
  "dusk",
  "dusk-low",
  "moon",
  "sun",
  "earthshine",
  "bloom",
  "halo",
  "star",
  "cloud",
  "cloud-shade",
  "cloud-base",
  "cloud-fill",
] as const;
const VARS = NAMES.map((n) => `--daylight-switch-${n}`);

type RGB = [number, number, number];
type Four<T> = [T, T, T, T];
/* the colours, in NAMES order */
type Each<T> = { -readonly [K in keyof T]: RGB };
type Pal = Each<typeof NAMES>;
/* the three channels, as literal indices */
const CH = [0, 1, 2] as const;

/* ── maths ─────────────────────────────────────────────── */
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ss = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const hash = (n: number) => {
  let x = (n * 374761393) ^ 0x9e3779b9;
  x = Math.imul(x ^ (x >>> 13), 1274126177);
  x ^= x >>> 16;
  return (x >>> 0) / 4294967296;
};
const vnoise = (x: number, y: number, s: number) => {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const h = (i: number, j: number) => hash((xi + i) * 7919 + (yi + j) * 104729 + s * 15485863);
  const u = xf * xf * (3 - 2 * xf);
  return mix(mix(h(0, 0), h(1, 0), u), mix(h(0, 1), h(1, 1), u), yf * yf * (3 - 2 * yf));
};
const fbm = (x: number, y: number, s: number) =>
  0.55 * vnoise(x, y, s) + 0.3 * vnoise(x * 2.1, y * 2.1, s + 1) + 0.15 * vnoise(x * 4.3, y * 4.3, s + 2);
/* soft shoulder from 0.72 up */
const tone = (x: number) => (x < 0.72 ? x : 0.72 + 0.28 * (1 - Math.exp(-(x - 0.72) / 0.28)));
const enc = (x: number) => Math.round(255 * clamp(x) ** (1 / 2.2));
/* linear light → sRGB byte, as tables indexed by √x × 1024 (fine
   steps in the shadows, where the eye sees them): plain, and through
   the tone shoulder */
const LUT = [new Uint8Array(2048), new Uint8Array(2048)] as const;
for (let i = 0; i < 2048; i++) {
  const x = (i / 1024) ** 2;
  LUT[0][i] = enc(x);
  LUT[1][i] = enc(tone(x));
}
const byte = (x: number, toned: 0 | 1) => LUT[toned][Math.min(2047, (Math.sqrt(Math.max(x, 0)) * 1024) | 0)] ?? 0;

/* the body's diffuse light and its smoothstep, by n·l (−1…1) */
const DIF = new Float32Array(1024);
const DIFS = new Float32Array(1024);
for (let i = 0; i < 1024; i++) {
  const n = i / 511.5 - 1;
  DIF[i] = n > -0.1 ? ((n + 0.1) / 1.1) ** 0.75 : 0;
  DIFS[i] = ss(0, 0.6, DIF[i] ?? 0);
}

/* ── the stars ── 16, seeded, in track units (x/H 0…2, y/H 0…1),
   evenly spread and clear of the moon. The first four are brighter
   and 2 device px square; STARS[0] is the one that glints. */
const STARS: { x: number; y: number; b: number }[] = [];
for (let k = 0; STARS.length < 16 && k < 400; k++) {
  const x = 0.86 + 1.02 * hash(k * 3 + 11);
  const y = 0.14 + 0.72 * hash(k * 3 + 12);
  if (STARS.some((s) => Math.hypot(s.x - x, s.y - y) < 0.13)) continue;
  STARS.push({ x, y, b: STARS.length < 4 ? 0.85 + 0.15 * hash(k + 90) : 0.3 + 0.45 * hash(k + 91) });
}

/* ── the clouds ── 3 cumulus: puffs [x, y, r] over a flat base,
   broken up by noise, left of where the sun parks. */
const CLOUDS = [
  {
    base: 0.6,
    puffs: [
      [0.2, 0.52, 0.09],
      [0.32, 0.43, 0.135],
      [0.46, 0.47, 0.11],
      [0.57, 0.53, 0.07],
    ],
  },
  {
    base: 0.82,
    puffs: [
      [0.74, 0.75, 0.055],
      [0.82, 0.7, 0.075],
      [0.91, 0.75, 0.05],
    ],
  },
  {
    base: 0.29,
    puffs: [
      [0.655, 0.258, 0.032],
      [0.71, 0.232, 0.042],
      [0.762, 0.252, 0.032],
    ],
  },
];
/* the base of the cloud the last lookup landed in */
let cloudBase = 1;
function density(X: number, Y: number, fine: number) {
  /* warp the domain a little, so no puff keeps a perfect circle */
  const wx = X + 0.035 * (vnoise(X * 7, Y * 7, 41) - 0.5);
  const wy = Y + 0.03 * (vnoise(X * 7, Y * 7, 43) - 0.5);
  let best = -1;
  for (const c of CLOUDS) {
    let v = -1;
    for (const [px = 0, py = 0, r = 1] of c.puffs) {
      const dx = (wx - px) / 1.25; // puffs wider than tall
      const dy = wy - py;
      v = Math.max(v, 1 - (dx * dx + dy * dy) / (r * r));
    }
    v -= ss(c.base - 0.03, c.base + 0.02, Y) * 1.2; // the flat base
    if (v > best) {
      best = v;
      cloudBase = c.base;
    }
  }
  if (best < -0.7) return 0;
  const billow = fbm(X * 9, Y * 9, 31) - 0.5;
  const detail = (vnoise(X * 22, Y * 22, 37) - 0.5) * fine;
  return ss(-0.08, 0.75, best + 0.75 * billow + 0.3 * detail);
}

/* ── one moment of light, from p ── */
type Light = { dayT: number; dusk: number; sunT: number; sx: number };
const light = (p: number): Light => ({
  dayT: ss(0.18, 0.92, p),
  dusk: Math.exp(-(((p - 0.5) / 0.15) ** 2)),
  sunT: ss(0.5, 1, p),
  sx: 0.5 + p, // the body's centre, in track units (it travels one height)
});

/* The sky at height Y (track units), `edge` past the body's rim,
   linear, into out[o…o+2]: night deep blue-black; day pale near the
   sun and deeper away; a warm dusk band low in the middle of the
   run; a faint halo round the moon and the sun's bloom. Inside the
   body edge is 0, so the sky behind it varies by row alone. */
function sky(P: Pal, f: Light, Y: number, edge: number, out: Float32Array, o: number) {
  const [night, nightLow, zenith, horizon, haze, dusk, duskLow, , , , bloom, halo] = P;
  const a = ss(0.1, 1.05, Y);
  const b = ss(0.2, 1.1, Y) * 0.55;
  const c = Math.exp(-edge / 0.34) * 0.6;
  const d = ss(0.42, 1.08, Y) * 0.75;
  const hz = Math.exp(-edge / 0.1);
  for (const i of CH) {
    const s = mix(mix(night[i], nightLow[i], a), mix(mix(zenith[i], horizon[i], b), haze[i], c), f.dayT);
    out[o + i] =
      mix(s, mix(dusk[i], duskLow[i], d), f.dusk * 0.8) +
      halo[i] * 0.035 * hz * (1 - f.dayT) +
      bloom[i] * f.sunT * 0.32 * hz;
  }
}

/* ── canvas helpers ── */
/* A colour read from the CSS, as the canvas wants it. Light a is
   added to the night sky (about 0.1 in sRGB); the alpha that lands
   the same pixel over it is ((0.1^2.2 + a)^(1/2.2) − 0.1) / 0.9. */
const tint = (c: RGB, a: number) =>
  `rgb(${c.map((v) => byte(v, 0)).join(" ")} / ${(clamp(0.0063 + a) ** (1 / 2.2) - 0.1) / 0.9})`; // mu-ok: from --daylight-switch-star
/* a line from (x, y) along (dx, dy), its light falling off as fall(s) */
function streak(
  g: CanvasRenderingContext2D,
  c: RGB,
  x: number,
  y: number,
  dx: number,
  dy: number,
  len: number,
  w: number,
  amp: number,
  fall: (s: number) => number,
) {
  const gr = g.createLinearGradient(x, y, x + dx * len, y + dy * len);
  for (let k = 0; k <= 4; k++) gr.addColorStop(k / 4, tint(c, amp * fall(k / 4)));
  g.strokeStyle = gr;
  g.lineWidth = w;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x + dx * len, y + dy * len);
  g.stroke();
}
/* a soft dot whose light falls off as exp(−r / k) */
function dot(g: CanvasRenderingContext2D, c: RGB, x: number, y: number, k: number, amp: number) {
  const gr = g.createRadialGradient(x, y, 0, x, y, 5 * k);
  for (let i = 0; i <= 4; i++) gr.addColorStop(i / 4, tint(c, i < 4 ? amp * Math.exp(-5 * (i / 4)) : 0));
  g.fillStyle = gr;
  g.fillRect(x - 5 * k, y - 5 * k, 10 * k, 10 * k);
}

/* the meteor in flight at tau (0…1 of its life): head, heading, tail.
   Its life left is clamped at 0: on a whole-millisecond clock a frame can
   land exactly on the end, where t − start over the life rounds to just
   above 1, and a negative number to the power 2.2 is NaN (a NaN
   gradient throws) */
function meteor(k: number, tau: number) {
  const a = ((-28 - 14 * hash(k + 601)) * Math.PI) / 180; // heading down and left
  const dx = -Math.cos(a);
  const dy = -Math.sin(a);
  const left = Math.max(0, 1 - tau);
  const u = 1 - left ** 2.2; // fast, then slows as it dies
  const env = Math.min(1, tau / 0.12) * left ** 1.3; // flares in, fades out
  return {
    x: 1.55 + 0.25 * hash(k + 701) + dx * 0.62 * u,
    y: 0.12 + 0.12 * hash(k + 801) + dy * 0.62 * u,
    dx,
    dy,
    tail: 0.34 * env + 0.06, // shortens as it dies
    env,
  };
}
type Meteor = ReturnType<typeof meteor>;

type Grip = {
  id: number;
  /** pointer x at the press, in the switch's px */
  at0: number;
  /** pointer-to-knob offset, taken when the press becomes a drag */
  grab: number | null;
  moved: boolean;
  /** the state when the press began, restored on cancel */
  was: boolean;
  /** the side the drag has decided on so far */
  side: boolean;
};

/* The root is the switch's own <button>: its other attributes, handlers
   and ref pass through. Motion owns the animation and drag events. */
type Native = Omit<
  ComponentProps<"button">,
  "children" | "type" | "role" | "defaultChecked" | "onAnimationStart" | "onDrag" | "onDragStart" | "onDragEnd"
>;

export type DaylightSwitchProps = Native & {
  /** true = day (light), false = night (dark). */
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (day: boolean) => void;
  /** Height in px; the switch is twice as wide. */
  size?: number;
  /** Accessible name, read by screen readers. */
  label?: string;
  disabled?: boolean;
  /** Click as it flips: true, or a volume 0–1. Off by default. */
  sound?: boolean | number;
};

export function DaylightSwitch({
  checked,
  defaultChecked = false,
  onCheckedChange,
  size = DEFAULT_SIZE,
  label = "Daylight",
  disabled = false,
  sound,
  className,
  style,
  ref,
  onClick,
  onKeyDown,
  onPointerDown,
  onPointerMove,
  onPointerUp,
  onPointerCancel,
  ...rest
}: DaylightSwitchProps) {
  const still = useStill();
  const sfx = useSound(sound);
  const [inner, setInner] = useState(defaultChecked);
  const day = checked ?? inner;
  /* only ever called from a press, a key or a drag */
  const set = (next: boolean) => {
    sfx(next ? "switch-on" : "switch-off");
    if (checked === undefined) setInner(next);
    onCheckedChange?.(next);
  };

  const H = Math.round(size);
  const W = H * 2;
  const inset = Math.round(H * INSET_K);
  const knob = H - inset * 2;
  const travel = W - knob - inset * 2;
  /* the contact shadow's reach: the body's radius and a tenth of the height */
  const reach = knob / 2 + H * 0.1;
  /* hover leans the knob toward the other side by a third of the inset */
  const lean = Math.max(1, Math.round(inset / 3));

  const root = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLButtonElement, []);
  const vars = useCssVars(root, VARS);
  const x = useMotionValue(day ? travel : 0);
  const grip = useRef<Grip | null>(null);
  /* a pointer press is handled by the pointer events; its click is swallowed */
  const pointerSeq = useRef(false);
  /* while held, Escape anywhere cancels (Safari doesn't focus a pressed button) */
  const unEsc = useRef(() => {});
  useEffect(() => () => unEsc.current(), []);
  const [held, setHeld] = useState(false);
  const [dragging, setDragging] = useState(false);
  /* bumped when a drag ends, so the knob settles even if the state didn't change */
  const [settleTick, setSettleTick] = useState(0);
  /* true while the spring runs: the ambient loops wait for rest */
  const [moving, setMoving] = useState(false);
  /* the night canvas's painter, for the sparkle loop */
  const sparkle = useRef<(g: number, met: Meteor | null) => void>(null);

  useEffect(() => {
    void settleTick;
    if (dragging) return;
    const to = day ? travel : 0;
    /* already there (the mount, or a drag let go at the end): no run, so the ambient loops start at once */
    if (still || (x.get() === to && !x.getVelocity())) {
      x.set(to);
      return;
    }
    animate(x, to, { ...CROSS, velocity: x.getVelocity() });
    return () => x.stop();
  }, [day, dragging, still, travel, x, settleTick]);

  useEffect(() => {
    /* read after the event, once the value has let go of a stopped run */
    const sync = () => queueMicrotask(() => setMoving(x.isAnimating()));
    const offs = (["animationStart", "animationComplete", "animationCancel"] as const).map((e) => x.on(e, sync));
    return () => {
      for (const off of offs) off();
    };
  }, [x]);

  /* Every ambient loop only runs on screen. */
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setAwake(Boolean(e?.isIntersecting)));
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const ambient = !still && awake && !moving && !dragging && !held ? (day ? "day" : "night") : undefined;

  const p = useTransform(x, (v) => clamp(v / travel));
  const speed = useSpring(useVelocity(x), SPEED_FOLLOW);
  const press = useMotionValue(1);
  useEffect(() => {
    let to = 1;
    if (held && !still && root.current) {
      const token = Number.parseFloat(getComputedStyle(root.current).getPropertyValue("--mu-press-scale"));
      to = Number.isFinite(token) ? token : PRESS_FALLBACK;
    }
    /* retargets the running squeeze from where it is and how fast it moves */
    if (still) press.set(to);
    else animate(press, to, held ? PRESS_SPRING : RELEASE_SPRING);
  }, [held, still, press]);
  const long = useTransform(speed, (v) =>
    still ? 1 : 1 + Math.min(STRETCH_MAX, (Math.abs(v) / (travel * PEAK_SPEED)) * STRETCH_MAX),
  );
  const scaleX = useTransform([long, press], ([l, k]: number[]) => (l ?? 1) * (k ?? 1));
  const scaleY = useTransform([long, press], ([l, k]: number[]) => (k ?? 1) / (l ?? 1));

  useScene(root, vars, p, sparkle, H, knob);

  /* ── the sparkles: one at a time, only at rest by night ── */
  useEffect(() => {
    if (ambient !== "night") return;
    const t0 = performance.now();
    let mk = 0; // the meteor in line
    let mt = METEOR_AT; // and when it starts
    let raf = 0;
    let tm = 0;
    const draw = (g: number, m: Meteor | null) => sparkle.current?.(g, m);
    const glintNear = (t: number) => GLINT_AT + GLINT_EVERY * Math.max(0, Math.round((t - GLINT_AT) / GLINT_EVERY));
    const tick = () => {
      const t = (performance.now() - t0) / 1000;
      /* passed, or would meet a glint: the next one */
      while (mt + METEOR_LIFE < t || Math.abs(glintNear(mt + METEOR_LIFE / 2) - mt - METEOR_LIFE / 2) < METEOR_CLEAR) {
        mk++;
        mt += 6 + 3 * hash(mk + 501);
      }
      const gc = GLINT_AT + GLINT_EVERY * Math.max(0, Math.ceil((t - GLINT_HALF - GLINT_AT) / GLINT_EVERY));
      const gOn = t >= gc - GLINT_HALF;
      const mOn = t >= mt;
      draw(gOn ? Math.exp(-(((t - gc) / 0.17) ** 2)) : 0, mOn ? meteor(mk, (t - mt) / METEOR_LIFE) : null);
      if (gOn || mOn) raf = requestAnimationFrame(tick);
      else tm = window.setTimeout(tick, (Math.min(gc - GLINT_HALF, mt) - t) * 1000 + 1); // +1ms: wake just past the start
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(tm);
      draw(0, null);
    };
  }, [ambient]);

  /* Pointer x in the switch's own px, undoing any CSS scale on the host. */
  const local = (clientX: number) => {
    const el = root.current;
    if (!el) return 0;
    const b = el.getBoundingClientRect();
    return ((clientX - b.left) * el.offsetWidth) / (b.width || 1) - inset;
  };

  const release = (id: number) => {
    try {
      root.current?.releasePointerCapture(id);
    } catch {
      /* never captured */
    }
  };

  const down = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerDown?.(e);
    if (disabled || e.button !== 0) return;
    pointerSeq.current = true;
    const g: Grip = { id: e.pointerId, at0: local(e.clientX), grab: null, moved: false, was: day, side: day };
    grip.current = g;
    setHeld(true);
    const esc = (k: KeyboardEvent) => k.key === "Escape" && grip.current === g && cancel(g);
    unEsc.current();
    window.addEventListener("keydown", esc);
    unEsc.current = () => window.removeEventListener("keydown", esc);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* not a live pointer; the drag still works without capture */
    }
  };
  const move = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerMove?.(e);
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    const at = local(e.clientX);
    if (!g.moved) {
      if (Math.abs(at - g.at0) <= DRAG_SLOP) return;
      /* now it is a drag: catch the knob where it IS, mid-run or not */
      g.moved = true;
      x.stop();
      g.grab = at - x.get();
      setDragging(true);
    }
    const next = Math.min(travel, Math.max(0, at - (g.grab ?? 0)));
    x.set(next);
    /* decide under the finger */
    const flip = g.side ? next < travel / 2 - FLIP_HYST : next > travel / 2 + FLIP_HYST;
    if (flip) {
      g.side = !g.side;
      set(g.side);
    }
  };
  const end = (g: Grip) => {
    grip.current = null;
    unEsc.current();
    release(g.id);
    setHeld(false);
    if (g.moved) {
      setDragging(false);
      setSettleTick((t) => t + 1);
    }
  };
  const up = (e: React.PointerEvent<HTMLButtonElement>) => {
    onPointerUp?.(e);
    const g = grip.current;
    if (!g || g.id !== e.pointerId) return;
    end(g);
    /* a drag already decided on the way; a press that didn't travel is a click */
    if (!g.moved) set(!day);
  };
  const cancel = (g: Grip) => {
    end(g);
    if (g.side !== g.was) set(g.was);
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <m.button
        {...rest}
        ref={root}
        type="button"
        role="switch"
        aria-checked={day}
        aria-label={label}
        disabled={disabled}
        data-mu
        data-slot="daylight-switch"
        data-ambient={ambient}
        data-drag={dragging || undefined}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={(e) => {
          onPointerCancel?.(e);
          const g = grip.current;
          pointerSeq.current = false; /* no click follows a cancel */
          if (g && g.id === e.pointerId) cancel(g);
        }}
        onKeyDown={onKeyDown}
        onClick={(e) => {
          onClick?.(e);
          /* Pointer presses were handled in `up`; a keyboard click has detail 0. */
          if (pointerSeq.current && e.detail !== 0) {
            pointerSeq.current = false;
            return;
          }
          set(!day);
        }}
        style={
          {
            ...style,
            width: W,
            height: H,
            "--daylight-switch-lean": `${lean}px`,
            "--daylight-switch-h": `${H}px`,
          } as never
        }
        className={cn(
          "daylight relative shrink-0 touch-pan-y select-none rounded-full outline-ring focus-visible:outline-2 focus-visible:outline-offset-(--mu-focus-offset) disabled:opacity-50",
          className,
        )}
      >
        <span aria-hidden className="daylight-well">
          {/* the sky is smooth, so it is painted on a 32-row grid (GRID) and shown scaled up */}
          <canvas data-optical="pixel" />
          <canvas />
          <span className="daylight-drift">
            <canvas />
          </span>
          {/* the well's shadows: one under the body, riding with it; one under the upper rim */}
          <m.span
            className="daylight-contact"
            style={{ left: inset + knob / 2 - reach, top: H * 0.555 - reach, width: reach * 2, height: reach * 2, x }}
          />
          <span className="daylight-rim" />
        </span>
        <m.span
          aria-hidden
          data-slot="daylight-switch-knob"
          className="daylight-knob"
          style={{ left: inset, top: inset, width: knob, height: knob, x, scaleX, scaleY }}
        >
          {/* at rest the knob sits one inset from every near edge; the soft contact shadow under it is a
              pool of shade, not a surface it sits in, and on hover it leans toward the far end */}
          <canvas data-optical="inset" />
        </m.span>
        <span aria-hidden className="daylight-glass" />
      </m.button>
    </LazyMotion>
  );
}

/* the theme, watched here so it works on any foundation: a class or
   data-theme on the item or any ancestor (a .dark section), a style on
   <html>, or the system scheme. The colours are read again into `out`,
   and `then` runs only when one really changed */
function watchTheme(el: Element, names: readonly string[], out: Record<string, string>, then: () => void) {
  let was: string | null = null;
  const read = () => {
    const cs = getComputedStyle(el);
    for (const n of names) out[n] = cs.getPropertyValue(n).trim();
    const now = names.map((n) => out[n]).join("|");
    if (was !== null && now !== was) then();
    was = now;
  };
  read();
  const mo = new MutationObserver(read);
  const html = document.documentElement;
  for (let e: Element | null = el; e; e = e.parentElement)
    mo.observe(e, {
      attributes: true,
      attributeFilter: e === html ? ["class", "data-theme", "style"] : ["class", "data-theme"],
    });
  const scheme = matchMedia("(prefers-color-scheme: dark)");
  scheme.addEventListener("change", read);
  return () => {
    mo.disconnect();
    scheme.removeEventListener("change", read);
  };
}

/* ══ the painter ═══════════════════════════════════════════
   Bakes what only changes with size, density or theme, and
   repaints the moving parts from p, at most once a frame.
   Budget exception (owner-approved 27 Nov, FOUNDATION Budgets): while
   the knob moves this costs about 89 ms/s for a drag and 70 for a run
   at 4x CPU, over the 60 an active control may take. Painting the
   moon's body at a lower density would meet it but softens its lit
   edge, so the body stays crisp; only the sky drops to half its grid.
   Do not cut further without the owner. */
function useScene(
  root: React.RefObject<HTMLButtonElement | null>,
  vars: React.RefObject<Record<string, string>>,
  p: MotionValue<number>,
  sparkle: React.RefObject<((g: number, met: Meteor | null) => void) | null>,
  H: number,
  knob: number,
) {
  /* the screen's density: a zoom, or a move to a denser screen, paints again sharp */
  const [dpr, setDpr] = useState(() => (typeof window === "undefined" ? 1 : window.devicePixelRatio || 1));
  useEffect(() => {
    let mq: MediaQueryList | null = null;
    const arm = () => {
      const d = window.devicePixelRatio || 1;
      setDpr(d);
      mq = matchMedia(`(resolution: ${d}dppx)`);
      mq.addEventListener("change", arm, { once: true });
    };
    arm();
    return () => mq?.removeEventListener("change", arm);
  }, []);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const cvs = [...el.querySelectorAll("canvas")] as Four<HTMLCanvasElement>;
    const [skyC, nightC, cloudC, bodyC] = cvs;
    const [skyG, nightG, cloudG, bodyG] = cvs.map((c) => c.getContext("2d")) as Four<CanvasRenderingContext2D>;
    /* the well's two shadows are CSS; only their strength is set here */
    const [contact, rimShade] = el.querySelectorAll<HTMLElement>(".daylight-contact, .daylight-rim");
    const D = Math.min(3, dpr);
    const N = Math.min(H, GRID);
    const kr = knob / 2 / H; // the body's radius, in track units
    const size = (c: HTMLCanvasElement, w: number, h: number, cw = w / D, ch = h / D) => {
      c.width = w;
      c.height = h;
      c.style.width = `${cw}px`;
      c.style.height = `${ch}px`;
    };
    size(skyC, 2 * N, N, 2 * H, H);
    /* a 1px probe that reads any CSS colour back as sRGB bytes */
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    if (probe) probe.canvas.width = probe.canvas.height = 1;
    const sw = Math.round(2 * H * D);
    const sh = Math.round(H * D);
    size(nightC, sw, sh);
    const lap = Math.round(LAP * H * D);
    const cw = Math.round(CLOUD_W * H * D);
    size(cloudC, lap + cw, sh);
    const drift = cloudC.parentElement as HTMLElement;
    drift.style.width = `${(2 * lap) / D}px`;
    drift.style.left = `${-lap / D}px`;
    const B = Math.round(knob * D);
    size(bodyC, B, B, knob, knob);
    /* while it moves, the body is painted at 2/3 of the density (never
       under one pixel per CSS px) and scaled up: motion hides it, and
       it is 0.44 of the work; at rest at full density */
    const low = document.createElement("canvas");
    const lowG = low.getContext("2d") as CanvasRenderingContext2D;
    low.width = low.height = Math.max(Math.round((B * 2) / 3), Math.min(B, knob));

    const lin = new Float32Array(3);
    /* the sky's grid (n rows), with the glass's faint sheen in the upper
       third, which never moves: the full one, and half of it for a run */
    const grid = (n: number) => {
      const sheen = new Float32Array(2 * n * n);
      for (let j = 0, q = 0; j < n; j++)
        for (let i = 0; i < 2 * n; i++, q++) {
          const X = (i + 0.5) / n;
          sheen[q] = 0.017 * Math.exp(-((((j + 0.5) / n - 0.22) / 0.07) ** 2)) * ss(0.04, 0.3, Math.min(X, 2 - X) / 2);
        }
      return { n, sheen, img: skyG.createImageData(2 * n, n) };
    };
    const skies = [grid(N), grid(Math.max(4, N >> 1))] as const;

    /* the body's geometry, once: normal, the maria and fine texture
       (as the albedo they take away), the dark limb's rim light, the
       sun's limb darkening, coverage */
    const bake = (B: number) => {
      const geo = new Float32Array(B * B * 7);
      for (let j = 0, q = 0; j < B; j++)
        for (let i = 0; i < B; i++, q += 7) {
          const ex = ((i + 0.5) / B) * 2 - 1;
          const ey = ((j + 0.5) / B) * 2 - 1;
          const r2 = ex * ex + ey * ey;
          const nz = Math.sqrt(Math.max(0, 1 - r2));
          const u = Math.atan2(ex, nz);
          const v = Math.asin(clamp(-ey, -1, 1));
          geo.set(
            [
              ex,
              -ey,
              nz,
              0.24 * ss(0.5, 0.66, fbm(u * 1.5 + 3.1, v * 1.7 + 1.3, 7)) - 0.05 * (vnoise(u * 9, v * 9, 3) - 0.5),
              (1 - nz) ** 3 * 0.1,
              0.8 + 0.2 * Math.sqrt(nz),
              clamp((1 - Math.sqrt(r2)) * (B / 2) + 0.5),
            ],
            q,
          );
        }
      return { B, geo, img: bodyG.createImageData(B, B), row: new Float32Array(B * 3) };
    };
    const full = bake(B);
    let lowBody: ReturnType<typeof bake> | null = null; // the moving one, baked when idle
    const moved = () => {
      lowBody ??= bake(low.width);
      return lowBody;
    };

    let key = "";
    let P = [] as unknown as Pal;
    let clouds = false;
    let met: Meteor | null = null;
    let glint = 0;

    /* the star field, drawn once per theme, then stamped */
    const field = document.createElement("canvas");
    field.width = sw;
    field.height = sh;
    const stars = () => {
      const g = field.getContext("2d") as CanvasRenderingContext2D;
      g.clearRect(0, 0, sw, sh);
      for (const [k, s] of STARS.entries()) {
        g.fillStyle = tint(P[12], s.b);
        const z = k < 4 ? 2 : 1;
        g.fillRect(Math.round(s.x * H * D), Math.round(s.y * H * D), z, z);
      }
    };
    /* the stars, and whichever sparkle is on */
    const night = () => {
      const star = P[12];
      nightG.setTransform(1, 0, 0, 1, 0, 0);
      nightG.clearRect(0, 0, sw, sh);
      nightG.drawImage(field, 0, 0);
      nightG.setTransform(D, 0, 0, D, 0, 0);
      const s0 = STARS[0];
      if (glint > 0.001 && s0) {
        /* a cross of two hair-thin arms and a small core */
        const gx = (Math.round(s0.x * H * D) + 1) / D;
        const gy = (Math.round(s0.y * H * D) + 1) / D;
        const arm = 0.11 * H * glint * 0.35;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ])
          streak(nightG, star, gx, gy, dx ?? 0, dy ?? 0, 6 * arm, 2 / D, glint * 0.9, (s) => Math.exp(-6 * s));
        dot(nightG, star, gx, gy, 0.025 * H, glint * 0.35);
      }
      if (met) {
        const big = H >= 100;
        const hx = met.x * H;
        const hy = met.y * H;
        streak(
          nightG,
          star,
          hx,
          hy,
          -met.dx,
          -met.dy,
          met.tail * H,
          big ? 1 : 0.8,
          met.env * 0.95,
          (s) => (1 - s) ** 1.8,
        );
        dot(nightG, star, hx, hy, big ? 1.1 : 0.8, met.env * 0.8);
      }
    };
    sparkle.current = (g, m) => {
      glint = g;
      met = m;
      night();
    };

    /* the clouds, lit once by the sun where it parks: three taps
       towards it give each dome its light; the edge facing it is
       a warm rim; the flat base is cool, darker and takes the sky */
    const cloudBake = () => {
      clouds = true;
      const [, , , , , , , , , , , , , cloud, shade, base, fill] = P;
      const f = light(1);
      const fine = H >= 100 ? 1 : 0.4; // small sizes drop the fine tufts
      const img = cloudG.createImageData(cw, sh);
      const d = img.data;
      const s = new Float32Array(3);
      const at = (X: number, Y: number) => density(X, Y, fine);
      for (let j = 0, o = 0; j < sh; j++)
        for (let i = 0; i < cw; i++, o += 4) {
          const X = (i + 0.5) / (H * D);
          const Y = (j + 0.5) / (H * D);
          const dens = at(X, Y);
          if (dens <= 0.001) continue;
          const under = ss(cloudBase - 0.1, cloudBase - 0.01, Y) * 0.6;
          sky(P, f, Y, Math.max(0, Math.hypot(X - f.sx, Y - 0.5) - kr), s, 0);
          const ux = f.sx - X;
          const uy = 0.5 - Y;
          const ul = Math.hypot(ux, uy) || 1;
          const tx = ux / ul;
          const ty = uy / ul;
          const d1 = at(X + tx * 0.012, Y + ty * 0.012);
          const od = d1 + 0.6 * at(X + tx * 0.03, Y + ty * 0.03) + 0.3 * at(X + tx * 0.06, Y + ty * 0.06);
          const T = Math.exp(-2.2 * od); // sunlight let through
          const rim = clamp((dens - d1) * 3.5) * Math.exp(-0.8 * od);
          for (const c of CH) {
            const sun = cloud[c] * CLOUD_SUN;
            const lit = sun * (0.3 + 0.7 * T) * mix(shade[c], 1, T) + mix(fill[c], s[c] ?? 0, 0.2) + sun * 0.55 * rim;
            d[o + c] = byte(mix(tone(lit), tone(mix(base[c], s[c] ?? 0, 0.35)), under), 0);
          }
          d[o + 3] = Math.round(255 * (1 - Math.exp(-dens * 7))); // opaque body, translucent fringes
        }
      cloudG.clearRect(0, 0, lap + cw, sh);
      cloudG.putImageData(img, 0, 0);
      cloudG.drawImage(cloudC, 0, 0, cw, sh, lap, 0, cw, sh);
    };

    /* the colours, as watchTheme read them (or the element's); read at
       mount and on a real theme change, never per frame */
    const read = () => {
      const cs = getComputedStyle(el);
      const v = VARS.map((n) => vars.current[n] || cs.getPropertyValue(n).trim());
      if (v.join() === key) return false;
      key = v.join();
      /* any CSS colour (oklch, color-mix, an alpha…): filled into the probe
         and read back as sRGB, then into linear light */
      P = v.map((c) => {
        if (!probe) return [0, 0, 0];
        probe.fillStyle = "transparent";
        probe.fillStyle = c;
        probe.clearRect(0, 0, 1, 1);
        probe.fillRect(0, 0, 1, 1);
        const px = probe.getImageData(0, 0, 1, 1).data;
        return CH.map((i) => ((px[i] ?? 0) / 255) ** 2.2);
      }) as unknown as Pal;
      clouds = false;
      stars();
      night();
      return true;
    };
    let settle = 0;
    const paint = (rest = false) => {
      const [, , , , , , , moon, sun, earth, , halo] = P;
      const pv = clamp(p.get());
      const f = light(pv);
      const { dayT, sunT, sx } = f;
      /* mid-run or mid-drag: the light grid and density, and the full ones once it holds still */
      const moving = !rest && pv > 0 && pv < 1;
      clearTimeout(settle);
      if (moving) settle = window.setTimeout(() => paint(true), SETTLE_MS);

      /* the sky, on the grid, with the glass's sheen */
      const { n, sheen, img: skyImg } = skies[+moving] as (typeof skies)[0];
      if (skyC.height !== n) {
        skyC.width = 2 * n;
        skyC.height = n;
      }
      const sd = skyImg.data;
      const glow = mix(0.15, 1, dayT);
      for (let j = 0, q = 0; j < n; j++) {
        const Y = (j + 0.5) / n;
        for (let i = 0; i < 2 * n; i++, q++) {
          sky(P, f, Y, Math.max(0, Math.hypot((i + 0.5) / n - sx, Y - 0.5) - kr), lin, 0);
          const sh = glow * (sheen[q] ?? 0);
          sd[q * 4] = byte((lin[0] ?? 0) + sh, 0);
          sd[q * 4 + 1] = byte((lin[1] ?? 0) + sh, 0);
          sd[q * 4 + 2] = byte((lin[2] ?? 0) + sh, 0);
          sd[q * 4 + 3] = 255;
        }
      }
      skyG.putImageData(skyImg, 0, 0);
      /* the well: the contact shadow goes as the sun comes up; the rim's
         shadow lifts to about half by day (0.5 → 0.28 in linear light) */
      if (contact) contact.style.opacity = String(1 - sunT);
      if (rimShade) rimShade.style.opacity = String(mix(1, 0.515, dayT));

      /* the body: one sphere, one light turning from 112° to 6° */
      const th = (mix(112, 6, pv) * Math.PI) / 180;
      const ll = Math.hypot(Math.sin(th), 0.2, Math.cos(th));
      const L0 = Math.sin(th) / ll;
      const L1 = 0.2 / ll;
      const L2 = Math.cos(th) / ll;
      const warm = ss(0.3, 1, pv);
      const E = mix(1.32, 1.75, ss(0.42, 1, pv)); // exposure: the sun is pushed past white
      const lc = CH.map((c) => mix(moon[c], sun[c], warm) * E) as RGB;
      const tex = mix(1, 0.12, ss(0.35, 0.95, pv));
      const scat = mix(0.06, 1, dayT);
      const { B, geo, img, row } = moving ? moved() : full;
      for (let j = 0; j < B; j++) sky(P, f, 0.5 + ((j + 0.5) / B - 0.5) * 2 * kr, 0, row, j * 3);
      const [l0, l1, l2] = lc;
      const ek = (1 - dayT) * 0.55;
      const [e0, e1, e2] = earth.map((e) => e * ek) as RGB;
      const hk = 1 - dayT;
      const [h0, h1, h2] = halo.map((h) => h * hk) as RGB;
      const bd = img.data;
      for (let q = 0, g = 0; q < bd.length; q += 4, g += 7) {
        const cov = geo[g + 6] ?? 0;
        bd[q + 3] = cov * 255;
        if (cov <= 0) continue;
        const alb = 0.84 - (geo[g + 3] ?? 0) * tex;
        const n = (((geo[g] ?? 0) * L0 + (geo[g + 1] ?? 0) * L1 + (geo[g + 2] ?? 0) * L2 + 1) * 511.5) | 0;
        const k = (DIF[n] ?? 0) * alb * (1 + ((geo[g + 5] ?? 1) - 1) * sunT);
        const rim = geo[g + 4] ?? 0;
        const sc = scat * (1 - 0.75 * (DIFS[n] ?? 0) * sunT); // the sky in front of the body
        const s = ((q / 4 / B) | 0) * 3;
        const r = l0 * k + e0 * alb + h0 * rim + (row[s] ?? 0) * sc;
        const gr = l1 * k + e1 * alb + h1 * rim + (row[s + 1] ?? 0) * sc;
        const b = l2 * k + e2 * alb + h2 * rim + (row[s + 2] ?? 0) * sc;
        const lum = 0.3 * r + 0.59 * gr + 0.11 * b;
        const wk = lum > 1.1 ? ss(1.1, 2.6, lum) * 0.3 : 0; // the brightest light bleaches to white
        bd[q] = byte(r + (lum - r) * wk, 1);
        bd[q + 1] = byte(gr + (lum - gr) * wk, 1);
        bd[q + 2] = byte(b + (lum - b) * wk, 1);
      }
      if (moving) {
        lowG.putImageData(img, 0, 0);
        bodyG.clearRect(0, 0, full.B, full.B);
        bodyG.drawImage(low, 0, 0, full.B, full.B);
      } else bodyG.putImageData(img, 0, 0);

      /* stars fade as light arrives; clouds wait for real day, over a wide range so they never pop */
      const cloudA = ss(0.55, 0.95, pv);
      if (cloudA > 0 && !clouds) cloudBake();
      nightC.style.opacity = String(1 - ss(0.06, 0.4, pv));
      drift.style.opacity = String(cloudA);
    };

    /* in motion's render step, the one that moves the knob: the
       canvases land in the same frame as the knob, never one behind
       (a repeat call in one frame is one paint) */
    const go = () => paint();
    const queue = () => frame.render(go);
    /* a theme change repaints only if a colour really changed */
    const theme = () => {
      if (read()) paint();
    };
    /* the colours are read into vars first, so the first paint has them */
    const unwatch = watchTheme(el, VARS, vars.current, theme);
    theme();
    const off = p.on("change", queue);
    /* the cloud bake is the costly one: do it when the page is idle, before it is needed */
    const ahead = () => {
      if (!clouds) cloudBake();
      moved();
    };
    /* (Safari has no idle callback: a timer stands in) */
    const idle = "requestIdleCallback" in window;
    const later = idle ? requestIdleCallback(ahead, { timeout: 2000 }) : window.setTimeout(ahead, CLOUD_BAKE_MS);
    return () => {
      off();
      cancelFrame(go);
      clearTimeout(settle);
      if (idle) cancelIdleCallback(later);
      else clearTimeout(later);
      unwatch();
      sparkle.current = null;
    };
  }, [root, vars, p, sparkle, H, knob, dpr]);
}
