"use client";

/* ══ cottoncandy sound ═════════════════════════════════════
   Installed once, at components/mu/sounds.ts, next to motion.ts.
   Blocks import it by relative path (`from "../sounds"`). Same
   contract as motion.ts: names are append-only.

   ── SILENT UNLESS ASKED ─────────────────────────────────
   Every block takes `sound` (off by default: true, or a volume
   0–1) and plays only from a person's own press, release or key,
   or what that press set going (a scan they started, a wind they
   started). Never on hover, on mount, or because a prop changed.
   `setMuted(true)` silences every block at once and fades out
   anything still sounding; the host decides whether to keep it.

   ── MADE, NOT SAMPLED ───────────────────────────────────
   No files and no dependencies: each sound is a few voices made
   on the spot with the Web Audio API. A voice is an oscillator,
   or noise through a filter, under an envelope that starts at
   0.0001 and ramps exponentially both ways, so nothing ever
   clicks. One AudioContext is shared, made on the first sound
   after the visitor's first gesture (never before), and resumed
   if the browser suspended it.

   ── ONE FAMILY ──────────────────────────────────────────
   Mechanical parts (switches, keys) are short noise
   transients over a low body thump that falls in pitch, the way a
   real part rings its housing. Tones are soft sines and triangles
   on one key (D: D5 587Hz, A5 880Hz, D6 1175Hz), so any two that
   meet are consonant. The failed buzz is two low, rounded pulses,
   never a square wave. A transient's peak is 0.05 at volume 1
   (−26 dBFS, measured from render()); a sustained sound sits
   lower, about 0.035, because a held tone reads louder than a tap.
   Most last under 250ms; the motor, sweep and chimes ring a little
   longer, and the tape wind runs until it is stopped. */

import { useCallback, useLayoutEffect, useRef } from "react";

/* ── the palette ───────────────────────────────────────── */

type Voice = {
  /** an oscillator's wave, or white noise through `filter` */
  src: "sine" | "triangle" | "noise";
  /** Hz: the oscillator's pitch, or the noise filter's centre */
  f: number;
  /** glides (exponentially) to this Hz over `glide` seconds */
  to?: number;
  glide?: number;
  /** the noise filter (default bandpass) and its Q */
  filter?: "lowpass" | "bandpass" | "highpass";
  q?: number;
  /** a gentle lowpass on an oscillator, Hz */
  lp?: number;
  /** seconds after the start */
  at?: number;
  attack: number;
  hold?: number;
  decay: number;
  /** relative peak; the sound's trim scales the sum to its target */
  gain: number;
  /** in a loop: holds after the attack until the sound is stopped */
  sustain?: boolean;
  /** a slow wobble of the pitch: [Hz, depth as a share of f] */
  wobble?: readonly [number, number];
};

type Def = {
  voices: readonly Voice[];
  /** scales the voices so the measured peak lands on target (0.05, or 0.035 held) */
  trim: number;
  /** each live press is retuned by up to ± this share, so a key never sounds stamped */
  vary?: number;
  /** runs until stopped (the tape wind) */
  loop?: boolean;
  /** fade on stop, s */
  release?: number;
  /** on stop the pitch falls to this share, like a motor running down */
  drop?: number;
};

/* Mechanical parts vary by ±3%; tones never, so they stay in tune. */
const VARY = 0.03;

