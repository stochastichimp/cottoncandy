"use client";

/* ══ Record button ═════════════════════════════════════════
   Version 2026-12-01: a display size (see the README's Changelog).
   A round key with a microphone. Press it and the key opens
   into a pill-shaped recorder: minutes and seconds either side
   of a glass lamp. While it records, a light inside the glass
   follows the voice; the seconds roll like an odometer. Press
   the lamp to stop: the light cools and a tick shows through
   the glass when the save succeeds, or warms to red behind a
   cross when it fails. Then the pill closes back into the key.

   ── THE SHAPE IS ONE SPRING, ALWAYS A PILL ──────────────
   Height and corner never change (64 tall, 32 round), so the
   shape is a pill at every frame; only its width grows, on one
   spring with no overshoot (a control never bounces, and an
   overshoot would squash the closing key into an ellipse),
   evenly from the centre. The root keeps the open width from
   the start, so the page around it never reflows. Nothing
   inside is stretched: the key's glyph and the recorder are
   pinned in place and crossfade through a small blur, the old
   one leaving first and the new one arriving once the pill is
   wide enough to hold it, so for an instant only the pill is
   moving. That is what reads as one object opening.

   ── ONE BODY, ONE MATERIAL ──────────────────────────────
   The key and the recorder are the same surface (the hardware
   body: pearl, or graphite under .dark). The key only adds a
   soft raised light, which fades as it opens. Pressed, the
   64px key gives twice the library's squeeze (a big physical
   part); the 44px lamp gives the standard one.

   ── THE LAMP: NEUTRAL GLASS, THE LIGHT INSIDE ───────────
   Three concentric circles: the well (r26, the pill's 32 less
   its 6px inset), one thin turned ring (r22, the 44px stop
   target) and the lens (r20, so the ring is 2px: thin enough
   to read as a bezel, wide enough to catch its grain). The
   glass is the same smoky grey in every state; only the light
   behind it changes. It is drawn per pixel on a canvas, so the
   dome, the ring and the window curve together:
   - Glass: an almost flat dome (its normal tilts up to 58° only
     in the outer few percent, LENS_DOME), reflecting a soft room
     by Fresnel (4% head-on, LENS_F0): the ceiling brightens
     towards the top edge, the floor darkens the bottom.
   - One sparkle: a two-pane window up and to the left, placed in
     normal space so it curves with the dome, brighter along its
     top edge. Faint by day, crisper by night.
   - The ring: turned metal whose circular grain catches the one
     light in a soft bow-tie (cos 2φ, cubed), lit a little on top
     and shaded on its outer quarter.
   - The light: one Gaussian bloom with a long, faint tail. Its
     centre runs to near-white only when it is bright, so the
     signal colour shows in the falloff, never as a painted ball;
     a thin Fresnel rim brightens in the bloom's own colour.
   - A tone curve (1 − e^−1.15c) rolls hot values off on a soft
     shoulder instead of clipping.
   The static glass is computed once per theme and density and
   kept, with the ring and the edge already in the image (no
   light reaches them); a frame only adds the light (a radial
   table) and the mark to the glass under it, a whole RGBA word
   a pixel. Away from the window the glass is the same either
   side of the vertical axis, to the bit, so an unmarked frame
   works out one side and copies it: half the pixels, the same
   image. The lens' box is read before anything is written, so
   the read never forces a layout. The loop runs only while the
   level or a state is changing, skips a frame whose light
   didn't move, and pauses off-screen.

   ── THE LIGHT FOLLOWS THE VOICE ─────────────────────────
   Recording opens the microphone (mic.ts: the voice composer's
   analyser and noise gate), so only a voice lifts the light and
   silence rests it at its glow; a `level` prop takes the mic's
   place and no mic is opened. Quick to rise, slow to fall
   (RISE/FALL per 60fps frame), so syllables flicker it and a
   pause lets it sink. No microphone, or one blocked, busy or on
   a page without HTTPS: the take and its count go on, the light
   rests, and the lamp's description and the live region say why.
   Stop, a failed save and unmount stop every track and close the
   context; off screen it is suspended. It strikes
   when the lamp arms (a 0.12s time constant, like a filament)
   and goes out over 0.2s as the pill closes. While the save
   runs it eases to a steady glow (STEADY): nothing more is
   being heard. Under reduced motion the light's strength still
   follows the voice, but its bloom keeps one width: the level
   without the travel.

   ── SAVED AND FAILED ARE THE SAME GLASS ─────────────────
   The result changes only the light: the live bloom gives way
   (0.3s, --mu-morph) to a dim, even backlight, its colour
   crosses in oklab to a pale success tint or a warm red (from
   --destructive), and the mark, engraved in the diffuser, is
   drawn on from behind (0.38s). The crossing dips in chroma
   half-way, so blue to green never flashes cyan. The tone
   outlives the phase: the lamp and its mark close with the
   colour they had.

   ── THE LIGHT LEAVES THE GLASS ──────────────────────────
   A faint ring of it falls on the well around the bezel, a
   faint spill on the pill, and a pool on the floor under the
   pill, all in the light's own colour and strength, so the
   state reads from the corner of an eye. Each is drawn once at
   its full extent and only fades: the strength is written on
   the three layers, never the root, and each is a leaf (the
   ring is its own span, not the well's ::before, so the lamp
   and the lens under the well are not restyled with it), so a
   frame restyles three elements, and their own compositor
   layers fade them without repainting a gradient or the
   floor's blur.

   ── SOUND (off unless `sound`) ──────────────────────────
   The key goes down with a tock; the lamp arms with a soft tone
   at the moment it takes presses (ARMED_MS); pressing it tocks a
   little higher, and the save answers with a chime or a low
   buzz. A stop by maxSeconds, which no one pressed, is silent. */

