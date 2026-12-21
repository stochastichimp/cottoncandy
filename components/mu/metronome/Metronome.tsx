"use client";

/* ══ Metronome · MT-05 ═══════════════════════════════════════
   Keep time, and see it kept. The big number is the tempo; the beat
   is shown, never a timer. The clicks are scheduled on the audio
   clock, and the picture reads that same clock each frame, so the
   ball lands (or the needle reaches its end) on the click. Two faces
   from one engine: bounce (a ball of light hops pad to pad) and
   pendulum (a needle swings and ticks at each end). Colour is light
   and each names one thing: the beat cyan, the bar's first beat (the
   accent) coral, green on or chosen.

   Why the numbers are what they are:
   - The scheduler looks AHEAD 0.1 s on a TICK 25 ms timer (HIDDEN
     1.2 s while the tab is hidden, where timers slow to 1 s), so a
     click is never late and a tempo change is heard within a beat.
   - The first beat falls LEAD 0.06 s after a press (the ball waits on
     pad 1); the pendulum lets its needle go from upright, so its
     first beat falls half a beat later, at its first end.
   - A pad or end lamp flashes on its beat and fades as e^(−t / FLASH)
     with FLASH 0.1 s (the lock's 6 frames at 60).
   - The ball hops HOP 56px (the hop back to pad 1 BACK 0.7 of that,
     so it keeps clear of the digits) and squashes SQUASH 0.25 over
     its first 0.05 s on a pad.
   - The needle swings SWING ±34° on an arm of ARM 156 about a pivot
     PX, PY of a 416 × 244 drawing; the weight rides 44 + 110 × (1 −
     the tempo's share) up the arm, higher for slower, as on the real
     thing.
   - TAP keeps the last TAPS 4 taps and starts again after RESET 2 s;
     the tempo is the mean of their gaps.
   - The knob's whole range is DRAG 200px of hand (Shift FINE 4×
     finer); arrows ±1 BPM, Page ±10.
   - Nothing runs at rest; the frame loop runs only while it runs and
     is in view, and the clicks go on off screen. */

import "../foundation.css";
import "./metronome.css";
import { cancelFrame, frame } from "motion";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { ease, useStill } from "../motion";

/** Every word the item shows or says. */
export const LABELS = {
  title: "Metronome",
  running: "Running",
  stopped: "Stopped",
  tapping: "Tapping",
  silent: "Silent",
  tap: "Tap",
  tempo: "Tempo",
  meter: "Meter",
  run: "Run",
  accent: "Accent",
  beat: "Beat",
  bpm: "BPM",
};
export type MetronomeLabels = typeof LABELS;
export type MetronomeFace = "bounce" | "pendulum";
export type MetronomeMeter = "2/4" | "3/4" | "4/4" | "6/8";
export type MetronomeSound = "click" | "wood" | "none";
export type MetronomeStatus = "stopped" | "running" | "tapping" | "silent";

export type MetronomeProps = Omit<ComponentProps<"div">, "children"> & {
  /** Beats a minute, 40 to 208. */
  bpm?: number;
  defaultBpm?: number;
  onBpmChange?: (bpm: number) => void;
  /** Beats in a bar; the accent falls on the first. */
  meter?: MetronomeMeter;
  defaultMeter?: MetronomeMeter;
  onMeterChange?: (meter: MetronomeMeter) => void;
  /** It keeps time (a browser sounds it only after a press on the page). */
  running?: boolean;
  defaultRunning?: boolean;
  onRunningChange?: (running: boolean) => void;
  /** The bar's first beat clicks higher and lights coral. */
  accent?: boolean;
  defaultAccent?: boolean;
  onAccentChange?: (accent: boolean) => void;
  /** 'bounce' (wide) or 'pendulum' (portrait); the device has no key for it, so a host switches it. */
  face?: MetronomeFace;
  defaultFace?: MetronomeFace;
  /** Never called: nothing on the device changes the face (kept so the trio has its usual shape). */
  onFaceChange?: (face: MetronomeFace) => void;
  /** The click: 'click', 'wood' or 'none' (it keeps time in silence). */
  sound?: MetronomeSound;
  /** The click's volume, 0 to 1. */
  volume?: number;
  /** Each beat as it sounds: its place in the bar from 1, and the bar from 1. */
  onBeat?: (beat: number, bar: number) => void;
  /** Each time the status changes (also on the root's data-state). */
  onStatus?: (status: MetronomeStatus) => void;
  labels?: Partial<MetronomeLabels>;
};
const OWN =
  "bpm defaultBpm onBpmChange meter defaultMeter onMeterChange running defaultRunning onRunningChange accent defaultAccent onAccentChange face defaultFace onFaceChange sound volume onBeat onStatus labels className ref".split(
    " ",
  );

const MIN = 40;
const MAX = 208;
const AHEAD = 0.1;
const HIDDEN = 1.2;
const TICK = 25;
const LEAD = 0.06;
const FLASH = 0.1;
/* the reduced-motion flash eases out on the family curve */
const FADE = `cubic-bezier(${ease.out.join(",")})`;
const HOP = 56;
const BACK = 0.7;
const SQUASH = 0.25;
const SWING = 34;
const ARM = 156;
const PX = 208;
const PY = 186;
const TAPS = 4;
const RESET = 2000;
const DRAG = 200;
const FINE = 4;
const METERS: MetronomeMeter[] = ["2/4", "3/4", "4/4", "6/8"];

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, Number.isFinite(x) ? x : a));
const f1 = (x: number) => x.toFixed(1);
const f2 = (x: number) => x.toFixed(2);
const count = (m: string) => Number.parseInt(m, 10) || 4;
const word = (b: number) =>
  b < 60 ? "Largo" : b < 76 ? "Adagio" : b < 108 ? "Andante" : b < 120 ? "Moderato" : b < 168 ? "Allegro" : "Presto";