const SOUNDS = {
  /* Daylight switch, to day: a bright contact snap, a tick on top,
     and the housing's thump; the contact bounces once, 16ms on. */
  "switch-on": {
    trim: 0.0442,
    vary: VARY,
    voices: [
      { src: "noise", f: 3400, q: 1.6, attack: 0.0015, decay: 0.035, gain: 3 },
      { src: "noise", f: 6800, q: 2.5, attack: 0.001, decay: 0.012, gain: 1.2 },
      { src: "sine", f: 180, to: 110, glide: 0.04, attack: 0.002, decay: 0.06, gain: 0.3 },
      { src: "noise", f: 3800, q: 2, at: 0.016, attack: 0.001, decay: 0.02, gain: 0.9 },
    ],
  },
  /* To night: the same switch a few semitones darker, a slower bounce. */
  "switch-off": {
    trim: 0.0519,
    vary: VARY,
    voices: [
      { src: "noise", f: 2600, q: 1.4, attack: 0.0015, decay: 0.04, gain: 3 },
      { src: "noise", f: 5200, q: 2.5, attack: 0.001, decay: 0.012, gain: 1 },
      { src: "sine", f: 150, to: 90, glide: 0.045, attack: 0.002, decay: 0.07, gain: 0.32 },
      { src: "noise", f: 2900, q: 2, at: 0.019, attack: 0.001, decay: 0.022, gain: 0.9 },
    ],
  },
  /* A round key going down: a soft tock (hollow sine falling) under
     a muted click, and a low body. Record button, vinyl mute. */
  key: {
    trim: 0.059,
    vary: VARY,
    voices: [
      { src: "noise", f: 1500, q: 1.1, attack: 0.0015, decay: 0.028, gain: 2.2 },
      { src: "sine", f: 300, to: 190, glide: 0.03, attack: 0.002, decay: 0.06, gain: 0.5 },
      { src: "sine", f: 110, to: 80, glide: 0.05, attack: 0.003, decay: 0.07, gain: 0.2 },
    ],
  },
  /* Vinyl, the platter coming up to speed: a motor tone rising a
     fifth with the air it moves, over the record's own 0.8s spin-up. */
  "spin-up": {
    trim: 0.0328,
    release: 0.12,
    voices: [
      { src: "triangle", f: 110, to: 185, glide: 0.75, lp: 800, attack: 0.18, hold: 0.45, decay: 0.3, gain: 0.55 },
      { src: "sine", f: 220, to: 370, glide: 0.75, attack: 0.2, hold: 0.4, decay: 0.3, gain: 0.3 },
      { src: "noise", f: 400, to: 1200, glide: 0.8, q: 1.8, attack: 0.25, hold: 0.35, decay: 0.3, gain: 1.4 },
    ],
  },
  /* Vinyl, pause: the stylus lifts (a tick) and the motor runs down. */
  "spin-down": {
    trim: 0.0362,
    release: 0.1,
    voices: [
      { src: "noise", f: 4600, q: 2, attack: 0.001, decay: 0.008, gain: 1 },
      { src: "triangle", f: 185, to: 110, glide: 0.6, lp: 800, attack: 0.02, decay: 0.6, gain: 0.5 },
      { src: "sine", f: 370, to: 220, glide: 0.6, attack: 0.02, decay: 0.5, gain: 0.25 },
      { src: "noise", f: 1200, to: 400, glide: 0.5, q: 1.8, attack: 0.02, decay: 0.5, gain: 1.2 },
    ],
  },
  /* Vinyl, next: the arm lifts, the bezel turns two detents, and the
     cover swishes past. */
  skip: {
    trim: 0.0855,
    vary: VARY,
    voices: [
      { src: "noise", f: 4400, q: 2.5, attack: 0.001, decay: 0.01, gain: 1.5 },
      { src: "noise", f: 2400, q: 1.8, at: 0.05, attack: 0.001, decay: 0.014, gain: 1.8 },
      { src: "sine", f: 160, to: 110, glide: 0.04, at: 0.05, attack: 0.002, decay: 0.05, gain: 0.2 },
      { src: "noise", f: 2200, q: 1.8, at: 0.095, attack: 0.001, decay: 0.014, gain: 1.4 },
      { src: "noise", f: 1800, to: 700, glide: 0.16, q: 1.1, at: 0.02, attack: 0.03, decay: 0.16, gain: 0.6 },
    ],
  },
  /* Scanner, a read pass: the carriage engages (a tick), its motor
     hums up, and the lamp's light sweeps up the spectrum as the head
     travels. */
  "scan-sweep": {
    trim: 0.0404,
    release: 0.12,
    voices: [
      { src: "noise", f: 3000, q: 1.5, attack: 0.001, decay: 0.012, gain: 1 },
      { src: "triangle", f: 130, to: 175, glide: 0.3, lp: 600, attack: 0.06, hold: 0.2, decay: 0.35, gain: 0.3 },
      { src: "noise", f: 600, to: 2600, glide: 0.55, q: 2.8, attack: 0.12, hold: 0.15, decay: 0.35, gain: 2 },
    ],
  },
  /* Scanner, complete: A5 then D6, a fourth up to the home note,
     each with a faint octave for shine and a D5 under the second. */
  "scan-done": {
    trim: 0.0486,
    voices: [
      { src: "sine", f: 880, attack: 0.012, decay: 0.38, gain: 0.7 },
      { src: "sine", f: 1760, attack: 0.01, decay: 0.12, gain: 0.12 },
      { src: "sine", f: 1174.66, at: 0.085, attack: 0.012, decay: 0.5, gain: 0.8 },
      { src: "sine", f: 2349.32, at: 0.085, attack: 0.01, decay: 0.14, gain: 0.1 },
      { src: "triangle", f: 587.33, at: 0.085, attack: 0.014, decay: 0.4, gain: 0.15 },
    ],
  },
  /* Tape, a transport key: a heavy clunk (felt thunk, a snap, the
     body) and the latch catching 28ms later. */
  transport: {
    trim: 0.0693,
    vary: VARY,
    voices: [
      { src: "noise", f: 900, filter: "lowpass", q: 0.7, attack: 0.002, decay: 0.05, gain: 1.6 },
      { src: "noise", f: 2200, q: 1.2, attack: 0.001, decay: 0.022, gain: 2 },
      { src: "sine", f: 120, to: 62, glide: 0.06, attack: 0.003, decay: 0.08, gain: 0.45 },
      { src: "noise", f: 4200, q: 2, at: 0.028, attack: 0.001, decay: 0.016, gain: 1 },
    ],
  },
  /* Tape, record: two keys going down together, a light catch and
     then the heavy one, ka-chunk. */
  "record-arm": {
    trim: 0.0488,
    vary: VARY,
    voices: [
      { src: "noise", f: 1800, q: 1.2, attack: 0.001, decay: 0.02, gain: 1.8 },
      { src: "sine", f: 140, to: 80, glide: 0.04, attack: 0.002, decay: 0.06, gain: 0.3 },
      { src: "noise", f: 1000, filter: "lowpass", q: 0.7, at: 0.045, attack: 0.002, decay: 0.05, gain: 1.5 },
      { src: "noise", f: 2600, q: 1.2, at: 0.045, attack: 0.001, decay: 0.025, gain: 2 },
      { src: "sine", f: 105, to: 55, glide: 0.07, at: 0.045, attack: 0.003, decay: 0.1, gain: 0.5 },
    ],
  },
  /* Tape, fast wind: the capstan motor whirring up (and running down
     on stop) under the hiss of tape rushing past the heads. */
  wind: {
    trim: 0.0282,
    loop: true,
    release: 0.14,
    drop: 0.7,
    voices: [
      {
        src: "triangle",
        f: 150,
        to: 240,
        glide: 0.25,
        lp: 900,
        attack: 0.08,
        decay: 0.1,
        gain: 0.55,
        sustain: true,
        wobble: [9, 0.012],
      },
      { src: "sine", f: 300, to: 480, glide: 0.25, attack: 0.1, decay: 0.1, gain: 0.2, sustain: true },
      {
        src: "noise",
        f: 2400,
        to: 3400,
        glide: 0.25,
        q: 1.1,
        attack: 0.1,
        decay: 0.1,
        gain: 0.8,
        sustain: true,
        wobble: [6, 0.03],
      },
    ],
  },
  /* Record button, the lamp arming: a soft bloom of power, D5 with
     its fifth and a low D3 hum underneath. */
  "lamp-arm": {
    trim: 0.0637,
    voices: [
      { src: "sine", f: 587.33, attack: 0.015, decay: 0.26, gain: 0.6 },
      { src: "sine", f: 880, attack: 0.018, decay: 0.18, gain: 0.22 },
      { src: "triangle", f: 146.83, lp: 600, attack: 0.014, decay: 0.14, gain: 0.3 },
    ],
  },
  /* Record button, saved: D5 then A5, rounded triangles, a fifth up. */
  saved: {
    trim: 0.0587,
    voices: [
      { src: "triangle", f: 587.33, lp: 2400, attack: 0.012, decay: 0.3, gain: 0.7 },
      { src: "triangle", f: 880, lp: 3000, at: 0.075, attack: 0.012, decay: 0.42, gain: 0.75 },
      { src: "sine", f: 1174.66, at: 0.075, attack: 0.012, decay: 0.22, gain: 0.15 },
    ],
  },
  /* Record button, failed: two low rounded pulses stepping down
     (G3, F3, each with its octave below), short and never harsh. */
  failed: {
    trim: 0.0393,
    voices: [
      { src: "triangle", f: 196, lp: 900, attack: 0.012, hold: 0.05, decay: 0.1, gain: 0.8 },
      { src: "sine", f: 98, attack: 0.012, hold: 0.05, decay: 0.1, gain: 0.45 },
      { src: "triangle", f: 174.61, lp: 900, at: 0.12, attack: 0.012, hold: 0.05, decay: 0.12, gain: 0.75 },
      { src: "sine", f: 87.31, at: 0.12, attack: 0.012, hold: 0.05, decay: 0.12, gain: 0.4 },
    ],
  },
  /* Voice composer, listening: A4 lifting to D5 with a breath. */
  "mic-open": {
    trim: 0.0695,
    voices: [
      { src: "sine", f: 440, to: 587.33, glide: 0.07, attack: 0.01, decay: 0.2, gain: 0.7 },
      { src: "sine", f: 880, to: 1174.66, glide: 0.07, attack: 0.008, decay: 0.1, gain: 0.15 },
      { src: "noise", f: 1600, q: 0.9, attack: 0.02, decay: 0.08, gain: 0.15 },
    ],
  },
  /* Voice composer, send: air rising with D5 lifting to A5, and a
     tick as it leaves. */
  send: {
    trim: 0.0848,
    voices: [
      { src: "noise", f: 900, to: 3000, glide: 0.1, q: 1.4, attack: 0.02, decay: 0.12, gain: 0.45 },
      { src: "sine", f: 587.33, to: 880, glide: 0.06, attack: 0.01, decay: 0.14, gain: 0.6 },
      { src: "noise", f: 4000, q: 2, at: 0.07, attack: 0.001, decay: 0.01, gain: 0.25 },
    ],
  },
  /* Voice composer, cancel: D5 falling to G4 over a soft tap. */
  cancel: {
    trim: 0.0625,
    voices: [
      { src: "sine", f: 587.33, to: 392, glide: 0.09, attack: 0.01, decay: 0.16, gain: 0.6 },
      { src: "triangle", f: 293.66, to: 196, glide: 0.09, lp: 900, attack: 0.01, decay: 0.12, gain: 0.25 },
      { src: "noise", f: 1200, filter: "lowpass", q: 0.7, attack: 0.002, decay: 0.03, gain: 0.25 },
    ],
  },
  /* Voxel magnets, landing: a hard plastic tick as the magnet meets
     the board, a small knock of the body, and the settle 9ms on. */
  magnet: {
    trim: 0.0465,
    vary: VARY,
    voices: [
      { src: "noise", f: 4200, q: 1.8, attack: 0.001, decay: 0.014, gain: 2.4 },
      { src: "sine", f: 240, to: 150, glide: 0.03, attack: 0.002, decay: 0.045, gain: 0.35 },
      { src: "noise", f: 6000, q: 2.5, at: 0.009, attack: 0.001, decay: 0.008, gain: 0.8 },
    ],
  },
  /* Vinyl stickers, peel: the adhesive letting go, a short rising
     hiss with the last edge's tick. */
  peel: {
    trim: 0.13,
    vary: VARY,
    voices: [
      { src: "noise", f: 1800, to: 4200, glide: 0.08, q: 1.2, attack: 0.012, decay: 0.08, gain: 1 },
      { src: "noise", f: 5200, q: 2, at: 0.07, attack: 0.001, decay: 0.01, gain: 0.5 },
    ],
  },
  /* Vinyl stickers, stick: a soft pat, a palm pressing it flat. */
  stick: {
    trim: 0.126,
    vary: VARY,
    voices: [
      { src: "noise", f: 900, filter: "lowpass", q: 0.7, attack: 0.002, decay: 0.045, gain: 1 },
      { src: "sine", f: 210, to: 150, glide: 0.05, attack: 0.002, decay: 0.06, gain: 0.35 },
    ],
  },
  /* Globe, let go with a throw: the bearing's soft purr running down
     with the 1.2s coast. */
  coast: {
    trim: 0.0666,
    voices: [
      { src: "noise", f: 900, to: 260, glide: 1.1, q: 1.4, attack: 0.03, decay: 1.1, gain: 1 },
      { src: "triangle", f: 96, to: 60, glide: 1.1, lp: 500, attack: 0.03, decay: 1, gain: 0.35 },
    ],
  },
  /* Court button, the ball leaving the hand: a soft leather tap. */
  "ball-tap": {
    trim: 0.0625,
    vary: VARY,
    voices: [
      { src: "noise", f: 1100, attack: 0.001, decay: 0.022, gain: 1.8 },
      { src: "sine", f: 210, to: 140, glide: 0.04, attack: 0.002, decay: 0.05, gain: 0.45 },
    ],
  },
  /* A make: air through the cord, a falling band of noise and a rustle. */
  swish: {
    trim: 0.0358,
    vary: VARY,
    voices: [
      { src: "noise", f: 5200, to: 1800, glide: 0.22, q: 0.9, attack: 0.02, hold: 0.06, decay: 0.09, gain: 1.6 },
      { src: "noise", f: 2600, to: 900, glide: 0.25, q: 0.7, at: 0.03, attack: 0.03, decay: 0.1, gain: 1 },
      { src: "noise", f: 7800, q: 3, at: 0.05, attack: 0.005, decay: 0.03, gain: 0.5 },
    ],
  },
  /* A miss: the steel rim rung by the ball, three inharmonic partials over a thud. */
  rim: {
    trim: 0.046,
    vary: 0.02,
    voices: [
      { src: "noise", f: 700, attack: 0.001, decay: 0.03, gain: 1.6 },
      { src: "sine", f: 612, attack: 0.001, decay: 0.16, gain: 0.5 },
      { src: "sine", f: 1373, attack: 0.001, decay: 0.11, gain: 0.32 },
      { src: "sine", f: 2291, attack: 0.001, decay: 0.07, gain: 0.18 },
      { src: "sine", f: 140, to: 95, glide: 0.05, attack: 0.002, decay: 0.06, gain: 0.35 },
    ],
  },
} satisfies Record<string, Def>;