import "../foundation.css";
import "./record-button.css";
import { AnimatePresence, cubicBezier, LazyMotion, useInView } from "motion/react";
import * as m from "motion/react-m";
import {
  type ComponentProps,
  type CSSProperties,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { ease, swap, time, useCssVars, useLatest, useStill } from "../motion";
import { inGesture, useSound } from "../sounds";
import { type Mic, type MicState, openMic } from "./mic";

// motion's features load after the first paint, in a chunk of their own
const features = () => import("./motion-features").then((f) => f.default);

type Phase = "idle" | "recording" | "saving" | "saved" | "failed";
/** Root `data-phase`: the key, a take, its save running, then the result it holds. */
export type RecordButtonPhase = Phase;
export type { MicState as RecordButtonMic };

type Tone = "blue" | "green" | "red";

/* The pill: 64 tall and round at the ends in every frame. */
const H = 64;
const KEY_W = 64;
/* 34 digits + 14 gap + 52 well + 14 gap + 34 digits = 148, plus 34
   either side so the digits sit clear of the round ends. */
const OPEN_W = 216;
/* The display sizes: one scale for every length, set on the root as
   --record-button-scale so the CSS geometry follows it, and read here for
   the pill's width and the lens' pixels (drawn at the size, never scaled). */
const SCALE = { md: 1, lg: 1.5, xl: 2 } as const;
export type RecordButtonSize = keyof typeof SCALE;
/* Width rides one spring with no overshoot: controls never bounce. */
const GROW = { type: "spring", visualDuration: 0.42, bounce: 0 } as const;
/* The old contents leave first, in --mu-fast, ease-out (never ease-in). */
const LEAVE = swap.leave;
/* The new arrive once GROW has the pill about 190 wide, so the digits
   (148 of content) never appear under the round ends. */
const ARRIVE = { duration: 0.24, delay: 0.2, ease: ease.out } as const;
/* A digit rolling up into place. */
const ROLL = { type: "spring", visualDuration: 0.32, bounce: 0.1 } as const;
/* The lamp's level meter: quick to rise, slow to fall. */
const RISE = 0.35;
const FALL = 0.08;
/* Below this the falling level is drawn as 0. */
const LEVEL_REST = 0.002;
/* The microphone's gated level reaches 1 at 30 dB over the room, which a
   voice under a browser's auto gain passes on most syllables: it is
   rounded off on a soft knee (1 − e^−1.8g) up to 0.85, the old simulated
   voice's peak, so loud syllables still differ and never clip flat. */
const KNEE = 1.8;
const KNEE_TOP = 0.85;
/* The steady glow shown instead of the live level while the save runs. */
const STEADY = 0.35;
/* How long the result holds before the pill closes. */
const RESULT_HOLD_MS = 1500;
/* The lamp takes presses only once it has arrived (ARRIVE's delay +
   duration), so a double-tap on the key can't start and stop at once. */
const ARMED_MS = (ARRIVE.delay + ARRIVE.duration) * 1000;

/* ── the light's timing (seconds) ─────────────────────────── */
/* --mu-ease-out, for the light's own eased changes */
const EASE_OUT = cubicBezier(...ease.out);
/* it strikes on a 0.12s time constant, like a filament warming */
const LIGHT_ON = 0.12;
/* and goes out a little slower than the recorder leaves (0.15) */
const LIGHT_OFF = 0.2;
/* colour runs slower than motion: --mu-morph */
const MORPH = time.morph;
/* the mark is drawn on from behind, a beat after the colour starts */
const DRAW = 0.38;
const DRAW_DELAY = 0.05;

/* ── the lamp's geometry (CSS px) ─────────────────────────── */
/* the ring's outer edge: the 44px stop target */
const RING_R = 22;
/* the lens inside it, so the ring is a thin 2px band */
const LENS_R = 20;

/* ── the lens model (lens units: the lens radius is 1) ─────── */
/* each a const of its own, so the build folds it in where it's used */
/* the dome's normal tilts up to 58° and only near the edge (ρ^2.4):
   a nearly flat window, not a ball */
const LENS_DOME = (58 * Math.PI) / 180;
const LENS_DOME_K = 2.4;
/* Fresnel for glass: 4% head-on, rising steeply at grazing */
const LENS_F0 = 0.04;
/* exposure into the tone curve 1 − e^(−k·c) */
const LENS_EXPOSURE = 1.15;
/* one window, two panes, up-left; rounded rectangles in normal space */
const WIN_CX = -0.36;
const WIN_CY = 0.44;
const WIN_ROT = -0.42;
const WIN_HU = 0.085;
const WIN_HV = 0.13;
const WIN_GAP = 0.098;
const WIN_R = 0.045;
/* the bloom's width: tight while live and widening with the voice,
   broader as a dim backlight under the mark */
const LENS_BLOOM_LIVE = 0.22;
const LENS_BLOOM_BACK = 0.36;
const LENS_BLOOM_VOICE = 0.12;
/* a long faint tail at 2.1× the width */
const LENS_TAIL = 0.07;
const LENS_TAIL_W = 2.1;
/* the near-white centre: 0.62 of the width, full once the light reaches 1.4 */
const LENS_HOT_W = 0.62;
const LENS_HOT_AT = 1.4;
/* the rim: a thin band where the glass turns away, 0.55 of the way to white */
const LENS_RIM = 0.07;
const LENS_RIM_WHITE = 0.55;
/* the hairline seat where the glass meets the ring */
const LENS_SEAT = 0.35;
/* the light's strength: a glow at rest (0.12) that the voice swells
   (2.2·L^1.15), and a dim even backlight (0.2) under a mark */
const LENS_IDLE = 0.12;
const LENS_VOICE = 2.2;
const LENS_VOICE_K = 1.15;
const LENS_BACK = 0.2;
/* the mark: 0.045 lens units either side is 1.8px at r20, the library's
   2px status mark; a faint halo in the tint around it */
const LENS_MARK_W = 0.045;
const LENS_MARK_GAIN = 1.5;
const LENS_MARK_WHITE = 0.7;
const LENS_HALO = 0.11;
const LENS_HALO_GAIN = 0.3;
/* a tone change dips in chroma half-way, so blue → green never flashes cyan */
const LENS_DIP = 0.45;

/* The marks on the library's 24-unit icon box, drawn at 20px across the
   40px lens: the same paths the key's icons use, as polylines. */
const MARKS = {
  tick: [
    [
      [6, 12.5],
      [10, 16.5],
      [18, 7.5],
    ],
  ],
  cross: [
    [
      [7.5, 7.5],
      [16.5, 16.5],
    ],
    [
      [16.5, 7.5],
      [7.5, 16.5],
    ],
  ],
} as const;
type Mark = keyof typeof MARKS;

const VARS = [
  "--record-button-live",
  "--record-button-saved",
  "--record-button-failed",
  "--record-button-glass",
  "--record-button-sky",
  "--record-button-horizon",
  "--record-button-ground",
  "--record-button-window",
  "--record-button-window-soft",
  "--record-button-ring",
  "--record-button-ring-sheen",
  "--record-button-ring-shade",
] as const;
type Var = (typeof VARS)[number];

export type RecordButtonLabels = {
  start?: string;
  stop?: string;
  recording?: string;
  saving?: string;
  /** a function of the seconds, or a template: "Saved {s} seconds", or "Saved {time}" (m:ss) */
  saved?: string | ((s: number) => string);
  failed?: string;
  min?: string;
  sec?: string;
  /** said, and the lamp's description, when the microphone is refused */
  denied?: string;
  /** … when there is no microphone */
  noMic?: string;
  /** … when another app holds the microphone */
  busy?: string;
  /** … on a page without HTTPS, where browsers offer no microphone */
  insecure?: string;
  /** … when the microphone opened but its audio couldn't be read */
  micFailed?: string;
};

/* The root is a <div>: its other attributes, handlers and ref pass through. */
export type RecordButtonProps = Omit<ComponentProps<"div">, "children"> & {
  /** Your own input level 0..1 (e.g. from an AnalyserNode). Without it
      the button opens the microphone while it records. */
  level?: number;
  onStart?: () => void;
  /** Controlled: true starts a take, false stops it (a host's own key, a timer, a route change). */
  recording?: boolean;
  /** Called with true when a take starts and false when it stops, from a press or `maxSeconds`; never as an echo of `recording`. */
  onRecordingChange?: (recording: boolean) => void;
  /** Called with each phase it moves to: recording, saving, saved or failed, and idle when the pill closes (a
      readout, not a state a host sets: drive a take with `recording`). */
  onPhase?: (phase: RecordButtonPhase) => void;
  /** Called with the microphone's stream once it is open, to record it;
      the button stops its tracks when the take ends. */
  onStream?: (stream: MediaStream) => void;
  /** Called with the length in seconds. Return (or resolve) `false`,
      or throw, to show the failed state. */
  onStop?: (seconds: number) => unknown;
  /** Stop on its own after this many seconds. */
  maxSeconds?: number;
  labels?: RecordButtonLabels;
  /** Key, lamp and result sounds: true, or a volume 0–1. Off by default. */
  sound?: boolean | number;
  /** md (64 tall, the default), lg (96), xl (128), or a scale (1.25 is 80 tall): every length scales, and the lamp
      is drawn at the size, never scaled. */
  size?: RecordButtonSize | number;
};

/* The theme, watched here so the item follows it on any foundation: a class or
   data-theme on the item or any ancestor (a .dark section), a style on <html>, or
   the system scheme. The colours are read again into `out`, and `then` runs only
   when one really changed (a host writing a style on <html> every frame costs a read). */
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

export function RecordButton({
  level,
  onStart,
  recording,
  onRecordingChange,
  onPhase,
  onStream,
  onStop,
  maxSeconds = 600,
  labels = {},
  sound,
  size = "md",
  className,
  style,
  ref,
  ...rest
}: RecordButtonProps) {
  const k = typeof size === "number" ? (size > 0 ? size : 1) : (SCALE[size] ?? 1);
  const still = useStill();
  const sfx = useSound(sound);
  const L = {
    start: "Start recording",
    stop: "Stop recording",
    recording: "Recording",
    saving: "Saving",
    saved: (s: number) => `Saved, ${s} ${s === 1 ? "second" : "seconds"}`,
    failed: "Couldn't save the recording",
    min: "MIN",
    sec: "SEC",
    denied: "Microphone is blocked",
    noMic: "No microphone found",
    busy: "Microphone is in use",
    insecure: "Microphone needs HTTPS",
    micFailed: "Microphone didn't start",
    ...labels,
  };
  const [phase, setPhase] = useState<Phase>("idle");
  const [tone, setTone] = useState<Tone>("blue");
  const [secs, setSecs] = useState(0);
  const started = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const levelRef = useLatest(level);
  const scale = useLatest(k);
  const inView = useInView(root);
  const vars = useCssVars(root, VARS);

  /* the microphone: open while recording, unless a `level` is given;
     closing it (a stop, which a failed save follows, or unmount) stops
     every track and the context */
  const [mic, setMic] = useState<MicState>("");
  const input = useRef<Mic | null>(null);
  const external = level !== undefined;
  const streamRef = useLatest(onStream);
  useEffect(() => {
    if (phase !== "recording" || external) return;
    const m = openMic((st, s) => {
      setMic(st);
      if (s) streamRef.current?.(s);
    });
    input.current = m;
    return () => {
      input.current = null;
      m.close();
      setMic((s) => (s === "live" ? "" : s));
    };
  }, [phase, external, streamRef]);
  /* off screen the loop pauses, and the audio with it */
  // biome-ignore lint/correctness/useExhaustiveDependencies: mic is the trigger: the context exists once it is live
  useEffect(() => {
    input.current?.pause(!inView);
  }, [inView, mic]);

  /* the result holds, then the pill closes back into the key */
  useEffect(() => {
    if (phase !== "saved" && phase !== "failed") return;
    const id = setTimeout(() => setPhase("idle"), RESULT_HOLD_MS);
    return () => clearTimeout(id);
  }, [phase]);

  /* focus follows the control that replaces the pressed one, so a
     keyboard user never lands on the page: the lamp takes focus as
     soon as it mounts (it is aria-disabled, not disabled, until it
     is armed and after the stop), and the key takes it back when
     the pill closes */
  const keepFocus = useRef(false);
  /* a take the host started without a person's press is silent (FOUNDATION, Sound) */
  const heard = useRef(true);
  const lamp = useRef<HTMLButtonElement>(null);
  const key = useRef<HTMLButtonElement>(null);
  const [armed, setArmed] = useState(false);
  useEffect(() => {
    if (phase === "recording") {
      if (keepFocus.current) lamp.current?.focus();
      const id = setTimeout(
        () => {
          setArmed(true);
          if (heard.current) sfx("lamp-arm");
        },
        still ? 0 : ARMED_MS,
      );
      return () => clearTimeout(id);
    }
    if (phase === "idle" && keepFocus.current) key.current?.focus();
  }, [phase, still, sfx]);
  const inside = () => Boolean(root.current?.contains(document.activeElement));

  /* unmounted: a save that lands later plays nothing and sets nothing */
  const gone = useRef(false);
  useEffect(() => {
    gone.current = false;
    return () => {
      gone.current = true;
    };
  }, []);
  const start = (quiet?: unknown) => {
    heard.current = quiet !== true;
    if (heard.current) sfx("key");
    keepFocus.current = inside();
    setArmed(false);
    setSecs(0);
    setMic("");
    setTone("blue");
    setPhase("recording");
    /* the clock counts from the press, so a new maxSeconds mid-take keeps the count */
    started.current = performance.now();
    onStart?.();
  };
  /* byHand: the lamp was pressed; a stop at maxSeconds is silent and
     passes the length it reached (this render's secs is a second behind) */
  const stop = async (byHand = false, length = secs) => {
    keepFocus.current = inside();
    setPhase("saving");
    let ok: unknown;
    try {
      ok = await onStop?.(length);
    } catch {
      ok = false;
    }
    /* the host took the button away while it saved: no sound, no state */
    if (gone.current) return;
    setTone(ok === false ? "red" : "green");
    setPhase(ok === false ? "failed" : "saved");
    /* the buzz is longer and fuller than the chime (RMS 0.015 to 0.009 at
       volume 1), so it plays at 0.7 to sit level with it */
    if (byHand) sfx(ok === false ? "failed" : "saved", ok === false ? { volume: 0.7 } : {});
  };
  const stopRef = useLatest(stop);
  /* the host's `recording`: a change starts or stops a take */
  const drive = useLatest(() => {
    if (recording && phase !== "recording" && phase !== "saving") start(!inGesture());
    if (recording === false && phase === "recording")
      stop(false, Math.floor((performance.now() - started.current) / 1000));
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: `recording` is the trigger; the rest is read live
  useEffect(() => drive.current(), [recording, drive]);
  /* every phase is told; recording on and off too, unless the prop asked for it */
  const told = useRef(phase);
  const tell = useLatest({ onPhase, onRecordingChange, recording });
  useEffect(() => {
    const was = told.current === "recording";
    if (told.current === phase) return;
    told.current = phase;
    const { onPhase: ph, onRecordingChange: rc, recording: asked } = tell.current;
    ph?.(phase);
    const on = phase === "recording";
    if (on !== was && on !== asked) rc?.(on);
  }, [phase, tell]);
  const lampLive = phase === "recording" && armed;

  /* ── the light ─────────────────────────────────────────────
     One loop eases every part of the light (level, on, colour,
     backlight, mark) and writes it twice: into the lens canvas,
     and as numbers for the CSS layers (well ring, spill, floor).
     The strength changes every frame, so it goes on the three
     layers themselves, which only fade (each on its own compositor
     layer); the colour changes only with the state, on the root. */
  const light = useRef(newLight());
  const lens = useRef<HTMLCanvasElement | null>(null);
  const spill = useRef<HTMLSpanElement>(null);
  const caustic = useRef<HTMLSpanElement>(null);
  const floor = useRef<HTMLSpanElement>(null);
  const glassCache = useRef<Glass | null>(null);
  const kick = useRef(() => {});
  const live = useLatest({ phase, still, inView, mic });
  const toneRef = useLatest(tone);
  const armedRef = useLatest(armed);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const probe = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
    const parsed = new Map<string, V3>();
    /* any CSS colour → linear sRGB, through a 1px canvas (registered
       colours arrive resolved, so color-mix() and oklch() parse too) */
    const lin = (v: string): V3 => {
      const hit = parsed.get(v);
      if (hit) return hit;
      let out: V3 = [0.2, 0.2, 0.2];
      if (probe && v) {
        probe.canvas.width = probe.canvas.height = 1;
        probe.fillStyle = "transparent";
        probe.fillStyle = v;
        probe.fillRect(0, 0, 1, 1);
        const [r = 0, g = 0, b = 0, a = 0] = probe.getImageData(0, 0, 1, 1).data;
        if (a) out = [toLin(r / 255), toLin(g / 255), toLin(b / 255)];
      }
      parsed.set(v, out);
      return out;
    };
    const num = (v: string | undefined, d: number) => {
      const n = Number.parseFloat(v ?? "");
      return Number.isFinite(n) ? n : d;
    };
    const toneColour = (t: Tone) => {
      const v = vars.current;
      return toLab(
        lin(
          v[
            t === "green" ? "--record-button-saved" : t === "red" ? "--record-button-failed" : "--record-button-live"
          ] ?? "",
        ),
      );
    };

    let raf = 0;
    let last = 0;
    let skip = false;
    let written = "";
    let painted = "";

    const paint = (now: number) => {
      const s = light.current;
      const t = now / 1000;
      const { still: calm } = live.current;
      /* the level: the voice while recording, then a steady glow */
      const lv = s.stopAt ? (calm ? STEADY : mix(s.shown, STEADY, EASE_OUT(clamp((t - s.stopAt) / MORPH)))) : s.shown;
      const on = value(s.on, t);
      const core = value(s.core, t);
      const tick = value(s.tick, t);
      const k = value(s.tone, t);
      const dip = 1 - LENS_DIP * Math.sin(Math.PI * k);
      const lab: V3 = [mix(s.from[0], s.to[0], k), mix(s.from[1], s.to[1], k) * dip, mix(s.from[2], s.to[2], k) * dip];
      s.lab = lab;
      const tint = fromLab(lab);
      const I = on * (core * (LENS_IDLE + LENS_VOICE * lv ** LENS_VOICE_K) + (1 - core) * LENS_BACK);

      /* the lens' box is read before anything is written, so the read
         finds a clean layout instead of forcing one */
      const cv = lens.current;
      if (cv) snapCanvas(cv);

      /* the CSS layers read the same light */
      const rgb = tint.map((c) => clamp(c).toFixed(3));
      if (`${rgb}` !== written) {
        written = `${rgb}`;
        rgb.forEach((c, n) => {
          el.style.setProperty(`--record-button-tint-${"rgb"[n]}`, c);
        });
      }
      const i = I.toFixed(3);
      for (const layer of [spill.current, caustic.current, floor.current])
        if (layer && layer.style.getPropertyValue("--record-button-light") !== i)
          layer.style.setProperty("--record-button-light", i);

      if (!cv) return;
      const v = vars.current;
      const dpr = Math.min(3, window.devicePixelRatio || 1);
      const size = Math.round(2 * RING_R * scale.current * dpr);
      const theme = VARS.map((n) => v[n]).join("|");
      let glass = glassCache.current;
      if (!glass || glass.size !== size || glass.theme !== theme) {
        const c = (n: string) => lin(v[`--record-button-${n}` as Var] ?? "");
        glass = buildGlass(size, theme, {
          glass: c("glass"),
          sky: c("sky"),
          horizon: c("horizon"),
          ground: c("ground"),
          window: c("window"),
          windowSoft: num(v["--record-button-window-soft"], 0.03),
          ring: c("ring"),
          sheen: c("ring-sheen"),
          shade: num(v["--record-button-ring-shade"], 0.18),
        });
        glassCache.current = glass;
        painted = "";
      }
      if (cv.width !== size) {
        cv.width = cv.height = size; // assigning clears, so only on a real change
        painted = "";
      }
      const key = `${[size, I, ...tint, tick, on, core].map((x) => x.toFixed(4))}${s.mark}`;
      if (key === painted) return; // the light didn't move: no redraw
      painted = key;
      /* still, the bloom keeps one width: only its strength follows the voice */
      drawLens(cv, glass, { I, tint, on, core, lv: calm ? STEADY : lv, mark: s.mark, tick });
    };

    const frame = (now: number) => {
      raf = 0;
      const s = light.current;
      const { phase: ph, inView: seen, mic: heard } = live.current;
      const f = last ? Math.min(2.5, (now - last) / 16.67) : 1;
      last = now;
      /* while recording, the host's level or the live microphone through its gate
         (still too: the level is the input, not travel); nothing heard rests at 0 */
      const ext = levelRef.current;
      const hearing = ph === "recording" && (ext !== undefined || heard === "live");
      const target = !hearing
        ? 0
        : ext !== undefined
          ? clamp(ext)
          : KNEE_TOP * (1 - Math.exp(-KNEE * (input.current?.level(f) ?? 0)));
      const k = target > s.shown ? RISE : FALL;
      s.shown += (target - s.shown) * (1 - (1 - k) ** f);
      if (!target && s.shown < LEVEL_REST) s.shown = 0;
      const t = now / 1000;
      const moving = [s.on, s.core, s.tick, s.tone].some((w) => t < w.t0 + w.dur);
      /* a steady take follows the voice on every other frame: the level rises and falls
         over far more than 33ms, and it halves the cost of recording; any change of
         light (on, off, a tone) is drawn every frame */
      skip = hearing && !moving && !skip;
      if (!skip) paint(now);
      const busy =
        hearing ||
        moving ||
        (s.stopAt > 0 && t < s.stopAt + MORPH) ||
        (s.shown > 0 && s.stopAt === 0 && value(s.on, t) > 0);
      if (busy && seen && !document.hidden) raf = requestAnimationFrame(frame);
      else last = 0;
    };
    const go = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };

    /* a state change sets where each part of the light is heading */
    const steer = (ph: Phase, tn: Tone, isArmed: boolean, calm: boolean) => {
      const s = light.current;
      const t = performance.now() / 1000;
      const d = (x: number) => (calm ? 0 : x);
      if (ph === "recording") {
        if (!s.recording) {
          /* a new take: the glass is dark, so the colour snaps */
          s.recording = true;
          s.stopAt = 0;
          s.mark = null;
          set(s.core, 1);
          set(s.tick, 0);
          set(s.on, 0);
          s.from = s.to = toneColour("blue");
          set(s.tone, 1);
        }
        /* six time constants: within 0.25% of full, then it rests */
        if (isArmed && s.on.to !== 1) aim(s.on, 1, t, d(LIGHT_ON * 6), "exp");
      } else if (ph !== "idle") {
        /* saving, saved or failed: the take is over */
        s.recording = false;
        if (!s.stopAt) s.stopAt = t;
        const mark: Mark = tn === "red" ? "cross" : "tick";
        if (ph !== "saving" && s.mark !== mark) {
          s.mark = mark;
          s.from = s.lab;
          s.to = toneColour(tn);
          set(s.tone, 0);
          aim(s.tone, 1, t, d(MORPH));
          aim(s.core, 0, t, d(MORPH));
          set(s.tick, 0);
          aim(s.tick, 1, t + d(DRAW_DELAY), d(DRAW));
        }
      } else {
        s.recording = false;
        if (s.on.to !== 0) aim(s.on, 0, t, d(LIGHT_OFF));
      }
    };
    kick.current = () => {
      const { phase: ph, still: calm } = live.current;
      steer(ph, toneRef.current, armedRef.current, calm);
      if (calm) paint(performance.now());
      go();
    };
    /* paint now, so the first frame already has the glass */
    paint(performance.now());
    go();
    /* a real change of theme, or a resize, repaints a parked lamp */
    const repaint = () => {
      painted = "";
      paint(performance.now());
    };
    const offTheme = watchTheme(el, VARS, vars.current, repaint);
    window.addEventListener("resize", repaint);
    document.addEventListener("visibilitychange", go);
    return () => {
      cancelAnimationFrame(raf);
      offTheme();
      window.removeEventListener("resize", repaint);
      document.removeEventListener("visibilitychange", go);
    };
  }, [vars, live, levelRef, toneRef, armedRef, scale]);
  /* any change of state steers the light and restarts the loop */
  // biome-ignore lint/correctness/useExhaustiveDependencies: these are the triggers, read inside through refs
  useEffect(() => {
    kick.current();
  }, [phase, tone, armed, still, inView, mic, external]);

  /* the lens mounts with the recorder: paint it at once */
  const lensRef = useCallback((cv: HTMLCanvasElement | null) => {
    lens.current = cv;
    if (cv) kick.current();
  }, []);

  /* the clock: whole seconds since the press */
  useEffect(() => {
    if (phase !== "recording") return;
    const id = setInterval(() => {
      const s = Math.floor((performance.now() - started.current) / 1000);
      setSecs(s);
      if (s >= maxSeconds) stopRef.current(false, s);
    }, 200);
    return () => clearInterval(id);
  }, [phase, maxSeconds, stopRef]);

  const open = phase !== "idle";
  /* the pill's lengths land on whole pixels at any scale */
  const h = Math.round(H * k);
  const width = open ? Math.round(OPEN_W * k) : Math.round(KEY_W * k);
  const mm = String(Math.min(99, Math.floor(secs / 60))).padStart(2, "0");
  const ss = String(secs % 60).padStart(2, "0");
  const fade = (s: boolean) => (still ? { duration: 0 } : s ? ARRIVE : LEAVE);
  /* a microphone that couldn't be heard: the take goes on, and says why */
  const notice = mic && mic !== "live" ? L[mic === "missing" ? "noMic" : mic === "failed" ? "micFailed" : mic] : "";
  const status =
    phase === "recording"
      ? notice
        ? `${L.recording}. ${notice}`
        : L.recording
      : phase === "saving"
        ? L.saving
        : phase === "saved"
          ? typeof L.saved === "string"
            ? L.saved.replace("{s}", `${secs}`).replace("{time}", `${Math.floor(secs / 60)}:${ss}`)
            : L.saved(secs)
          : phase === "failed"
            ? L.failed
            : "";

  return (
    <LazyMotion features={features} strict>
      <div
        {...rest}
        ref={root}
        data-mu
        data-slot="record-button"
        data-phase={phase}
        data-tone={tone}
        data-mic={mic || undefined}
        className={cn("rec", className)}
        style={
          {
            ...style,
            "--record-button-open": `${Math.round(OPEN_W * k)}px`,
            "--record-button-scale": k,
          } as CSSProperties
        }
      >
        <m.div
          className="rec-body"
          initial={false}
          animate={still ? undefined : { width }} /* mu-ok: the one-shape pill morph grows width only */
          transition={GROW}
          style={{ height: h, borderRadius: h / 2, ...(still ? { width } : null) }}
        >
          <span className="rec-raise" aria-hidden />
          <AnimatePresence initial={false}>
            {open ? (
              <m.div
                key="recorder"
                className="rec-recorder"
                initial={still ? false : { opacity: 0, filter: "blur(4px)", scale: 0.96 }}
                animate={{ opacity: 1, filter: "blur(0px)", scale: 1, transition: fade(true) }}
                exit={{ opacity: 0, filter: "blur(4px)", scale: 0.96, transition: fade(false) }}
              >
                <span ref={spill} className="rec-spill" aria-hidden />
                <Digits value={mm} label={L.min} still={still} />
                <span className="rec-well">
                  <span ref={caustic} className="rec-caustic" aria-hidden />
                  <button
                    type="button"
                    className="rec-lamp"
                    aria-label={phase === "recording" ? L.stop : status}
                    title={(phase === "recording" && notice) || undefined}
                    ref={lamp}
                    aria-disabled={!lampLive}
                    onClick={() => {
                      if (!lampLive) return;
                      sfx("key", { pitch: 1.2, volume: 0.8 });
                      stop(true);
                    }}
                  >
                    <canvas ref={lensRef} className="rec-lens" aria-hidden />
                  </button>
                </span>
                <Digits value={ss} label={L.sec} still={still} />
              </m.div>
            ) : (
              <m.button
                key="key"
                ref={key}
                type="button"
                className="rec-key"
                aria-label={L.start}
                onClick={start}
                initial={still ? false : { opacity: 0, filter: "blur(4px)", scale: 0.9 }}
                animate={{ opacity: 1, filter: "blur(0px)", scale: 1, transition: fade(true) }}
                exit={{ opacity: 0, filter: "blur(4px)", scale: 0.9, transition: fade(false) }}
              >
                {/* its ink runs from 3 to 21.9 (the stand's round caps), so the box starts 0.45 down: the mass centres */}
                <svg viewBox="0 0.45 24 24" aria-hidden className="rec-mic">
                  <rect x="8.5" y="3" width="7" height="12" rx="3.5" />
                  <path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M9 21h6" />
                </svg>
              </m.button>
            )}
          </AnimatePresence>
        </m.div>
        <span ref={floor} className="rec-floor" aria-hidden />
        <span className="rec-sr" aria-live="polite">
          {status}
        </span>
      </div>
    </LazyMotion>
  );
}