const share = (b: number) => (b - MIN) / (MAX - MIN);
const rad = (d: number) => (d * Math.PI) / 180;

/* the BPM digits: seven round-ended strokes SH tall on a pitch of 0.72 SH, three places, the unlit ones ghosts */
const SH = 62;
const SW = SH * 0.52;
const TH = SH * 0.11;
const PITCH = SW + SH * 0.2;
const SEGS: Record<string, [number, number, string]> = {
  a: [TH, TH / 2, `h${f1(SW - 2 * TH)}`],
  b: [SW - TH / 2, TH, `v${f1(SH / 2 - 1.5 * TH)}`],
  c: [SW - TH / 2, SH / 2 + TH / 2, `v${f1(SH / 2 - 1.5 * TH)}`],
  d: [TH, SH - TH / 2, `h${f1(SW - 2 * TH)}`],
  e: [TH / 2, SH / 2 + TH / 2, `v${f1(SH / 2 - 1.5 * TH)}`],
  f: [TH / 2, TH, `v${f1(SH / 2 - 1.5 * TH)}`],
  g: [TH, SH / 2, `h${f1(SW - 2 * TH)}`],
};
const FONT = ["abcdef", "bc", "abged", "abgcd", "fgbc", "afgcd", "afgedc", "abc", "abcdefg", "abcfgd"];
const seg = (s: string) => {
  let d = "";
  for (const [i, ch] of [...s].entries())
    for (const k of FONT[+ch] ?? "") {
      const [x = 0, y = 0, l = ""] = SEGS[k] ?? [];
      d += `M${f1(x + i * PITCH + 7)} ${f1(y)}${l}`;
    }
  return d;
};
const SEG_W = Math.ceil(2 * PITCH + SW + 7);

/* a knob: a 270° arc of radius cap/2 + 9 round its cap, in a box 30 wider than the cap */
const arc = (r: number) => {
  const p = (a: number) => `${f1(r * Math.sin(rad(a - 135)))} ${f1(-r * Math.cos(rad(a - 135)))}`;
  return `M${p(0)}A${r} ${r} 0 1 1 ${p(270)}`;
};

/* ── the page's audio ─────────────────────────────────────────
   One AudioContext and one source per media element for every
   cottoncandy piece on the page, kept on globalThis under a registered
   symbol, so pieces installed alone still find each other. This block
   is the same in every piece. Its shape is add-only: never rename or
   remove a field. */
type PageAudio = {
  ctx?: AudioContext;
  sources: WeakMap<HTMLMediaElement, MediaElementAudioSourceNode>;
  held: WeakSet<HTMLMediaElement>;
};
function pageAudio(): PageAudio {
  const g = globalThis as typeof globalThis & Record<symbol, PageAudio | undefined>;
  const key = Symbol.for("cottoncandy.audio");
  const page = g[key] ?? { sources: new WeakMap(), held: new WeakSet() };
  g[key] = page;
  return page;
}
/** Audio ready before the press: once the piece is on screen and the page is idle (or at once, `soon`), the page's
    context, made suspended: silent, nothing asked, nothing played. Returns a cancel. */
function warm(then: (c: AudioContext) => void, soon = false) {
  const go = () => {
    const p = pageAudio();
    if (!p.ctx) {
      p.ctx = new AudioContext();
      void p.ctx.suspend().catch(() => {});
    }
    then(p.ctx);
  };
  if (!soon && typeof requestIdleCallback === "function") {
    const id = requestIdleCallback(go, { timeout: 1000 });
    return () => cancelIdleCallback(id);
  }
  const id = setTimeout(go, soon ? 0 : 200);
  return () => clearTimeout(id);
}
/** Inside a person's press: the page's context resumed. It is never made here. */
function wake() {
  const c = pageAudio().ctx;
  if (c && c.state !== "running") void c.resume().catch(() => {});
  return c;
}

type Live = { props: MetronomeProps; L: MetronomeLabels; still: boolean };
/** a scheduled beat: its time on the clock, its place in the bar, and its count since the start */
type Beat = { t: number; b: number; k: number };