export type SoundName = keyof typeof SOUNDS;
/** Every sound in the palette, by name. */
export const soundNames = Object.keys(SOUNDS) as SoundName[];

export type PlayOptions = {
  /** 0–1, default 1 (a peak of about 0.05) */
  volume?: number;
  /** a pitch multiplier, default 1 (1.12 is about two semitones up) */
  pitch?: number;
  /** seconds from now, scheduled on the audio clock */
  delay?: number;
};
/** A sound that is playing. stop() fades it out; safe to call twice, or after it ended. */
export type Playing = { stop: () => void };

const SILENT: Playing = { stop: () => {} };
/* the envelope's floor: −80dB, where an exponential ramp can start and end */
const FLOOR = 0.0001;
/* a loop nobody stopped stops itself after this long */
const LOOP_MAX = 12;
/* default fade when a one-shot is stopped early */
const RELEASE = 0.05;
/* how far ahead of the audio clock a sound is scheduled, s */
const LEAD = 0.005;
/* the longest a sound waits for a just-woken context to start, ms */
const WAIT_MS = 400;
/* offline renders run at 48kHz */
const RATE = 48000;

/* ── mute ─────────────────────────────────────────────── */

let muted = false;
const listeners = new Set<(muted: boolean) => void>();
const live = new Set<Playing>();