/* Two digits over a small label; a changed digit rolls up into
   place, an unchanged one never moves. */
function Digits({ value, label, still }: { value: string; label: string; still: boolean }) {
  return (
    <span className="rec-digits" aria-hidden>
      <span className="rec-num">
        {value.split("").map((d, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a digit's place is its identity
          <span key={i} className="rec-slot">
            <AnimatePresence initial={false} mode="popLayout">
              <m.span
                key={d}
                className="rec-d"
                initial={still ? false : { y: "100%", opacity: 0 }}
                animate={{ y: "0%", opacity: 1 }}
                exit={{ y: "-100%", opacity: 0 }}
                transition={still ? { duration: 0 } : ROLL}
              >
                {d}
              </m.span>
            </AnimatePresence>
          </span>
        ))}
      </span>
      <span className="rec-unit">{label}</span>
    </span>
  );
}

/* ══ the light's state ═══════════════════════════════════════ */

type V3 = [number, number, number];
/* a value heading somewhere: eased (--mu-ease-out) or on a time constant */
type Way = { from: number; to: number; t0: number; dur: number; curve: "out" | "exp" };
type Light = {
  shown: number;
  stopAt: number;
  recording: boolean;
  mark: Mark | null;
  on: Way;
  core: Way;
  tick: Way;
  tone: Way;
  from: V3;
  to: V3;
  lab: V3;
};