/* ── the engine: the scheduler, the clicks and the picture, outside React ── */
function engine(p: MetronomeProps) {
  const v = {
    bpm: Math.round(clamp(p.bpm ?? p.defaultBpm ?? 100, MIN, MAX)),
    meter: p.meter ?? p.defaultMeter ?? "4/4",
    acc: p.accent ?? p.defaultAccent ?? true,
  };
  const want = p.running ?? p.defaultRunning ?? false;
  const el: Record<string, HTMLElement | SVGElement | null> = {};
  let live: Live = { props: p, L: LABELS, still: false };
  let run = false;
  let job = 0;
  let ac: AudioContext | null = null;
  let out: GainNode | null = null;
  let waking = false;
  let cold: (() => void) | null = null;
  const voices = new Set<OscillatorNode>();
  let beats: Beat[] = [];
  let next = 0;
  let nb = 0;
  let k = 0;
  let bar = 0;
  let t0 = 0;
  let timer = 0;
  let taps: number[] = [];
  let tapping = 0;
  let W = 0;
  let loop = false;
  let seen = true;
  let drag: { id: number; x: number; y: number; b: number; f: boolean } | null = null;
  let shown: Record<string, string> = {};
  const tell = (key: keyof MetronomeProps, ...x: unknown[]) =>
    (live.props[key] as ((...x: unknown[]) => void) | undefined)?.(...x);
  const now = () => (ac ? ac.currentTime : performance.now() / 1000);
  /* what the ear has now: the clock less the time a click takes to reach the speaker (Bluetooth 100-200 ms) */
  const lag = () => (ac ? (ac.outputLatency || 0) + (ac.baseLatency || 0) : 0);
  const text = (name: string, s: string) => {
    const t = el[name]?.firstChild;
    if (t && t.nodeValue !== s) t.nodeValue = s;
  };
  /* a style written only when it changes */
  const put = (name: string, prop: string, s: string, node: Element | null | undefined = el[name]) => {
    const key = name + prop;
    if (!node || shown[key] === s) return;
    shown[key] = s;
    (node as HTMLElement).style.setProperty(prop, s);
  };
  const kids = (name: string) => [...(el[name]?.children ?? [])] as HTMLElement[];
  const n = () => count(v.meter);

  /* the readouts: the digits, the tempo word, the knob, the weight */
  const read = () => {
    const b = v.bpm;
    const s = String(b);
    for (const g of el.root?.querySelectorAll(".mt-seg") ?? []) {
      g.lastElementChild?.lastElementChild?.setAttribute("d", seg(s.padStart(3, " ")));
    }
    text("word", word(b));
    for (const r of el.root?.querySelectorAll<HTMLElement>(".mt-knob") ?? []) {
      r.setAttribute("aria-valuenow", s);
      r.setAttribute("aria-valuetext", `${b} ${live.L.bpm}, ${word(b)}`);
      r.style.setProperty("--metronome-turn", `${f1(share(b) * 270 - 135)}deg`);
      for (const q of r.querySelectorAll(".mt-arc"))
        q.setAttribute("stroke-dasharray", `${f2(share(b) * 270 + 0.01)} 999`);
    }
    put("wt", "bottom", `${f2(((36 + 110 * (1 - share(b))) / ARM) * 100)}%`);
  };
  /* committed state on the root, never per frame */
  /* an attribute written only when it changes: a write, even of the same value, sends the style engine
     through every rule that names it */
  const attr = (q: Element | null | undefined, name: string, x: string) => {
    if (q && q.getAttribute(name) !== x) q.setAttribute(name, x);
  };
  const commit = () => {
    const r = el.root;
    if (!r) return;
    const want: [string, string][] = [
      ["bpm", String(v.bpm)],
      ["meter", v.meter],
      ["running", String(run)],
      ["accent", String(v.acc)],
    ];
    for (const [k, x] of want) attr(r, `data-${k}`, x);
    for (const q of r.querySelectorAll("[data-m]"))
      attr(q, "aria-pressed", String(q.getAttribute("data-m") === v.meter));
    for (const name of ["rk", "gl"]) attr(el[name], "aria-pressed", String(run));
    attr(el.ak, "aria-pressed", String(v.acc));
    for (const name of ["pads", "nums", "dots"])
      for (const [i, q] of kids(name).entries()) if (q.hidden !== i >= n()) q.hidden = i >= n();
    text("mt", v.meter);
  };
  const status = () => {
    const r = el.root;
    if (!r) return;
    /* no sound asked for, none allowed (a start before any press), or none to hear */
    const silent = live.props.sound === "none" || live.props.volume === 0 || (run && !ac && !waking);
    const s: MetronomeStatus = tapping ? "tapping" : run ? (silent ? "silent" : "running") : "stopped";
    text("st", live.L[s]);
    if (r.dataset.state !== s) {
      r.dataset.state = s;
      tell("onStatus", s);
    }
  };
  /* the beat in words and numbers: written as it lands, never per frame. Under reduced motion there is no
     frame loop: the beat's pad, dot and end lamp flash by a short animation of their own instead */
  const mark = (b: number, beat?: number) => {
    if (el.root) el.root.dataset.beat = String(b + 1);
    text("bt", String(b + 1));
    for (const [i, q] of kids("nums").entries()) q.toggleAttribute("data-on", i === b);
    if (beat === undefined || !live.still) return;
    const lit = [kids("pads")[b], kids("dots")[b]].map((q) => q?.firstElementChild);
    const end = el[beat % 2 ? "el" : "er"];
    end?.toggleAttribute("data-acc", !b && v.acc);
    for (const q of [...lit, end])
      q?.animate([{ opacity: 1 }, { opacity: q.parentElement?.matches(".mt-pad") ? 0.18 : 0 }], {
        duration: FLASH * 3000,
        easing: FADE,
      });
  };

  /* one click on the audio clock: a short blip (or a wooden knock), the accent a fifth higher */
  const click = (t: number, up: boolean) => {
    const c = ac;
    const s = live.props.sound ?? "click";
    if (!c || !out || s === "none") return;
    const o = c.createOscillator();
    const g = c.createGain();
    const wood = s === "wood";
    const f = (wood ? 820 : 1600) * (up ? 1.5 : 1);
    o.type = wood ? "sine" : "triangle";
    o.frequency.setValueAtTime(wood ? f * 1.4 : f, t);
    o.frequency.exponentialRampToValueAtTime(f, t + 0.012);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(up ? 0.5 : 0.36, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (wood ? 0.09 : 0.045));
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + 0.1);
    voices.add(o);
    o.onended = () => {
      voices.delete(o);
      g.disconnect();
    };
  };
  /* the scheduler: every beat inside the look-ahead is clicked and kept for the picture */
  const sched = () => {
    const t = now();
    while (next < t + (document.hidden ? HIDDEN : AHEAD)) {
      if (nb >= n()) nb = 0;
      const b = nb;
      if (!b) bar++;
      const bb = bar;
      const kk = k++;
      beats.push({ t: next, b, k: kk });
      click(next, !b && v.acc);
      const my = job;
      setTimeout(
        () => {
          if (my !== job) return;
          mark(b, kk);
          tell("onBeat", b + 1, bb);
        },
        Math.max(0, (next - t + lag()) * 1000),
      );
      next += 60 / v.bpm;
      nb = b + 1;
    }
    while (beats.length > 2 && (beats[1]?.t ?? t) < t) beats.shift();
    timer = window.setTimeout(sched, TICK);
  };
  /* the graph, built suspended ahead of the press: one gain to the speakers at the volume */
  const build = (c: AudioContext) => {
    if (out?.context === c) return;
    out = c.createGain();
    out.gain.value = clamp(live.props.volume ?? 0.8, 0, 1);
    out.connect(c.destination);
  };
  const warmed = (c: AudioContext) => {
    cold = null;
    build(c);
    /* a press that came before the warm-up kept time in silence: its voice joins now */
    if (run && !ac && live.props.sound !== "none") void voice();
  };
  const ready = (soon = false) => {
    if (out || live.props.sound === "none" || !globalThis.AudioContext) return;
    /* asked for now (a press beat the idle time): the idle wait gives way to the next task */
    if (cold && soon) cold();
    else if (cold) return;
    cold = warm(warmed, soon);
  };
  /* the page's context resumed within 300 ms or left asleep; with none made yet, it is made in the next task */
  const rouse = async () => {
    const c = wake();
    if (!c) {
      ready(true);
      return null;
    }
    waking = true;
    if (c.state !== "running") await Promise.race([c.resume().catch(() => {}), new Promise((r) => setTimeout(r, 300))]);
    waking = false;
    return c;
  };
  const open = (c: AudioContext) => {
    build(c);
    ac = c;
  };
  /* a voice asked for while it keeps time in silence: the beats move from the page's clock onto the audio clock */
  const voice = async () => {
    if (!run || ac || waking || !globalThis.AudioContext) return;
    const my = job;
    const c = await rouse();
    if (c && my === job && run && !ac && c.state === "running") {
      const d = c.currentTime - now();
      for (const b of beats) b.t += d;
      next += d;
      t0 += d;
      open(c);
    }
    status();
  };
  const start = async (told = true) => {
    if (run) return;
    run = true;
    const my = ++job;
    /* a voice is being woken: the status waits for it rather than say Silent for a moment */
    waking = live.props.sound !== "none" && !!globalThis.AudioContext;
    commit();
    status();
    if (told) tell("onRunningChange", true);
    /* a context that can't wake (no audio, or no press yet) leaves it on the page's clock, as does no sound */
    const c = live.props.sound !== "none" && globalThis.AudioContext ? await rouse() : null;
    waking = false;
    if (my !== job) return;
    /* no sound allowed yet (no press on the page): it keeps time in silence on the page's clock */
    if (c?.state === "running") open(c);
    status();
    t0 = now();
    next = t0 + (el.root?.dataset.face === "pendulum" ? 30 / v.bpm : LEAD);
    nb = 0;
    bar = 0;
    k = 0;
    beats = [];
    sched();
    go();
  };
  const stop = (told = true) => {
    if (!run) return;
    run = false;
    job++;
    clearTimeout(timer);
    for (const o of voices) o.stop();
    voices.clear();
    /* the graph stays built for the next press; only the clock lets go */
    ac = null;
    beats = [];
    commit();
    status();
    mark(0);
    draw();
    if (told) tell("onRunningChange", false);
  };

  /* the picture at the clock's now: where the ball is, how far the needle leans, how bright each lamp */
  const draw = () => {
    const t = now() - lag();
    const still = live.still;
    let L: Beat | undefined;
    let N: Beat | undefined;
    for (const b of beats) {
      if (b.t <= t) L = b;
      else N ??= b;
    }
    const m = n();
    const u = L ? clamp((t - L.t) / (N ? N.t - L.t : 60 / v.bpm), 0, 1) : 0;
    const dt = L ? t - L.t : 9;
    const fl = Math.exp(-dt / FLASH);
    const on = L?.b ?? -1;
    /* bounce: the ball from this beat's pad to the next */
    if (el.ball) {
      W ||= el.pads?.clientWidth ?? 0;
      const pw = (W - (m - 1) * 10) / m;
      const pc = (i: number) => 20 + i * (pw + 10) + pw / 2;
      const to = N ? N.b : (on + 1) % m;
      const a = pc(Math.max(0, on));
      const x = still || !L ? a : a + (pc(to) - a) * u;
      const hop = still || !L ? 0 : HOP * (to <= on ? BACK : 1) * 4 * u * (1 - u);
      const sq = still || dt > 0.05 ? 1 : 1 - SQUASH * (1 - dt / 0.05);
      put("ball", "transform", `translate(${f1(x)}px,${f1(-hop)}px) scale(${f2(1 / Math.sqrt(sq))},${f2(sq)})`);
    }
    for (const [i, q] of kids("pads").entries())
      put(`p${i}`, "opacity", f2(0.18 + 0.82 * (i === on ? fl : 0)), q.firstElementChild);
    /* pendulum: the needle at an end on each beat, even beats to the right */
    if (el.arm) {
      const b0 = beats[0];
      const lead = run && !L && b0 ? Math.sin((Math.PI / 2) * clamp((t - t0) / (b0.t - t0), 0, 1)) : 0;
      put("arm", "rotate", `${f1(still ? 0 : L ? SWING * Math.cos(Math.PI * (L.k + u)) : SWING * lead)}deg`);
      for (const s of ["l", "r"]) {
        put(`e${s}`, "opacity", f2(L && (L.k % 2 ? "l" : "r") === s ? fl : 0));
        el[`e${s}`]?.toggleAttribute("data-acc", !!L && !L.b && v.acc);
      }
      for (const [i, q] of kids("dots").entries())
        put(`d${i}`, "opacity", f2(i === on ? 0.25 + 0.75 * fl : 0), q.firstElementChild);
    }
  };

  const tick = () => {
    draw();
    if (!run) park();
  };
  const go = () => {
    if (loop || !seen || document.hidden || !run || live.still) return;
    loop = true;
    frame.update(tick, true);
  };
  const park = () => {
    if (!loop) return;
    loop = false;
    cancelFrame(tick);
  };

  const set = (x: number, told = true) => {
    const b = Math.round(clamp(x, MIN, MAX));
    if (b === v.bpm) return;
    v.bpm = b;
    /* the next beat moves to the new tempo, counted from the last one scheduled */
    const last = beats[beats.length - 1];
    if (run && last) next = last.t + 60 / b;
    /* a turn writes the readouts and one data attribute, nothing more (a drag turns it every frame) */
    read();
    attr(el.root, "data-bpm", String(b));
    if (told) tell("onBpmChange", b);
  };
  const meter = (m: MetronomeMeter, told = true) => {
    if (m === v.meter || !METERS.includes(m)) return;
    v.meter = m;
    /* a new meter starts its first bar on the next beat */
    nb = 0;
    commit();
    if (told) tell("onMeterChange", m);
    draw();
  };
  const accent = (a: boolean, told = true) => {
    if (a === v.acc) return;
    v.acc = a;
    commit();
    if (told) tell("onAccentChange", a);
  };
  /* everything written again, after the face swaps its parts */
  const fresh = () => {
    shown = {};
    W = 0;
    for (const g of el.root?.querySelectorAll(".mt-seg .mt-ghost") ?? []) g.setAttribute("d", seg("888"));
    read();
    commit();
    status();
    mark(Math.max(0, Number(el.root?.dataset.beat ?? 1) - 1));
    draw();
  };

  return {
    update: (l: Live) => {
      const was = live;
      live = l;
      if (l.still) park();
      else go();
      /* reduced motion turned on mid-run: one frame lands the ball on its pad and the needle upright */
      if (l.still !== was.still) draw();
      if (was.props.sound === "none" && l.props.sound !== "none") {
        ready(true);
        void voice();
      }
      if (out) out.gain.value = clamp(l.props.volume ?? 0.8, 0, 1);
      status();
    },
    bind: (name: string) => (node: HTMLElement | SVGElement | null) => {
      el[name] = node;
    },
    mount: (root: HTMLElement | null) => {
      if (!root) return;
      fresh();
      const view = new IntersectionObserver(([e]) => {
        seen = !!e?.isIntersecting;
        if (seen) {
          ready();
          go();
        } else park();
      });
      view.observe(root);
      const size = new ResizeObserver(() => {
        W = 0;
        draw();
      });
      size.observe(root);
      const tab = () => (document.hidden ? park() : go());
      document.addEventListener("visibilitychange", tab);
      if (want) void start(false);
      return () => {
        view.disconnect();
        size.disconnect();
        document.removeEventListener("visibilitychange", tab);
        clearTimeout(tapping);
        tapping = 0;
        cold?.();
        cold = null;
        park();
        stop(false);
        out?.disconnect();
        out = null;
      };
    },
    fresh,
    sync: (key: string, x: unknown) => {
      if (x === undefined) return;
      if (key === "bpm") set(x as number, false);
      else if (key === "meter") meter(x as MetronomeMeter, false);
      else if (key === "accent") accent(!!x, false);
      else if (key === "running") void (x ? start(false) : stop(false));
      status();
    },
    meter,
    accent: () => accent(!v.acc),
    run: () => (run ? stop() : start()),
    /* the last four taps set the tempo; a gap of 2 s starts again */
    tap: () => {
      const t = performance.now();
      if (t - (taps[taps.length - 1] ?? -RESET) >= RESET) taps = [];
      taps = [...taps, t].slice(-TAPS);
      if (taps.length > 1) set(60000 / ((t - (taps[0] ?? t)) / (taps.length - 1)));
      clearTimeout(tapping);
      tapping = window.setTimeout(() => {
        tapping = 0;
        status();
      }, RESET);
      status();
    },
    /* the tempo knob is a slider: up or right turns it up */
    knob: {
      onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
        delete e.currentTarget.dataset.hand;
        const b = v.bpm;
        const to = {
          ArrowUp: b + 1,
          ArrowRight: b + 1,
          ArrowDown: b - 1,
          ArrowLeft: b - 1,
          PageUp: b + 10,
          PageDown: b - 10,
          Home: MIN,
          End: MAX,
        }[e.key];
        if (to === undefined) return;
        e.preventDefault();
        set(to);
      },
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        e.currentTarget.dataset.hand = "";
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        drag = { id: e.pointerId, x: e.clientX, y: e.clientY, b: v.bpm, f: e.shiftKey };
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const d = drag;
        if (!d || d.id !== e.pointerId) return;
        if (e.shiftKey !== d.f) Object.assign(d, { x: e.clientX, y: e.clientY, b: v.bpm, f: e.shiftKey });
        set(d.b + ((d.y - e.clientY + e.clientX - d.x) / DRAG / (d.f ? FINE : 1)) * (MAX - MIN));
      },
      onPointerUp: () => {
        drag = null;
      },
      onLostPointerCapture: () => {
        drag = null;
      },
      onBlur: (e: { currentTarget: HTMLElement }) => {
        delete e.currentTarget.dataset.hand;
      },
    },
  };
}