/** Silence every block (true) or let them play (false). Kept in memory only; the host decides whether to persist it. */
export function setMuted(next: boolean) {
  if (next === muted) return;
  muted = next;
  if (muted) for (const p of [...live]) p.stop();
  for (const fn of [...listeners]) fn(muted);
}
export function isMuted() {
  return muted;
}
/** Calls `listener` whenever the mute changes; returns the unsubscribe. Fits useSyncExternalStore. */
export function onMutedChange(listener: (muted: boolean) => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/* ── the context ──────────────────────────────────────── */

type Activation = { isActive: boolean; hasBeenActive: boolean };
const activation = () =>
  typeof navigator === "undefined"
    ? undefined
    : (navigator as Navigator & { userActivation?: Activation }).userActivation;

/** True while the page is inside a person's gesture (the browser's transient activation). False where unknown. */
export function inGesture() {
  return activation()?.isActive === true;
}

let shared: AudioContext | null = null;
function context(): AudioContext | null {
  if (typeof window === "undefined" || muted) return null;
  /* never made before the visitor's first gesture: it could not start anyway */
  if (activation()?.hasBeenActive === false) return null;
  try {
    if (!shared || shared.state === "closed") {
      const Ctor =
        window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctor) return null;
      shared = new Ctor({ latencyHint: "interactive" });
      /* a hidden tab draws no frames, so a wind never ends there: let nothing run on */
      document.addEventListener("visibilitychange", () => {
        if (document.hidden) for (const p of [...live]) p.stop();
      });
    }
    /* suspended, or (iOS Safari, after a call, Siri or a tab switch) interrupted */
    if (shared.state !== "running") shared.resume().catch(() => {});
    return shared;
  } catch {
    return null;
  }
}