const way = (v: number): Way => ({ from: v, to: v, t0: 0, dur: 0, curve: "out" });
function newLight(): Light {
  return {
    shown: 0,
    stopAt: 0,
    recording: false,
    mark: null,
    on: way(0),
    core: way(1),
    tick: way(0),
    tone: way(1),
    from: [0.6, 0, -0.2],
    to: [0.6, 0, -0.2],
    lab: [0.6, 0, -0.2],
  };
}
function value(w: Way, t: number) {
  if (w.dur <= 0 || t >= w.t0 + w.dur) return t >= w.t0 ? w.to : w.from;
  const p = clamp((t - w.t0) / w.dur);
  const e =
    w.curve === "exp" ? (1 - Math.exp((-p * w.dur) / LIGHT_ON)) / (1 - Math.exp(-w.dur / LIGHT_ON)) : EASE_OUT(p);
  return mix(w.from, w.to, e);
}
/* head for `to` from wherever it is now */
function aim(w: Way, to: number, t: number, dur: number, curve: Way["curve"] = "out") {
  w.from = value(w, Math.min(t, performance.now() / 1000));
  Object.assign(w, { to, t0: t, dur, curve });
}
function set(w: Way, v: number) {
  Object.assign(w, { from: v, to: v, t0: 0, dur: 0 });
}

