"use client";

/* ══ Hold button · Meter family ══════════════════════════════════
   Hold to confirm: a pill that holds a liquid of light with a real
   surface. Press and hold (pointer, Space or Enter) and the liquid rises
   over `holdMs`, linear because it is progress; let go early and it
   drains with a slosh that settles; reach the top and `onConfirm` runs
   (a promise shows busy, then done or failed). With `progress` it is a
   progress button instead: the level follows the prop (upload, publish).

   Geometry (METER-FAMILY.md): the body is a pill, lg 50 (--mu-control-lg),
   md 16, sm 8, or a round key at --mu-control-sm (36). The liquid sits in
   a well inset 4 (lg) or 2 with radius h/2 − inset, concentric.

   The surface is one path, drawn from the level, a tilt and a chop:
   y(x) = (1 − level)·h + tilt·(x − w/2)/w + chop·(2.2·sin(6x/w + φ) + 1.2·sin(13x/w − 0.7φ))
   (the locked film's liquid). The tilt is a damped spring (ω
   OMEGA a frame, damping DAMP): letting go early sets it to SLOSH × the
   level × h, so a fuller button sloshes harder. The chop is the energy of
   a moving level: it rises while the level moves and coasts to 0 over
   COAST frames (1.2s), then the frame loop stops: rest is still.
   The words over the liquid are a second copy in the light ink, cut at
   the surface, so they turn as the liquid passes them.

   Reduced motion: the level is shown flat, no slosh or chop; a hold still
   fills (it is the measure), a cancel drains at once. */

import "../foundation.css";
import "./hold-button.css";
import { useInView } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { useLatest, useStill } from "../motion";

export type HoldState = "idle" | "holding" | "busy" | "done" | "failed";
export type HoldButtonLabels = {
  /** While held. */
  holding?: string;
  /** While `onConfirm`'s promise runs. */
  busy?: string;
  done?: string;
  failed?: string;
  /** In progress mode, while it runs: "{n}" is the percent. */
  progress?: string;
  /** After a press too short to hold, for TAP_MS: how to use it. */
  tap?: string;
};

export type HoldButtonProps = Omit<ComponentProps<"button">, "children"> & {
  /** The words at rest ("Hold to delete"). */
  children?: ReactNode;
  /** How long the hold takes, ms. */
  holdMs?: number;
  /** The work, run when the hold completes. Return a promise: it shows busy until it resolves (done) or rejects (failed). */
  onConfirm?: () => unknown;
  /** 0–1: a progress button, whose level follows this instead of a hold. */
  progress?: number;
  /** lg 50px, md 16px, sm 8px. */
  size?: "lg" | "md" | "sm";
  /** A round key at --mu-control-sm (36px); its words are its accessible name. */
  round?: boolean;
  /** The liquid's light. */
  tone?: "danger" | "info" | "success";
  labels?: HoldButtonLabels;
};

const OMEGA = 0.2; // the slosh's angular speed a frame: a 0.5s swing, a cup's, not a bathtub's
const DAMP = 0.085; // its damping a frame: it settles in about a second
const SLOSH = 0.55; // the first swing, as a share of the level × the height
const COAST = 72; // frames the chop coasts down after the level stops (1.2s)
const GLIDE = 0.86; // the share of the gap left each frame when the level glides (about spring.glide's 0.3s)
const TAP = 0.2; // a let-go under a fifth full (0.3s of a 1.5s hold) was a tap, not a hold: say how to use it
const TAP_MS = 1600; // long enough to read "Press and hold" once

