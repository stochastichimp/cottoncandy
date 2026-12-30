"use client";

/* ══ Voice composer ═════════════════════════════════════════
   Version 2026-12-02: restyled into the agent kit (README, Changelog).
   The prompt composer's little sibling: one line in the kit's card, a
   + key, the field, a dictation mic and the pearl send. Press the mic
   and speak: the field gives its room to your voice engraved as light
   in mint; stop, and the words land in the field as text (with
   `transcribe`), or the voice goes as a message (`onVoice`).

   ── THE WORLD (FOUNDATION ### agent) ──────────────────────
   A near-black card by night (#131316 → #0e0e10, a 6% top highlight),
   white paper by day; flat in the page, a 1px host border and no drop
   shadow. Mint means listening, lilac the model's work (writing it
   down), amber needs you (allow the microphone), cherry failed; the
   light is `--voice-composer-light`, mint unless `accent` hands it the
   host's --mu-signal. The card is the key radius plus its 6 inset
   (border 1 + padding 5), so every key and the field are concentric.

   ── THE TRACE (engraved light, over time) ─────────────────
   One 1px line every SAMPLE ms on a 3px pitch, its half-height the
   voice; the ends catch the light (a 1.5px cap, 50% lighter by night).
   What was said cools with distance (alpha 0.3 → 1 over 320px; hot
   white within 30px of the front by night). The front is a white 2px
   edge with a BLOOM px bloom in the light, only while it listens; it
   parks at FRONT of the field (or short of the time) and the talk
   scrolls under it. Ahead is a quiet field of 1px stubs where one now
   and then glints. Silence is drawn as the quiet field: the gate says
   nothing was heard. Canvas at the device's density, redrawn on a
   resize or a theme change; nothing moves at rest.

   ── ONLY A VOICE MOVES IT ─────────────────────────────────
   Listening opens the microphone only from a press (getUserMedia, an
   AnalyserNode); each frame reads its RMS as 0–1 over 50 dB (−60 dBFS
   is 0) through a noise gate: a floor that falls to the room at once
   and climbs slowly (a steady new noise becomes the room in about 6s),
   opening 8 dB over it, closing under 5 dB, holding 250ms. The level
   rises fast and falls slowly (RISE, FALL a 60fps frame, raised to the
   frame time). A `level` prop takes the mic's place through the same
   gate. A refused, missing, busy or insecure microphone is a state:
   the field says so in cherry, the rim turns cherry with it, and the
   next press asks again.

   ── PRESS OR HOLD ─────────────────────────────────────────
   Tap the mic to start; tap it (or send) to stop. Or hold it past
   HOLD_MS: it listens and stops on release; slide SLIDE_OFF px off to
   cancel. ✕ or Escape cancels. Sound (off unless `sound`): mic-open,
   key, send, cancel, failed. Reduced motion keeps the trace (it is the
   voice) without glints, ghosts or the words' rise. */

import "../foundation.css";
import "./voice-composer.css";
import { type ComponentProps, useEffect, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ease, useLatest, useStill } from "../motion";
import { useSound, wake } from "../sounds";

/* Holding the mic this long means push-to-talk; a shorter press is a tap. */
const HOLD_MS = 320;
/* Sliding this far off the mic (CSS px) while holding cancels; far enough that a wobble never does. */
const SLIDE_OFF = 24;
/* the level's attack and decay per 60fps frame */
const RISE = 0.3;
const FALL = 0.06;
/* the gate, on the 0–1 level over 50 dB (0.1 is 5 dB) */
const GATE_OPEN = 0.16;
const GATE_CLOSE = 0.1;
const GATE_MIN = 0.2;
const GATE_HOLD = 0.25;
const FLOOR_FALL = 0.2;
const FLOOR_RISE = 0.004;
const FLOOR_RISE_OPEN = 0.0008;
const FLOOR_START = 0.5;
const STEADY = 2;
const SPAN = 1.6;
const SAMPLE = 50; // ms per engraved line: 20 a second, 60px of trace a second (the kit's pace)
const FRONT = 0.62; // the front parks here and the talk scrolls under it (the locked look)
const BLOOM = 60; // the front's bloom radius, px: a one-line field (the composer's dictation bloom)
const KEEP = 400; // lines kept: more than the widest field holds
const NOTE = 1800; // ms a hint stays in the field
const LAND = 220; // ms for the words to land: up 4px out of a 4px blur (POLISH, contents across a morph)
const PAD = 6; // the trace's inset in its well, equal on every side (POLISH, one edge): --voice-composer-pad