/* ══ the lens ════════════════════════════════════════════════ */

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const toLin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
const toS = (c: number) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function toLab([r, g, b]: V3): V3 {
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const q = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * q,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * q,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * q,
  ];
}
function fromLab([L, A, B]: V3): V3 {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3;
  const m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3;
  const q = (L - 0.0894841775 * A - 1.291485548 * B) ** 3;
  return [
    Math.max(0, 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * q),
    Math.max(0, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * q),
    Math.max(0, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * q),
  ];
}

/* The tone curve as a table indexed by √c, fine where the glass is dark. */
const CURVE_MAX = 8;
const CURVE_N = 4096;
const CURVE = (() => {
  const t = new Uint8ClampedArray(CURVE_N + 1);
  for (let i = 0; i <= CURVE_N; i++) {
    const c = (i / CURVE_N) ** 2 * CURVE_MAX;
    t[i] = Math.round(255 * toS(1 - Math.exp(-c * LENS_EXPOSURE)));
  }
  return t;
})();
const curve = (c: number) => CURVE[Math.round(Math.sqrt(Math.min(c, CURVE_MAX) / CURVE_MAX) * CURVE_N)] ?? 255;

type Rig = {
  glass: V3;
  sky: V3;
  horizon: V3;
  ground: V3;
  window: V3;
  windowSoft: number;
  ring: V3;
  sheen: V3;
  shade: number;
};
/* The glass that never changes, per pixel: what it reflects and shows
   (base), how much of the light inside gets through (pass), and where
   each pixel sits (radius bin, lens x/y), computed once per theme. */