/* The body's two finishes, baked once per page on a seeded canvas (the CSS budget has no room for
   noise images): a fine dark speck by day, laid on at 0.13, and a brush along x by night. Each brush
   row is a sum of whole-period waves, so the tile has no seam. */
let finishes: string[] | undefined;
const finish = () => {
  if (finishes) return finishes;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  if (!g) return ["none", "none"];
  let seed = 7;
  const rnd = () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
  const im = g.createImageData(128, 128);
  const d = im.data;
  finishes = [false, true].map((brush) => {
    for (let y = 0; y < 128; y++) {
      const w = [1, 2, 3, 5].map((k) => [k, rnd() * 6.3, rnd() / k] as const);
      const tone = rnd() - 0.5;
      for (let x = 0; x < 128; x++) {
        const i = (y * 128 + x) * 4;
        let s = tone * 0.6;
        for (const [k, ph, a] of w) s += a * 0.4 * Math.sin((6.283 * k * x) / 128 + ph);
        d[i] = d[i + 1] = d[i + 2] = brush ? 128 + 127 * Math.max(-1, Math.min(1, s)) : 0;
        d[i + 3] = brush ? 255 : rnd() > 0.55 ? 255 * rnd() : 0;
      }
    }
    g.putImageData(im, 0, 0);
    return `url(${c.toDataURL()})`;
  });
  return finishes;
};