type Rgb = [number, number, number];
type Gate = { floor: number; open: boolean; hold: number; age: number };
type Mic =
  | ""
  | "asking"
  | "live"
  | "writing"
  | "denied"
  | "missing"
  | "busy"
  | "insecure"
  | "failed"
  | "unheard"
  | "unsent";
/* the analyser's buffer type, read from the DOM's own signature: compiles before and after TypeScript 5.7 */
type Samples = Parameters<AnalyserNode["getFloatTimeDomainData"]>[0];

export type VoiceComposerLabels = {
  attach?: string;
  message?: string;
  speak?: string;
  send?: string;
  cancel?: string;
  listening?: string;
  /** shown in the field and said when the microphone is refused */
  denied?: string;
  /** shown in the field and said when there is no microphone */
  noMic?: string;
  /** shown in the field and said when another app holds the microphone */
  busy?: string;
  /** shown in the field and said on a page without HTTPS, where browsers offer no microphone */
  insecure?: string;
  /** shown in the field and said when the microphone opened but its audio couldn't be read */
  failed?: string;
  /** shown in the field and said when `onSend` or `onVoice` answers false or fails */
  unsent?: string;
  /** the mic key while it listens: a press ends the take */
  stop?: string;
  /** beside the trace while the browser asks for the microphone */
  allow?: string;
  /** beside the trace while `transcribe` runs */
  writing?: string;
  /** shown in the field and said when `transcribe` fails */
  unheard?: string;
  /** shown in the field when send is pressed with nothing to send */
  empty?: string;
};
/** Root `data-mic`: the microphone's word, `writing` while `transcribe` runs, or a send that wasn't taken. */
export type VoiceComposerMic = Mic;

/* The root is a <div>: its other attributes, handlers and ref pass through. */
export type VoiceComposerProps = Omit<ComponentProps<"div">, "children" | "onCancel" | "defaultValue"> & {
  /** Controlled: the field's text (pair it with `onValueChange`). Leave it out and the composer keeps its own. */
  value?: string;
  /** The field's text at first, when `value` is left out: a draft to prefill. */
  defaultValue?: string;
  /** Called with the field's text whenever it changes: typing, words landing, the clear on a send. */
  onValueChange?: (value: string) => void;
  /** Out of use for a moment (a reply streaming): the field is read-only and the keys ignore presses, all still focusable. */
  disabled?: boolean;
  /** The field's name, so a `<form>` posts the text. */
  name?: string;
  /** Your own input level 0..1 (an RMS or peak amplitude), through the same noise gate: a number, or a function
      read every frame. Without it the composer opens the microphone itself while listening. */
  level?: number | (() => number);
  /** Called when listening starts. */
  onStart?: () => void;
  /** Called with the microphone's stream once it is open, to record it; the composer stops its tracks when listening ends. */
  onStream?: (stream: MediaStream) => void;
  /** Called with the seconds spoken when a voice message is sent (without `transcribe`). Return a promise to show the
      send as busy until it settles; resolve `false`, reject or throw, and the field says it wasn't sent. */
  onVoice?: (seconds: number) => unknown;
  /** Called with the text when a typed message is sent. Return a promise as for `onVoice`;
      a typed message that wasn't sent comes back into an empty field, to try again. */
  onSend?: (text: string) => unknown;
  /** Called when listening is cancelled. */
  onCancel?: () => void;
  /** Called by the + key. Without it, the + key is not shown. */
  onAttach?: () => void;
  /** Dictation: turns the take (its recording) into words; resolve with the text and it lands in the field.
      Without it, a take is sent as a voice message (`onVoice`). */
  transcribe?: (audio: Blob) => unknown;
  placeholder?: string;
  labels?: VoiceComposerLabels;
  /** Tones for listen, stop, send and cancel: true, or a volume 0–1. Off by default. */
  sound?: boolean | number;
  /** Light the trace with the accent (`--mu-signal`) instead of the kit's mint. */
  accent?: boolean;
};