/** Starts (or resumes) the shared context inside a gesture, so a sound that follows a beat later can play. */
export function wake() {
  context();
}

/* One second of white noise per context, from a fixed seed, so a
   render is the same every time and peaks stay where they were measured. */
const noises = new WeakMap<BaseAudioContext, AudioBuffer>();
function noise(ctx: BaseAudioContext) {
  let buf = noises.get(ctx);
  if (buf) return buf;
  buf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
  const d = buf.getChannelData(0);
  let s = 0x2f6b4c1d;
  for (let i = 0; i < d.length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    d[i] = (s / 0xffffffff) * 2 - 1;
  }
  noises.set(ctx, buf);
  return buf;
}

/* ── scheduling ───────────────────────────────────────── */

const lengthOf = (def: Def) => Math.max(...def.voices.map((v) => (v.at ?? 0) + v.attack + (v.hold ?? 0) + v.decay));

/* Hold an AudioParam where it is at `at`, dropping anything scheduled after. */
function hold(p: AudioParam, at: number, value: number) {
  p.cancelScheduledValues(at);
  p.setValueAtTime(value, at);
}

type Scheduled = { stopAt: (at: number) => void; end: number; out: GainNode };

function schedule(ctx: BaseAudioContext, def: Def, volume: number, pitch: number, t0: number): Scheduled {
  const out = ctx.createGain();
  const level = volume * def.trim;
  out.gain.setValueAtTime(level, 0);
  out.connect(ctx.destination);
  const sources: AudioScheduledSourceNode[] = [];
  /* each voice's pitch param, and the pitch it settles at, for a run-down on stop */
  const tuned: { p: AudioParam; settled: number; settledAt: number }[] = [];
  let end = t0;
  def.voices.forEach((v: Voice, i) => {
    const start = t0 + (v.at ?? 0);
    const peak = start + v.attack;
    const held = def.loop && v.sustain;
    const stop = held ? t0 + LOOP_MAX : peak + (v.hold ?? 0) + v.decay;
    const env = ctx.createGain();
    env.gain.setValueAtTime(FLOOR, start);
    env.gain.exponentialRampToValueAtTime(v.gain, peak);
    /* a held voice fades over its decay at the loop's cap, so even that end never clicks */
    const fadeFrom = held ? stop - v.decay : peak + (v.hold ?? 0);
    if (fadeFrom > peak) env.gain.setValueAtTime(v.gain, fadeFrom);
    env.gain.exponentialRampToValueAtTime(FLOOR, stop);
    env.connect(out);

    let src: AudioScheduledSourceNode;
    let param: AudioParam;
    if (v.src === "noise") {
      const n = ctx.createBufferSource();
      n.buffer = noise(ctx);
      n.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = v.filter ?? "bandpass";
      filter.Q.value = v.q ?? 1;
      n.connect(filter).connect(env);
      /* each voice reads its own stretch of the noise, so two never cancel */
      n.start(start, (i * 0.137) % 0.9);
      src = n;
      param = filter.frequency;
    } else {
      const osc = ctx.createOscillator();
      osc.type = v.src;
      if (v.lp) {
        const lp = ctx.createBiquadFilter();
        lp.type = "lowpass";
        lp.frequency.value = v.lp * pitch;
        lp.Q.value = 0.5;
        osc.connect(lp).connect(env);
      } else osc.connect(env);
      osc.start(start);
      src = osc;
      param = osc.frequency;
    }
    const f = v.f * pitch;
    param.setValueAtTime(f, start);
    const glideEnd = start + (v.glide ?? v.attack + (v.hold ?? 0) + v.decay);
    if (v.to) param.exponentialRampToValueAtTime(v.to * pitch, glideEnd);
    tuned.push({ p: param, settled: (v.to ?? v.f) * pitch, settledAt: v.to ? glideEnd : start });
    if (v.wobble) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = v.wobble[0];
      depth.gain.value = f * v.wobble[1];
      lfo.connect(depth).connect(param);
      lfo.start(start);
      lfo.stop(stop + 0.02);
      sources.push(lfo);
    }
    src.stop(stop + 0.02);
    sources.push(src);
    end = Math.max(end, stop + 0.02);
  });

  const stopAt = (at: number) => {
    const r = def.release ?? RELEASE;
    hold(out.gain, at, level);
    out.gain.exponentialRampToValueAtTime(level * FLOOR, at + r);
    if (def.drop)
      for (const t of tuned) {
        const from = at >= t.settledAt ? t.settled : t.p.value;
        hold(t.p, at, from);
        t.p.exponentialRampToValueAtTime(from * def.drop, at + r);
      }
    for (const s of sources)
      try {
        s.stop(at + r + 0.02);
      } catch {
        /* already stopped */
      }
  };
  return { stopAt, end, out };
}