type Glass = {
  size: number;
  theme: string;
  px: number;
  base: Float32Array;
  pass: Float32Array;
  bin: Uint16Array;
  x: Float32Array;
  y: Float32Array;
  /* the image, made with every pixel's alpha and the pixels the light
     never reaches (the ring and the edge) */
  img: ImageData;
  /* the pixels the light reaches, and each one's mirror image across
     the vertical axis where the glass there is the same to the bit
     (all of it but the window): unmarked, the light is too, so a frame
     works out one and copies it (twin > 0), and skips the copy (−1) */
  lit: Int32Array;
  twin: Int32Array;
};
const BINS = 512;

function buildGlass(size: number, theme: string, rig: Rig): Glass {
  const n = size * size;
  const g: Glass = {
    size,
    theme,
    px: (2 * RING_R) / size / LENS_R,
    base: new Float32Array(n * 3),
    pass: new Float32Array(n),
    bin: new Uint16Array(n),
    x: new Float32Array(n),
    y: new Float32Array(n),
    img: new ImageData(size, size),
    lit: new Int32Array(0),
    twin: new Int32Array(n),
  };
  const px = g.px;
  const rB = RING_R / LENS_R;
  const cs = Math.cos(WIN_ROT);
  const sn = Math.sin(WIN_ROT);
  const rrect = (u: number, v: number) => {
    const qx = Math.abs(u) - WIN_HU + WIN_R;
    const qy = Math.abs(v) - WIN_HV + WIN_R;
    return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - WIN_R;
  };
  for (let j = 0; j < size; j++)
    for (let i = 0; i < size; i++) {
      const p = j * size + i;
      const x = (((i + 0.5) * 2 * RING_R) / size - RING_R) / LENS_R;
      const y = (((j + 0.5) * 2 * RING_R) / size - RING_R) / LENS_R;
      const rho = Math.hypot(x, y);
      if (rho > rB + px) continue;
      const a = Math.round(255 * (1 - sstep(rB - px, rB + px, rho)));
      g.img.data[p * 4 + 3] = a;
      g.x[p] = x;
      g.y[p] = y;
      /* the glass and the ring share the pixels on their seam, by
         coverage, so the seam is antialiased like the outer edge */
      const ringK = clamp((rho - 1) / px + 0.5);
      if (ringK < 1) {
        /* the dome: the reflection rolls up only near the edge */
        const th = LENS_DOME * clamp(rho) ** LENS_DOME_K;
        const s = Math.sin(th) / (rho || 1);
        const nx = x * s;
        const ny = -y * s;
        const nz = Math.cos(th);
        const F = LENS_F0 + (1 - LENS_F0) * (1 - nz) ** 4;
        /* the room: ceiling above the horizon, floor below, no hard line */
        const ry = 2 * nz * ny;
        const room = (c: number) =>
          ry > 0
            ? mix(rig.horizon[c] ?? 0, rig.sky[c] ?? 0, sstep(0, 0.9, ry))
            : mix(rig.horizon[c] ?? 0, rig.ground[c] ?? 0, sstep(0, -0.7, ry));
        /* the window, curved with the dome, brighter along its top */
        const dx = nx - WIN_CX;
        const dy = ny - WIN_CY;
        const u = dx * cs - dy * sn;
        const v = dx * sn + dy * cs;
        const soft = rig.windowSoft;
        const m = Math.max(
          1 - sstep(-soft, soft, rrect(u + WIN_GAP, v)),
          1 - sstep(-soft, soft, rrect(u - WIN_GAP, v)),
        );
        const win = m * mix(0.12, 1, sstep(-WIN_HV, WIN_HV, v));
        const seat = (1 - LENS_SEAT * sstep(0.975, 1, rho)) * (1 - ringK);
        for (let c = 0; c < 3; c++)
          g.base[p * 3 + c] = (F * room(c) + (1 - F) * (rig.glass[c] ?? 0) + win * (rig.window[c] ?? 0)) * seat;
        g.pass[p] = (1 - F) * seat;
        g.bin[p] = Math.min(BINS - 1, Math.round(clamp(rho) * (BINS - 1)));
      }
      if (ringK > 0) {
        /* the ring: turned grain in a bow-tie, lit on top, shaded outside */
        const u = clamp((rho - 1) / (rB - 1));
        const phi = Math.atan2(y, x);
        const aniso = (0.5 + 0.5 * Math.cos(2 * (phi + Math.PI * 0.75))) ** 3;
        const bevel = 1 - 0.24 * (u - 0.5) * Math.sin(phi);
        const fall = 1 - rig.shade * sstep(0.75, 1, u);
        for (let c = 0; c < 3; c++)
          g.base[p * 3 + c] =
            (g.base[p * 3 + c] ?? 0) + ((rig.ring[c] ?? 0) + (rig.sheen[c] ?? 0) * aniso) * bevel * fall * ringK;
      }
      if (a && !g.pass[p]) for (let c = 0; c < 3; c++) g.img.data[p * 4 + c] = curve(g.base[p * 3 + c] ?? 0);
    }
  g.lit = Int32Array.from(g.pass.keys()).filter((p) => (g.pass[p] ?? 0) > 0);
  for (const p of g.lit) {
    const q = p + size - 1 - 2 * (p % size);
    if (
      q > p &&
      g.pass[q] === g.pass[p] &&
      g.bin[q] === g.bin[p] &&
      [0, 1, 2].every((c) => g.base[q * 3 + c] === g.base[p * 3 + c])
    ) {
      g.twin[p] = q;
      g.twin[q] = -1;
    }
  }
  return g;
}