type Eng = ReturnType<typeof engine>;

export function Metronome(props: MetronomeProps) {
  const { labels, className, ref, bpm, meter, running, accent, face: faceProp, defaultFace } = props;
  const rest = Object.fromEntries(Object.entries(props).filter(([k]) => !OWN.includes(k)));
  const L = { ...LABELS, ...labels };
  const still = useStill();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  /* the face is a layout, so it is React's */
  const [own] = useState<MetronomeFace>(defaultFace ?? "bounce");
  const face = faceProp ?? own;
  const pend = face === "pendulum";
  const [eng] = useState(() => engine(props));
  useLayoutEffect(() => eng.update({ props, L, still }));
  useEffect(() => eng.mount(root.current), [eng]);
  useEffect(() => {
    const [speck = "none", brush = "none"] = finish();
    root.current?.style.setProperty("--metronome-speck", speck);
    root.current?.style.setProperty("--metronome-brush", brush);
  }, []);
  useLayoutEffect(() => {
    if (pend !== undefined) eng.fresh();
  }, [eng, pend]);
  useEffect(() => eng.sync("bpm", bpm), [eng, bpm]);
  useEffect(() => eng.sync("meter", meter), [eng, meter]);
  useEffect(() => eng.sync("accent", accent), [eng, accent]);
  useEffect(() => eng.sync("running", running), [eng, running]);

  const keys = METERS.map((m) => (
    <button
      key={m}
      type="button"
      data-m={m}
      aria-pressed={false}
      aria-label={`${L.meter} ${m}`}
      className={`${KEY} ${pend ? "h-7.5" : "h-8"} rounded-(--metronome-r-key)`}
      onClick={() => eng.meter(m)}
      {...HAND}
    >
      {m}
    </button>
  ));
  /* the pendulum's knob and key names are engraved in ink 2 */
  const label = `mt-ink2 text-(length:--metronome-t11)/4 font-semibold @max-md:text-xs/4 tracking-[0.08em] uppercase`;

  return (
    <div
      {...rest}
      ref={(node) => {
        root.current = node;
        eng.bind("root")(node);
      }}
      data-mu
      data-slot="metronome"
      data-face={face}
      className={cn("metronome @container w-full select-none", pend ? "max-w-115" : "max-w-205", className)}
    >
      <div className="mt-body relative rounded-(--metronome-r-body) p-5.5">
        {/* the header: the name, its code and status lamp; TAP */}
        <div className="mb-5 flex h-10 items-start justify-between">
          <div className="ps-1 pt-0.5">
            <div className="mt-title text-(length:--metronome-t13)/4 font-semibold tracking-[0.08em] uppercase">
              {L.title}
            </div>
            <div className="mt-ink2 mt-1.5 flex items-center gap-2 text-(length:--metronome-t11)/4 @max-md:text-xs/4">
              <span className="mt-mono">MT-05</span>
              <i className="mt-lamp relative" />
              <span ref={eng.bind("st")} className="font-semibold tracking-[0.08em] uppercase">
                {" "}
              </span>
            </div>
          </div>
          <button type="button" className={`${KEY} h-10 w-18 rounded-full`} onClick={eng.tap} {...HAND}>
            {L.tap}
          </button>
        </div>

        {pend ? (
          <>
            {/* the swing: a press sets the needle going, as on the real thing */}
            <button
              ref={eng.bind("gl")}
              type="button"
              aria-pressed={false}
              aria-label={L.run}
              className={`mt-glass ${RING} relative mb-4 block aspect-[416/244] w-full cursor-pointer rounded-(--metronome-r-well)`}
              onClick={eng.run}
              {...HAND}
            >
              <svg viewBox="0 0 416 244" className="absolute inset-0 size-full" aria-hidden>
                {Array.from({ length: 15 }, (_, i) => {
                  const a = rad(-SWING + (i * 2 * SWING) / 14);
                  return (
                    <circle
                      key={a}
                      className="mt-tick"
                      cx={f1(PX + 172 * Math.sin(a))}
                      cy={f1(PY - 172 * Math.cos(a))}
                      r={i === 7 ? 2.2 : 1.4}
                    />
                  );
                })}
              </svg>
              {(["l", "r"] as const).map((s) => (
                <i
                  key={s}
                  aria-hidden
                  className="mt-end absolute size-2.5 rounded-full"
                  style={{
                    left: `round(${f2(((PX + (s === "l" ? -172 : 172) * Math.sin(rad(SWING)) - 5) / 416) * 100)}%, 1px)`,
                    top: `round(${f2(((PY - 172 * Math.cos(rad(SWING)) - 5) / 244) * 100)}%, 1px)`,
                  }}
                >
                  <b ref={eng.bind(`e${s}`)} className="absolute inset-0 rounded-full" />
                </i>
              ))}
              {/* the arm turns about the pivot; the weight rides it */}
              <span
                ref={eng.bind("arm")}
                aria-hidden
                className="mt-arm absolute top-[calc(76.23%-round(63.93%,1px))] left-[calc(50%-1px)] h-[round(63.93%,1px)] w-0.5"
              >
                <i ref={eng.bind("wt")} className="mt-wt absolute -left-2.75 h-4 w-6 rounded-(--metronome-r-wt)" />
              </span>
              <svg
                viewBox="-8 -8 16 16"
                className="mt-pivot absolute top-[calc(76.23%-8px)] left-[calc(50%-8px)] size-4"
                aria-hidden
              >
                <circle r="7.5" />
                <circle r="2.5" />
              </svg>
              <span
                ref={eng.bind("dots")}
                aria-hidden
                className="absolute inset-x-0 top-[89.34%] flex justify-center gap-3.5"
              >
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <i key={i} className="mt-dot relative size-2 rounded-full">
                    <b className="absolute inset-0 rounded-full" />
                  </i>
                ))}
              </span>
              {/* on a phone the arc's ends reach the top corners: the words drop to the foot, clear of the dots */}
              <span
                ref={eng.bind("word")}
                className={`${LCD2} absolute top-3.5 left-4.5 @max-md:top-auto @max-md:bottom-3.5`}
              >
                {" "}
              </span>
              <span
                ref={eng.bind("mt")}
                className={`${LCD} absolute top-3.5 right-4.5 @max-md:top-auto @max-md:bottom-3.5`}
              >
                {" "}
              </span>
            </button>

            {/* the lower well: the BPM glass, the Tempo knob, the meter keys */}
            <div className="mt-well grid h-32 grid-cols-[180px_74px_1fr] gap-4 rounded-(--metronome-r-well) p-2.5 @max-md:h-auto @max-md:grid-cols-[minmax(0,1fr)_74px_98px] @max-md:gap-2">
              <div className="mt-glass relative flex h-27 flex-col items-center justify-center gap-2 rounded-(--metronome-r-key)">
                {/* the three places, ghosts and all, inside the glass with 12 px each side */}
                <Digits className="h-11.5 max-w-[calc(100%-1.5rem)]" />
                <span className={LCD2}>{L.bpm}</span>
              </div>
              <div className="flex flex-col items-center">
                <Knob eng={eng} label={L.tempo} />
                <span className={`${label} -mt-1.5`}>{L.tempo}</span>
              </div>
              <div className="flex w-24.5 flex-col items-center gap-2.5 justify-self-end">
                <div className="grid w-full grid-cols-2 gap-1.5">{keys}</div>
                <span className={label}>{L.meter}</span>
              </div>
            </div>
          </>
        ) : (
          <div className="grid grid-cols-[minmax(0,1fr)_240px] gap-4 @max-xl:grid-cols-1 @max-xl:gap-3">
            {/* the glass: the tempo, the beat in words, a pad per beat and the ball that lands on them (art: the beat is told in words) */}
            <div className="mt-glass relative h-59 rounded-(--metronome-r-well)">
              <span ref={eng.bind("word")} className={`${LCD2} absolute top-4 left-5`}>
                {" "}
              </span>
              <span className={`${LCD} absolute top-4 right-5 tracking-[0.04em] uppercase`}>
                <span ref={eng.bind("mt")}> </span> · {L.beat} <span ref={eng.bind("bt")}> </span>
              </span>
              <div className="absolute top-9.5 left-5 flex items-end gap-3">
                <Digits className="h-15.5" />
                <span className={`${LCD2} mb-1 text-xs/4`}>{L.bpm}</span>
              </div>
              <div ref={eng.bind("pads")} aria-hidden className="absolute inset-x-5 top-49 flex h-2.5 gap-2.5">
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <i key={i} className="mt-pad relative flex-1 rounded-full">
                    <b className="absolute inset-0 rounded-full" />
                  </i>
                ))}
              </div>
              <div
                ref={eng.bind("nums")}
                aria-hidden
                className={`${LCD2} absolute inset-x-5 top-53 flex gap-2.5 text-center`}
              >
                {[1, 2, 3, 4, 5, 6].map((i) => (
                  <span key={i} className="mt-num flex-1">
                    {i}
                  </span>
                ))}
              </div>
              <i
                ref={eng.bind("ball")}
                aria-hidden
                className="mt-ball absolute top-44.5 -left-2.25 size-4.5 rounded-full"
              />
            </div>

            {/* the right well: the big Tempo knob, the meter keys, RUN and ACCENT */}
            <div className="mt-well flex flex-col rounded-(--metronome-r-well) p-2.5">
              <div className="mt-title ps-2 pt-1.5 text-xs/4 font-semibold tracking-[0.08em] uppercase">{L.tempo}</div>
              <div className="-mt-0.5 mb-3.5 self-center">
                <Knob eng={eng} label={L.tempo} big />
              </div>
              <div className="grid grid-cols-4 gap-2 @max-xl:gap-1.5">{keys}</div>
              <div className="mt-3 grid grid-cols-2 gap-2 @max-xl:gap-1.5">
                <button
                  ref={eng.bind("rk")}
                  type="button"
                  aria-label={L.run}
                  aria-pressed={false}
                  className={`${KEY} h-8 rounded-(--metronome-r-key)`}
                  onClick={eng.run}
                  {...HAND}
                >
                  {L.run}
                </button>
                <button
                  ref={eng.bind("ak")}
                  type="button"
                  aria-pressed={false}
                  className={`${KEY} h-8 rounded-(--metronome-r-key)`}
                  onClick={eng.accent}
                  {...HAND}
                >
                  {L.accent}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/* layout in the host's utilities; the material is in metronome.css. Type is 11 on a desktop, 12 on a phone */