/* ── playing ──────────────────────────────────────────── */

/** Plays a sound now. A no-op (never a throw) on the server, when muted, before the visitor's first gesture, or when audio can't start. */
export function play(name: SoundName, { volume = 1, pitch = 1, delay = 0 }: PlayOptions = {}): Playing {
  const def: Def | undefined = SOUNDS[name];
  const v = Math.min(1, Math.max(0, volume));
  if (!def || !v || muted) return SILENT;
  const ctx = context();
  if (!ctx) return SILENT;
  const k = Math.min(4, Math.max(0.25, pitch)) * (def.vary ? 1 + (Math.random() * 2 - 1) * def.vary : 1);
  const asked = performance.now();
  let s: Scheduled | null = null;
  let t0 = 0;
  let done = false;
  const finish = () => {
    done = true;
    live.delete(playing);
  };
  const playing: Playing = {
    stop: () => {
      if (done) return;
      finish();
      try {
        s?.stopAt(Math.max(ctx.currentTime, t0));
      } catch {
        /* the context went away */
      }
    },
  };
  const begin = () => {
    if (done) return;
    try {
      const late = (performance.now() - asked) / 1000;
      t0 = ctx.currentTime + LEAD + Math.max(0, delay - late);
      const run = schedule(ctx, def, v, k, t0);
      s = run;
      setTimeout(
        () => {
          finish();
          run.out.disconnect();
        },
        (run.end - ctx.currentTime + (def.release ?? RELEASE)) * 1000 + 100,
      );
    } catch {
      finish();
    }
  };
  live.add(playing);
  /* A context that has just started may jump its clock forward on its
     first tick, and a sound scheduled before that would land in the
     past and be lost. So wait for the clock to run, briefly: a sound
     that can't start within WAIT_MS of the press is dropped, never
     played late. */
  if (ctx.state === "running" && ctx.currentTime > 0) begin();
  else {
    const poll = () => {
      if (done) return;
      if (ctx.state === "running" && ctx.currentTime > 0) begin();
      else if (performance.now() - asked < WAIT_MS) setTimeout(poll, 10);
      else finish();
    };
    poll();
  }
  return playing;
}