export function HoldButton({
  children,
  holdMs = 1500,
  onConfirm,
  progress,
  size = "lg",
  round,
  tone,
  labels,
  className,
  disabled,
  ref,
  ...rest
}: HoldButtonProps) {
  const still = useStill();
  const root = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLButtonElement, []);
  const well = useRef<HTMLSpanElement>(null);
  const body = useRef<SVGPathElement>(null);
  const line = useRef<SVGPathElement>(null);
  const lit = useRef<HTMLSpanElement>(null);
  const grad = useId();
  const seen = useInView(root);
  const [state, setState] = useState<HoldState>("idle");
  const [tap, setTap] = useState(false);
  const mode = progress === undefined ? "hold" : "progress";
  const p = Math.min(1, Math.max(0, progress ?? 0));
  const shownState: HoldState = mode === "progress" ? (p >= 1 ? "done" : p > 0 ? "busy" : "idle") : state;
  /* the level's target when nobody holds: full while busy or done, else the progress or empty */
  const target = mode === "progress" ? p : state === "busy" || state === "done" ? 1 : 0;

  const k = useRef({
    level: target,
    tilt: 0,
    v: 0,
    chop: 0,
    phase: 0,
    raf: 0,
    last: 0,
    w: 0,
    h: 0,
    held: false,
    t: 0,
  }).current;
  const live = useLatest({ target, still, seen, holdMs, onConfirm });

  const draw = () => {
    const { w, h, level, tilt, chop, phase } = k;
    if (!w || !body.current || !line.current) return;
    const base = h * (1 - level);
    /* a film of liquid can't wave taller than it is deep: near empty (and full) the tilt and chop
       shrink with the depth, so a drained well is clean the moment the level lands, never a sliver */
    const depth = Math.min(1, (Math.min(level, 1 - level) * h) / 6);
    const step = Math.max(4, w / 40);
    let d = "";
    for (let x = -step; x <= w + step; x += step) {
      const y =
        base +
        depth *
          ((tilt * (x - w / 2)) / w +
            chop * (2.2 * Math.sin((6 * x) / w + phase) + 1.2 * Math.sin((13 * x) / w - 0.7 * phase)));
      d += `${d ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`;
    }
    line.current.setAttribute("d", d);
    // the surface line only exists while there is a surface: at empty and full it would be a stray lit edge
    line.current.style.opacity = Math.max(0, Math.min(1, Math.min(level, 1 - level) * 14)).toFixed(2);
    body.current.setAttribute("d", `${d}L${w + step},${h + 4}L${-step},${h + 4}Z`);
    lit.current?.style.setProperty("--hold-button-y", `${(base + (well.current?.offsetTop ?? 0)).toFixed(1)}px`);
  };

  const tick = (now: number) => {
    const L = live.current;
    const dt = k.last ? Math.min(2.5, (now - k.last) / (1000 / 60)) : 1;
    k.last = now;
    const from = k.level;
    if (k.held) {
      k.level = Math.min(1, k.level + (dt * 1000) / 60 / L.holdMs);
      if (k.level >= 1) complete();
    } else {
      k.level += (L.target - k.level) * (1 - GLIDE ** dt);
      if (L.still || Math.abs(L.target - k.level) < 0.002) k.level = L.target;
    }
    const moving = Math.abs(k.level - from) > 1e-5;
    if (L.still) k.tilt = k.v = k.chop = 0;
    else {
      k.chop = moving ? Math.min(1, k.chop + dt / 12) : Math.max(0, k.chop - dt / COAST);
      k.v += (-OMEGA * OMEGA * k.tilt - DAMP * k.v) * dt;
      k.tilt += k.v * dt;
      k.phase += 0.13 * dt * k.chop;
      if (Math.abs(k.tilt) < 0.05 && Math.abs(k.v) < 0.02) k.tilt = k.v = 0;
    }
    draw();
    k.raf = k.held || moving || k.chop > 0 || k.tilt ? requestAnimationFrame(tick) : 0;
  };
  /* off screen nothing runs: the level lands and is drawn once */
  const wake = () => {
    if (k.raf) return;
    if (!live.current.seen) {
      if (!k.held) k.level = live.current.target;
      k.tilt = k.v = k.chop = 0;
      return draw();
    }
    k.last = 0;
    k.raf = requestAnimationFrame(tick);
  };
  /* measure the well and draw; stop the loop and the tap hint: read through `fx`, so the effects below see the latest closures */
  const fit = (el: HTMLElement) => {
    k.w = el.offsetWidth;
    k.h = el.offsetHeight;
    draw();
  };
  const halt = () => {
    cancelAnimationFrame(k.raf);
    k.raf = 0;
    clearTimeout(k.t);
  };
  const fx = useLatest({ fit, halt, wake });
  useEffect(() => {
    const el = well.current;
    if (!el) return;
    const { halt } = fx.current; // reads only `k`, the same object for the item's life
    const ro = new ResizeObserver(() => fx.current.fit(el));
    fx.current.fit(el);
    ro.observe(el);
    return () => {
      ro.disconnect();
      halt();
    };
  }, [fx]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the loop wakes when what it follows changes, not when its closures do
  useEffect(() => fx.current.wake(), [target, state, seen, still, fx]);

  const complete = () => {
    const L = live.current;
    k.held = false;
    k.v -= 0.12 * k.h; // the last push, a small swing as it tops out
    let out: unknown;
    try {
      out = L.onConfirm?.();
    } catch {
      return setState("failed");
    }
    if (out && typeof (out as Promise<unknown>).then === "function") {
      setState("busy");
      (out as Promise<unknown>).then(
        () => setState("done"),
        () => setState("failed"),
      );
    } else setState("done");
  };
  const busy = shownState === "busy" || shownState === "done" || disabled;
  const start = () => {
    if (mode !== "hold" || busy || k.held) return;
    k.held = true;
    setTap(false);
    setState("holding");
  };
  const stop = () => {
    if (!k.held) return;
    k.held = false;
    k.tilt = SLOSH * k.level * k.h;
    setState("idle");
    if (k.level < TAP) {
      setTap(true);
      clearTimeout(k.t);
      k.t = window.setTimeout(() => setTap(false), TAP_MS);
    }
  };
  const key = (e: KeyboardEvent, down: boolean) => {
    if (mode !== "hold" || (e.key !== " " && e.key !== "Enter")) return;
    e.preventDefault();
    if (down && !e.repeat) start();
    if (!down) stop();
  };

  const n = Math.round(p * 100);
  const words =
    {
      idle: tap ? (labels?.tap ?? "Press and hold") : children,
      holding: labels?.holding ?? "Keep holding",
      busy: mode === "progress" ? (labels?.progress ?? "{n}%").replace("{n}", String(n)) : (labels?.busy ?? "Working…"),
      done: labels?.done ?? "Done",
      failed: labels?.failed ?? "Didn't work · hold to retry",
    }[shownState] ?? children;
  const name = typeof words === "string" ? words : undefined;

  return (
    <button
      type="button"
      {...rest}
      ref={root}
      data-mu
      data-slot="hold-button"
      data-state={shownState}
      data-error={shownState === "failed" || undefined}
      data-size={round ? "key" : size}
      data-tone={tone ?? (mode === "hold" ? "danger" : "info")}
      disabled={disabled}
      aria-label={rest["aria-label"] ?? name}
      aria-busy={shownState === "busy" || undefined}
      aria-disabled={shownState === "busy" || undefined}
      className={cn("hold-button", className)}
      onPointerDown={(e) => {
        rest.onPointerDown?.(e);
        if (e.button) return;
        e.currentTarget.setPointerCapture(e.pointerId);
        start();
      }}
      onPointerUp={(e) => {
        rest.onPointerUp?.(e);
        stop();
      }}
      onPointerCancel={stop}
      onLostPointerCapture={stop}
      onBlur={(e) => {
        rest.onBlur?.(e);
        stop();
      }}
      onKeyDown={(e) => {
        rest.onKeyDown?.(e);
        key(e, true);
      }}
      onKeyUp={(e) => {
        rest.onKeyUp?.(e);
        key(e, false);
      }}
      onClick={(e) => {
        if (shownState === "busy") return;
        rest.onClick?.(e);
      }}
      onContextMenu={(e) => {
        if (mode === "hold") e.preventDefault(); // a long press on a phone holds, it doesn't open a menu
        rest.onContextMenu?.(e);
      }}
    >
      <span className="hb-body">
        <span ref={well} className="hb-well">
          <svg aria-hidden className="hb-liquid">
            <defs>
              <linearGradient id={grad} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" className="hb-s0" />
                <stop offset="0.45" className="hb-s1" />
                <stop offset="1" className="hb-s2" />
              </linearGradient>
            </defs>
            <path ref={body} fill={`url(#${grad})`} />
            <path ref={line} className="hb-line" />
          </svg>
        </span>
        <span className="hb-words" aria-hidden>
          <span key={`a${shownState}${tap}`}>{words}</span>
          <span ref={lit} key={`b${shownState}${tap}`} className="hb-lit">
            {words}
          </span>
        </span>
      </span>
      <span role="status" className="sr-only">
        {shownState === "holding" || (shownState === "idle" && !tap) ? "" : name}
      </span>
    </button>
  );
}