const WHITE: Rgb = [255, 255, 255];
const hex = (v: number) =>
  Math.round(Math.max(0, Math.min(255, v)))
    .toString(16)
    .padStart(2, "0");
const C = (c: Rgb, a: number) => `#${hex(c[0])}${hex(c[1])}${hex(c[2])}${hex(a * 255)}`;
const mix = ([r, g, b]: Rgb, [R, G, B]: Rgb, t: number): Rgb => [r + (R - r) * t, g + (G - g) * t, b + (B - b) * t];
const hsh = (a: number, b: number) => {
  let h = (a * 374761393 + b * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
/* any CSS colour (a hex, the host's oklch accent) as channels: drawn once into one pixel */
let px: CanvasRenderingContext2D | null | undefined;
const chan = (c: string): Rgb => {
  px ??= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!px) return WHITE;
  px.clearRect(0, 0, 1, 1);
  px.fillStyle = c || "currentColor";
  px.fillRect(0, 0, 1, 1);
  const [r = 0, g = 0, b = 0] = px.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
};

export function VoiceComposer({
  value,
  defaultValue = "",
  onValueChange,
  disabled,
  name,
  level,
  onStart,
  onStream,
  onVoice,
  onSend,
  onCancel,
  onAttach,
  transcribe,
  placeholder = "Ask anything",
  labels = {},
  sound,
  className,
  accent = false,
  ref,
  ...rest
}: VoiceComposerProps) {
  const L = {
    attach: "Attach",
    message: "Message",
    speak: "Speak",
    send: "Send",
    cancel: "Cancel",
    listening: "Listening",
    denied: "Microphone is blocked",
    noMic: "No microphone found",
    busy: "Microphone is in use",
    insecure: "Microphone needs HTTPS",
    failed: "Microphone didn't start",
    unsent: "Message not sent",
    stop: "Stop",
    allow: "Allow the microphone",
    writing: "Writing it down",
    unheard: "Didn't catch that",
    empty: "Type, or press the mic",
    ...labels,
  };
  const still = useStill();
  const sfx = useSound(sound);
  const [listening, setListening] = useState(false);
  const [own, setOwn] = useState(defaultValue);
  /* controlled (`value`) or its own; every change is told, never the prop's own echo */
  const text = value ?? own;
  const was = useLatest({ text, onValueChange });
  const setText = (t: string) => {
    setOwn(t);
    if (t !== was.current.text) was.current.onValueChange?.(t);
  };
  const [secs, setSecs] = useState(0);
  const [sending, setSending] = useState(0);
  const [mic, setMic] = useState<Mic>("");
  const [flying, setFlying] = useState(false);
  const [inView, setInView] = useState(true);
  const [arming, setArming] = useState(false);
  const [hint, setHint] = useState(false);
  const [ghost, setGhost] = useState<{ k: number; t: string } | null>(null);
  /* a resize or a theme change repaints the trace */
  const [rig, setRig] = useState(0);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const cv = useRef<HTMLCanvasElement>(null);
  const note = useRef<HTMLSpanElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const leftKey = useRef<HTMLButtonElement>(null);
  const micKey = useRef<HTMLButtonElement>(null);
  /* the take: its lines, the smoothed level, the gate, and the microphone's graph and recorder while open */
  const take = useRef({
    hist: [] as number[],
    v: 0,
    t0: 0,
    gate: { floor: FLOOR_START, open: false, hold: 0, age: 0 } as Gate,
    input: null as { an: AnalyserNode; buf: Samples; ctx: AudioContext } | null,
    mr: undefined as MediaRecorder | undefined,
    chunks: [] as Blob[],
  });
  const job = useRef(0);
  const holdTimer = useRef(0);
  const hintTimer = useRef(0);
  /* a listen is on: turned by start, cancel and the stop themselves, so each ends a listen once */
  const active = useRef(false);
  const press = useRef<{ held: boolean; off: boolean } | null>(null);
  const external = level !== undefined;
  const live = external || mic === "live";
  const on = useLatest({ level, onStream, transcribe, still });
  useEffect(
    () => () => {
      clearTimeout(holdTimer.current);
      clearTimeout(hintTimer.current);
    },
    [],
  );

  /* the host's answer: busy until it settles; false, a rejection or a throw is "not sent" */
  const deliver = (run: () => unknown, back = "") => {
    setSending((n) => n + 1);
    new Promise((resolve) => resolve(run()))
      .then(
        (v) => v !== false,
        () => false,
      )
      .then((ok) => {
        setSending((n) => n - 1);
        if (ok) return;
        setMic("unsent");
        // back in the field, before anything typed since
        if (back) setText([back, was.current.text].filter((t) => t.trim()).join(" "));
      });
  };

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const bump = () => setRig((r) => r + 1);
    const io = new IntersectionObserver(([e]) => setInView(Boolean(e?.isIntersecting)));
    io.observe(el);
    const ro = new ResizeObserver(bump);
    ro.observe(el);
    const mo = new MutationObserver(bump);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", bump);
    return () => {
      io.disconnect();
      ro.disconnect();
      mo.disconnect();
      mq.removeEventListener("change", bump);
    };
  }, []);

  const writing = mic === "writing";
  const shown = listening || flying || writing;

  /* ── the trace: a line a SAMPLE while it listens; drawn once otherwise ── */
  // biome-ignore lint/correctness/useExhaustiveDependencies: the take, a resize, a theme (rig) or the accent repaint it
  useEffect(() => {
    const el = cv.current;
    const host = root.current;
    if (!el || !host || !shown) return;
    const cs = getComputedStyle(host);
    const read = (n: string) => cs.getPropertyValue(`--voice-composer-${n}`).trim();
    const P = {
      light: chan(read("light")),
      ink: chan(read("ink")),
      glow: parseFloat(read("glow")) || 0,
      add: read("blend") === "lighter",
    };
    const t = take.current;
    const run = listening && inView;
    let raf = 0;
    let last = 0;
    let acc = 0;
    /* the input level now, through the noise gate (header: ONLY A VOICE MOVES IT) */
    const heard = (f: number) => {
      const l = on.current.level;
      const ext = typeof l === "function" ? l() : l;
      const m = t.input;
      let x = 0;
      if (ext !== undefined) x = (20 * Math.log10(Math.max(1e-6, ext)) + 60) / 50;
      else if (m) {
        m.an.getFloatTimeDomainData(m.buf);
        let sum = 0;
        for (const v of m.buf) sum += v * v;
        x = (10 * Math.log10(sum / m.buf.length + 1e-12) + 60) / 50;
      }
      x = clamp01(x);
      const g = t.gate;
      /* a voice dips between words; a level open and steady past STEADY is the room (a fan, music) */
      g.age = g.open ? g.age + f / 60 : 0;
      const k = x < g.floor ? FLOOR_FALL : g.open && g.age < STEADY ? FLOOR_RISE_OPEN : FLOOR_RISE;
      g.floor += (x - g.floor) * (1 - (1 - k) ** f);
      if (x > Math.max(GATE_MIN, g.floor + GATE_OPEN)) g.open = true;
      g.hold = x > g.floor + GATE_CLOSE ? GATE_HOLD : g.hold - f / 60;
      if (g.hold <= 0) g.open = false;
      return g.open ? clamp01((x - g.floor - GATE_CLOSE) * SPAN) : 0;
    };
    const frame = (now: number) => {
      const f = last ? Math.min(2.5, (now - last) / 16.67) : 1;
      if (run && live && last) {
        const x = heard(f);
        t.v += (x - t.v) * (1 - (1 - (x > t.v ? RISE : FALL)) ** f);
        acc += now - last;
        while (acc >= SAMPLE) {
          acc -= SAMPLE;
          t.hist.push(t.v);
          if (t.hist.length > KEEP) t.hist.shift();
        }
        t.t0 ||= now;
        setSecs(Math.floor((now - t.t0) / 1000));
      }
      last = now;
      paint(el, t.hist, P, run && live, now, on.current.still, note.current?.offsetWidth ?? 0);
      if (run) raf = requestAnimationFrame(frame);
    };
    frame(performance.now());
    return () => cancelAnimationFrame(raf);
  }, [shown, listening, live, inView, rig, accent, mic, on]);

  /* off screen the loop pauses, and the audio graph with it */
  // biome-ignore lint/correctness/useExhaustiveDependencies: mic is the trigger: the context exists once it is live
  useEffect(() => {
    const ctx = take.current.input?.ctx;
    if (ctx) (inView ? ctx.resume() : ctx.suspend()).catch(() => {});
  }, [inView, mic]);

  const start = () => {
    job.current++;
    const t = take.current;
    t.hist = [];
    t.v = 0;
    t.t0 = 0;
    t.gate = { floor: FLOOR_START, open: false, hold: 0, age: 0 };
    setFlying(false);
    setHint(false);
    setMic(external ? "" : "asking");
    /* the field hides while listening; focus left in it goes to the mic */
    if (document.activeElement === field.current) micKey.current?.focus();
    sfx("mic-open");
    setSecs(0);
    setListening(true);
    /* at once, so a release before React commits still ends it */
    active.current = true;
    onStart?.();
  };
  /* a listen ends once: a refusal mid-hold, then the release, cancels only the first time */
  const cancel = (failed?: boolean) => {
    if (!active.current) return;
    active.current = false;
    if (press.current) press.current.off = true;
    take.current.mr?.stop();
    take.current.mr = undefined;
    /* the ✕ key turns back into + (or hides): keep the keyboard on the mic */
    if (document.activeElement === leftKey.current) micKey.current?.focus();
    sfx(failed ? "failed" : "cancel");
    setListening(false);
    onCancel?.();
  };
  const cancelRef = useLatest(cancel);

  /* ── the microphone: open while listening, unless a `level` is given ── */
  useEffect(() => {
    if (!listening || external) return;
    const t = take.current;
    let gone = false;
    let stream: MediaStream | undefined;
    let ctx: AudioContext | undefined;
    const close = () => {
      for (const k of stream?.getTracks() ?? []) k.stop();
      ctx?.close().catch(() => {});
    };
    const fail = (why: Mic) => {
      setMic(why);
      cancelRef.current(true);
    };
    const md = navigator.mediaDevices;
    (md
      ? md.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } })
      : Promise.reject(Error())
    ).then(
      (s) => {
        stream = s;
        if (gone) return close();
        try {
          const Ctor =
            window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
          ctx = new Ctor();
          const an = ctx.createAnalyser();
          an.fftSize = 1024;
          ctx.createMediaStreamSource(s).connect(an);
          t.input = { an, buf: new Float32Array(an.fftSize) as Samples, ctx };
          if (on.current.transcribe) {
            const mr = new MediaRecorder(s);
            t.chunks = [];
            mr.ondataavailable = (e) => t.chunks.push(e.data);
            mr.start();
            t.mr = mr;
          }
        } catch {
          /* no Web Audio, or a stream it can't take (Firefox, a sample-rate mismatch) */
          close();
          return fail("failed");
        }
        setMic("live");
        on.current.onStream?.(s);
      },
      (e: Error) => {
        /* refused (or a policy says no) is blocked; in use elsewhere is busy; a page without HTTPS is insecure */
        if (!gone)
          fail(
            window.isSecureContext === false
              ? "insecure"
              : e.name === "NotAllowedError" || e.name === "SecurityError"
                ? "denied"
                : e.name === "NotReadableError"
                  ? "busy"
                  : "missing",
          );
      },
    );
    return () => {
      gone = true;
      t.input = null;
      close();
      setMic((m) => (m === "asking" || m === "live" ? "" : m));
    };
  }, [listening, external, on, cancelRef]);
  /* the take ends: written into the field with `transcribe`, else sent as a voice message */
  const finish = () => {
    if (!active.current) return;
    /* nothing heard yet (the microphone is still being asked for): nothing to keep */
    if (!live) return cancel();
    active.current = false;
    const t = take.current;
    const write = transcribe;
    setListening(false);
    if (!write) {
      sfx("send");
      if (!still) setFlying(true);
      const spokenFor = t.t0 ? Math.floor((performance.now() - t.t0) / 1000) : 0;
      return deliver(() => onVoice?.(spokenFor));
    }
    sfx("key");
    setMic("writing");
    const id = ++job.current;
    const got = (audio: Blob) =>
      new Promise((resolve) => resolve(write(audio))).then(
        (w) => {
          if (id !== job.current) return;
          setMic("");
          if (typeof w !== "string" || !w) return;
          const cur = was.current.text.trimEnd();
          setText(cur ? `${cur} ${w}` : w);
          const el = field.current;
          el?.focus();
          if (!on.current.still)
            el?.animate([{ opacity: 0, transform: "translateY(4px)", filter: "blur(4px)" }, {}], {
              duration: LAND,
              easing: `cubic-bezier(${ease.out})`,
            });
        },
        () => {
          if (id !== job.current) return;
          setMic("unheard");
          sfx("failed");
        },
      );
    const mr = t.mr;
    t.mr = undefined;
    if (mr && mr.state !== "inactive") {
      mr.onstop = () => got(new Blob(t.chunks, { type: mr.mimeType }));
      mr.stop();
    } else got(new Blob());
  };

  /* Escape cancels listening, wherever focus is; captured first and taken, so a dialog around it stays open */
  useEffect(() => {
    if (!listening) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      e.preventDefault();
      cancelRef.current();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [listening, cancelRef]);

  const sendText = () => {
    const t = text.trim();
    if (disabled) return;
    /* the next press clears a failure's words */
    setMic("");
    if (!t) {
      /* a press with nothing to send says what to do */
      setHint(true);
      clearTimeout(hintTimer.current);
      hintTimer.current = window.setTimeout(() => setHint(false), NOTE);
      return;
    }
    sfx("send");
    /* in a <form>, the text posts (under `name`) before the field clears */
    field.current?.form?.requestSubmit();
    if (!still) setGhost({ k: Date.now(), t: text });
    setText("");
    deliver(() => onSend?.(t), t);
  };

  const typed = text.trim().length > 0;
  /* a failure's words are the label of its name (missing reads noMic); the working states have none */
  const notice = /^(asking|live|writing|)$/.test(mic)
    ? ""
    : ((L as Record<string, string | undefined>)[mic === "missing" ? "noMic" : mic] ?? "");
  const busy = disabled && !listening;

  return (
    <div
      {...rest}
      ref={root}
      data-mu
      data-slot="voice-composer"
      data-listening={listening || undefined}
      data-arming={arming || undefined}
      data-flying={flying || undefined}
      data-accent={accent || undefined}
      data-mic={mic || undefined}
      data-pending={sending > 0 || writing || undefined}
      data-error={notice ? true : undefined}
      data-disabled={disabled || undefined}
      data-offscreen={!inView || undefined}
      className={cn("vc", className)}
    >
      {/* its slot is kept even without onAttach, so nothing shifts when Cancel arrives */}
      <button
        ref={leftKey}
        type="button"
        className="vc-key"
        data-empty={(!onAttach && !listening) || undefined}
        tabIndex={!onAttach && !listening ? -1 : 0}
        aria-hidden={(!onAttach && !listening) || undefined}
        aria-label={listening ? L.cancel : L.attach}
        aria-disabled={busy || undefined}
        onClick={() => (listening ? cancel() : busy ? undefined : onAttach?.())}
      >
        <svg viewBox="0 0 16 16" aria-hidden data-on={!listening || undefined}>
          <path d="M8 3v10M3 8h10" />
        </svg>
        <svg viewBox="0 0 16 16" aria-hidden data-on={listening || undefined}>
          <path d="M4.5 4.5l7 7M11.5 4.5l-7 7" />
        </svg>
      </button>
      <div className="vc-field" data-trace={shown || undefined}>
        {/* its focus is the card's hairline a step up (CSS), never a ring a click would leave */}
        <input
          data-optical="focus"
          ref={field}
          className="vc-input"
          aria-label={L.message}
          placeholder={notice || (hint ? L.empty : placeholder)}
          value={text}
          name={name}
          tabIndex={shown ? -1 : 0}
          aria-hidden={shown || undefined}
          aria-disabled={disabled || undefined}
          readOnly={shown || disabled}
          onChange={(e) => {
            setText(e.target.value);
            setMic("");
            setHint(false);
          }}
          onKeyDown={(e) => {
            if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
            /* the browser's own submit would post the field after it clears */
            e.preventDefault();
            sendText();
          }}
        />
        {ghost && (
          <span key={ghost.k} className="vc-ghost" aria-hidden onAnimationEnd={() => setGhost(null)}>
            {ghost.t}
          </span>
        )}
        {shown && (
          <>
            <canvas
              ref={cv}
              className="vc-trace"
              aria-hidden
              onAnimationEnd={(e) => e.animationName === "vc-out" && setFlying(false)}
            />
            <span ref={note} className="vc-note" data-tone={mic === "asking" ? "amber" : writing ? "lilac" : undefined}>
              {mic === "asking"
                ? L.allow
                : writing
                  ? L.writing
                  : `${Math.floor(secs / 60)}:${`${secs % 60}`.padStart(2, "0")}`}
            </span>
          </>
        )}
      </div>
      <button
        ref={micKey}
        type="button"
        className="vc-key"
        data-slot="mic"
        aria-label={listening ? L.stop : L.speak}
        aria-pressed={listening}
        aria-disabled={((disabled || writing) && !listening) || undefined}
        onPointerDown={(e) => {
          /* a press whose click never reached the key is forgotten, so it can't swallow this one */
          press.current = null;
          if (listening || writing || e.button !== 0 || disabled) return;
          const p = { held: false, off: false };
          press.current = p;
          if (sound) wake();
          e.currentTarget.setPointerCapture(e.pointerId);
          setArming(true);
          holdTimer.current = window.setTimeout(() => {
            p.held = true;
            setArming(false);
            start();
          }, HOLD_MS);
        }}
        onPointerMove={(e) => {
          const p = press.current;
          if (!p || p.off) return;
          const r = e.currentTarget.getBoundingClientRect();
          const dx = Math.max(r.left - e.clientX, 0, e.clientX - r.right);
          const dy = Math.max(r.top - e.clientY, 0, e.clientY - r.bottom);
          if (Math.hypot(dx, dy) <= SLIDE_OFF) return;
          p.off = true;
          clearTimeout(holdTimer.current);
          setArming(false);
          if (p.held) cancel();
        }}
        onPointerUp={() => {
          clearTimeout(holdTimer.current);
          setArming(false);
          const p = press.current;
          if (p?.held && !p.off) finish();
        }}
        onPointerCancel={() => {
          const p = press.current;
          press.current = null;
          clearTimeout(holdTimer.current);
          setArming(false);
          if (p?.held && !p.off) cancel();
        }}
        onClick={(e) => {
          /* a hold, or a press slid off the key, is already handled (a keyboard click has detail 0) */
          const p = press.current;
          press.current = null;
          if (e.detail > 0 && p && (p.held || p.off)) return;
          if (listening) finish();
          else if (!disabled && !writing) start();
        }}
      >
        <svg viewBox="0 0 16 16" aria-hidden>
          <path d="M8 2.5a2 2 0 012 2v3.5a2 2 0 01-4 0V4.5a2 2 0 012-2zM4.5 7.5a3.5 3.5 0 007 0M8 11v2.5" />
        </svg>
      </button>
      <button
        type="button"
        className="vc-send"
        aria-label={L.send}
        aria-busy={sending > 0 || undefined}
        aria-disabled={busy || writing || undefined}
        data-blank={(!listening && !typed) || undefined}
        onClick={() => (listening ? finish() : writing ? undefined : sendText())}
      >
        <svg viewBox="0 0 16 16" aria-hidden>
          <path d="M8 13V3M3.5 7.5L8 3l4.5 4.5" />
        </svg>
      </button>
      <span className="vc-sr" aria-live="polite">
        {listening ? (live ? L.listening : "") : writing ? L.writing : notice}
      </span>
    </div>
  );
}