/* distance from (x, y) to the first `p` (0..1) of a mark's length */
function markDist(mark: Mark, x: number, y: number, p: number) {
  const segs = SEGS[mark];
  let left = (segs.at(-1)?.end ?? 0) * p;
  let d = 9;
  for (const s of segs) {
    if (left <= 0) break;
    const q = clamp((x - s.ax) * s.ux + (y - s.ay) * s.uy, 0, Math.min(left, s.len));
    left -= s.len;
    d = Math.min(d, Math.hypot(x - s.ax - s.ux * q, y - s.ay - s.uy * q));
  }
  return d;
}
/* each mark as segments in lens units, in the order a pen draws them */
type Seg = { ax: number; ay: number; ux: number; uy: number; len: number; end: number };
const SEGS = Object.fromEntries(
  Object.entries(MARKS).map(([name, strokes]) => {
    const out: Seg[] = [];
    let end = 0;
    for (const s of strokes as readonly (readonly (readonly number[])[])[])
      for (let i = 1; i < s.length; i++) {
        const [ax = 0, ay = 0] = s[i - 1] ?? [];
        const [bx = 0, by = 0] = s[i] ?? [];
        const len = Math.hypot(bx - ax, by - ay) / 24;
        end += len;
        out.push({
          ax: (ax - 12) / 24,
          ay: (ay - 12) / 24,
          ux: (bx - ax) / 24 / len,
          uy: (by - ay) / 24 / len,
          len,
          end,
        });
      }
    return [name, out];
  }),
) as Record<Mark, Seg[]>;