const RING = "mt-ring";
const LCD = "mt-lcd text-(length:--metronome-t11)/4 @max-md:text-xs/4";
const LCD2 = "mt-lcd2 text-(length:--metronome-t11)/4 tracking-[0.08em] uppercase @max-md:text-xs/4";
const KEY = `mt-key relative inline-flex shrink-0 cursor-pointer items-center justify-center text-(length:--metronome-t11)/4 font-semibold tracking-[0.08em] uppercase whitespace-nowrap @max-md:text-xs/4 ${RING}`;
/* no ring on a press: a hand marks the part, and a key or a blur clears it */
const HAND = {
  onPointerDown: (e: PointerEvent<HTMLElement>) => {
    e.currentTarget.dataset.hand = "";
  },
  onBlur: (e: { currentTarget: HTMLElement }) => {
    delete e.currentTarget.dataset.hand;
  },
  onKeyDown: (e: { currentTarget: HTMLElement }) => {
    delete e.currentTarget.dataset.hand;
  },
};

function Digits({ className }: { className: string }) {
  return (
    <svg viewBox={`0 0 ${SEG_W} ${SH}`} className={`mt-seg overflow-visible ${className}`} aria-hidden>
      <g transform="skewX(-6)">
        <path className="mt-ghost" />
        <path />
      </g>
    </svg>
  );
}