/** Renders a sound to an AudioBuffer offline (48kHz mono), for files and checks. A loop runs `seconds` (default 0.8), then stops. Null on the server. */
export async function render(
  name: SoundName,
  { volume = 1, pitch = 1, seconds = 0.8 }: Omit<PlayOptions, "delay"> & { seconds?: number } = {},
): Promise<AudioBuffer | null> {
  const def: Def | undefined = SOUNDS[name];
  if (!def || typeof OfflineAudioContext === "undefined") return null;
  const release = def.release ?? RELEASE;
  const length = (def.loop ? seconds + release : lengthOf(def)) + 0.03;
  const ctx = new OfflineAudioContext(1, Math.ceil(length * RATE), RATE);
  const s = schedule(ctx, def, Math.min(1, Math.max(0, volume)), Math.min(4, Math.max(0.25, pitch)), 0);
  if (def.loop) s.stopAt(seconds);
  return ctx.startRendering();
}

/* ── for blocks ───────────────────────────────────────── */

export type Player = (name: SoundName, options?: PlayOptions) => Playing;

/* the prop as a volume: false or undefined is 0, true is 1, a number is clamped to 0–1 */
const levelOf = (s: boolean | number | undefined) =>
  s === true ? 1 : typeof s === "number" && s > 0 ? Math.min(1, s) : 0;

/** A block's sound, from its `sound` prop: off when false or undefined, true is volume 1, a number is a volume 0–1. The player is stable across renders and always reads the newest prop and the global mute. */
export function useSound(sound?: boolean | number): Player {
  const prop = useRef(sound);
  useLayoutEffect(() => {
    prop.current = sound;
  });
  return useCallback((name: SoundName, options: PlayOptions = {}) => {
    const v = levelOf(prop.current);
    return v ? play(name, { ...options, volume: (options.volume ?? 1) * v }) : SILENT;
  }, []);
}