type Shot = { I: number; tint: V3; on: number; core: number; lv: number; mark: Mark | null; tick: number };
const profile = new Float32Array(BINS * 3);

function drawLens(cv: HTMLCanvasElement, g: Glass, st: Shot) {
  const ctx = cv.getContext("2d");
  if (!ctx) return;
  const { I, tint, on, core, lv } = st;
  /* the light along the radius: bloom, tail, white-hot centre, rim */
  const sig = mix(LENS_BLOOM_BACK, LENS_BLOOM_LIVE, core) + LENS_BLOOM_VOICE * lv * core;
  const hot = clamp(I / LENS_HOT_AT);
  for (let b = 0; b < BINS; b++) {
    const rho = b / (BINS - 1);
    const em = I * (Math.exp(-((rho / sig) ** 2)) + LENS_TAIL * Math.exp(-((rho / (LENS_TAIL_W * sig)) ** 2)));
    const white = hot * Math.exp(-((rho / (LENS_HOT_W * sig)) ** 2));
    const rim = I * LENS_RIM * sstep(0.9, 0.975, rho) * (1 - sstep(0.975, 1, rho));
    for (let c = 0; c < 3; c++) {
      const t = tint[c] ?? 0;
      profile[b * 3 + c] = em * mix(t, 1, white) + rim * mix(t, 1, LENS_RIM_WHITE);
    }
  }
  /* A frame visits only the glass the light reaches (all of it opaque),
     one 32-bit RGBA word a pixel, little-endian as every browser is. */
  const { img, lit, twin, pass, bin, base } = g;
  const px = new Uint32Array(img.data.buffer);
  const mark = on > 0 && st.tick > 0 ? st.mark : null;
  const edge = LENS_MARK_W + 1.6 * g.px;
  for (const p of lit) {
    const tw = mark ? 0 : (twin[p] ?? 0);
    if (tw < 0) continue;
    let stroke = 0;
    let halo = 0;
    if (mark) {
      const td = markDist(mark, g.x[p] ?? 0, g.y[p] ?? 0, st.tick);
      stroke = (1 - sstep(LENS_MARK_W, edge, td)) * LENS_MARK_GAIN * on;
      halo = Math.exp(-((td / LENS_HALO) ** 2)) * LENS_HALO_GAIN * on;
    }
    const w = pass[p] ?? 0;
    const b = (bin[p] ?? 0) * 3;
    let v = 255 << 24;
    for (let c = 0; c < 3; c++) {
      let light = profile[b + c] ?? 0;
      if (mark) {
        const t = tint[c] ?? 0;
        light = light + stroke * mix(t, 1, LENS_MARK_WHITE) + halo * t;
      }
      v |= curve((base[p * 3 + c] ?? 0) + w * light) << (8 * c);
    }
    px[p] = v;
    if (tw) px[tw] = v;
  }
  ctx.putImageData(img, 0, 0);
}

/* keep the lens on whole device pixels wherever the page puts it */
function snapCanvas(cv: HTMLCanvasElement) {
  const box = cv.parentElement;
  if (!box) return;
  const r = box.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  const t = `translate(${(Math.round(r.left * dpr) - r.left * dpr) / dpr}px, ${(Math.round(r.top * dpr) - r.top * dpr) / dpr}px)`;
  if (cv.style.transform !== t) cv.style.transform = t;
}