function Knob({ eng, label, big }: { eng: Eng; label: string; big?: boolean }) {
  const box = big ? 106 : 74;
  const d = arc(big ? 47 : 31);
  return (
    <span
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={MIN}
      aria-valuemax={MAX}
      aria-valuenow={MIN}
      aria-orientation="vertical"
      className={`mt-knob ${RING} relative grid cursor-ns-resize touch-none place-items-center rounded-full ${big ? "size-26.5" : "size-18.5"}`}
      {...eng.knob}
    >
      {/* two drawings: the dim track, and the tempo's light over it */}
      <svg
        viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`}
        className="absolute inset-0 size-full overflow-visible"
        aria-hidden
      >
        <path className="mt-track" d={d} />
      </svg>
      <svg
        viewBox={`${-box / 2} ${-box / 2} ${box} ${box}`}
        className="absolute inset-0 size-full overflow-visible"
        aria-hidden
      >
        <path className="mt-arc mt-kglow" d={d} pathLength={270} />
        <path className="mt-arc" d={d} pathLength={270} />
        <path className="mt-arc mt-core" d={d} pathLength={270} />
      </svg>
      <span className={`mt-cap relative rounded-full ${big ? "size-19" : "size-11"}`}>
        <i className="absolute inset-0" />
      </span>
    </span>
  );
}