/* ── painting: the engraved trace, newest at the front ───────────── */
type Paint = { light: Rgb; ink: Rgb; glow: number; add: boolean };
function paint(
  el: HTMLCanvasElement,
  hist: number[],
  P: Paint,
  on: boolean,
  now: number,
  still: boolean,
  room: number,
) {
  const D = devicePixelRatio || 1;
  const W = el.clientWidth;
  const H = el.clientHeight;
  /* assigning a canvas's size clears it, even to the same value: only on a real change */
  if (el.width !== Math.round(W * D) || el.height !== Math.round(H * D)) {
    el.width = Math.round(W * D);
    el.height = Math.round(H * D);
  }
  const g = el.getContext("2d");
  if (!g) return;
  g.setTransform(D, 0, 0, D, 0, 0);
  g.clearRect(0, 0, W, H);
  const m = Math.round(H / 2);
  const n = hist.length;
  /* the quiet field stops short of the time, which keeps a strip of its own (words never sit on the trace);
     the front parks at FRONT, or short of the time on a narrow field */
  const end = W - (room ? room + 10 + PAD : PAD) - 1;
  const fx = Math.min(PAD - 3 + n * 3, Math.round(Math.min(W * FRONT, end - 24)));
  const quiet = P.add ? WHITE : P.ink;
  g.globalCompositeOperation = P.add ? "lighter" : "source-over";
  for (let i = n - 1, x = fx; i >= 0 && x >= PAD; i--, x -= 3) {
    const l = hist[i] ?? 0;
    if (l < 0.02) {
      /* nothing heard: the unlit field */
      g.fillStyle = C(quiet, P.add ? 0.06 : 0.08);
      g.fillRect(x, m - 1, 1, 2);
      continue;
    }
    const d = fx - x;
    const h = Math.max(1, (Math.min(1, l * 1.4) * (H - 2 * PAD - 2)) / 2);
    const c = P.add && on ? mix(P.light, WHITE, Math.exp(-d / 30) * 0.8) : P.light;
    const a = 0.3 + 0.7 * Math.exp(-d / 320);
    g.fillStyle = C(c, a);
    g.fillRect(x, m - h, 1, h * 2);
    /* the ends catch the light: a 1.5px cap, 50% lighter by night */
    g.fillStyle = C(P.add ? mix(c, WHITE, 0.5) : c, Math.min(1, a * 1.2));
    g.fillRect(x - 0.25, m - h - 0.75, 1.5, 1.5);
    g.fillRect(x - 0.25, m + h - 0.75, 1.5, 1.5);
  }
  for (let x = fx + 3; x <= end; x += 3) {
    g.fillStyle = C(quiet, (P.add ? 0.05 : 0.08) + (on && !still && hsh(x, Math.floor(now / 300)) > 0.985 ? 0.3 : 0));
    g.fillRect(x, m - 1, 1, 2);
  }
  if (!on) return;
  /* the front: a white 2px edge (the light itself by day) with a bloom in the light */
  /* the bloom is an ellipse held inside the well's inset, so no light touches its frame */
  const q = g.createRadialGradient(0, 0, 0, 0, 0, BLOOM);
  q.addColorStop(0, P.add ? C(WHITE, 0.5 * P.glow) : C(P.light, 0.22 * P.glow));
  q.addColorStop(0.18, C(P.light, 0.25 * P.glow));
  q.addColorStop(1, C(P.light, 0));
  g.fillStyle = q;
  g.translate(fx, m);
  g.scale(1, (m - PAD) / BLOOM);
  g.fillRect(-BLOOM, -BLOOM, BLOOM * 2, BLOOM * 2);
  g.setTransform(D, 0, 0, D, 0, 0);
  g.fillStyle = P.add ? C(WHITE, 0.95) : C(P.light, 1);
  g.fillRect(fx - 1, PAD, 2, H - 2 * PAD);
}
