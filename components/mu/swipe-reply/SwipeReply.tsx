"use client";

/* ══ Swipe reply ═════════════════════════════════════════════
   Drag a message aside: a reply arrow buds from its tail, and letting go carries a quote of it down into your composer.

   The message is one soft body. Its shapes (the body, the bud, the
   neck between them, the falling drop and its strand) are plain divs
   moved by transform inside one wrapper whose SVG filter blurs them
   together and thresholds the alpha back to a crisp edge, so what
   touches merges like a liquid. The words and the arrow sit on a layer
   above, never inside the filter, so they are never smeared.

   Numbers:
   - BLUR 8: the body is 44 tall; 8 joins a bead within about 10px
     (1.2 × blur) of the body and keeps the pill's corners round.
   - The bud is 32 (a bead, never a control) and peels PEEL = 46 from
     the tail at full arm, so its edge sits 14 off the body and the
     12-tall neck (28 long) keeps it joined: it reads as grown, not placed.
   - threshold 64: under a thumb's sideways reach, past any accidental
     wobble. Beyond it the drag gives at 0.35 and stops at 1.6 ×.
   - Stretch: the body widens by 8% of the drag on a 200-wide message
     (STRETCH 0.0004 a px, so 4% at the far end), under MOTION's 1.12
     speed-stretch ceiling, and only its shape: the words ride.
   - The arrow reveals with the distance: the bud and its arrow grow
     from half size with the drag, the arrow fading in from 20% of the
     line; at the line the bud swells once (the landing spring, to about
     1.08) as it turns mint, so arming is felt under the finger.
   - Let go: the body goes home on one spring with mass (380 / 30 / 1,
     ratio 0.77: a hint of give, no wobble), started at the hand's own
     speed (smoothed 0.6 old + 0.4 new); a hand that rested 90ms throws
     nothing, so it never jumps.
   - The hand-off: past the line, a mint drop carrying the arrow leaves
     from where the bud is, on a 0.6s arc (a 16px toss, then the fall)
     into the composer's quote slot, and melts into it (opacity and a
     small spread over the last 15%); the quote is handed over as the
     melt starts, so the drop becomes it. No composer: it buds 36 below
     and pinches off.
   - The strand thins while it stretches (scaleX to 0.45) and snaps back
     up into the body past 70% of the fall: a pinch-off, not a fade.

   Day and night are two rigs on one body (swipe-reply.css). The filter
   also draws night's lit top edge from the merged shape (its flood reads
   --swipe-reply-rim, clear by day), so the light follows the goo.
   At rest nothing moves, so nothing repaints. */

import "../foundation.css";
import "./swipe-reply.css";
import { animate, domAnimation, LazyMotion, useMotionValue, useTransform } from "motion/react";
import * as m from "motion/react-m";
import {
  type ComponentProps,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { spring, useStill } from "../motion";
import { useSound } from "../sounds";

export type SwipeReplyQuote = { author?: string; text: string };
export type SwipeReplySide = "start" | "end";
export type SwipeReplyState = "rest" | "dragging" | "armed" | "carrying";
export type SwipeReplyLabels = { reply: string };

export type SwipeReplyProps = Omit<ComponentProps<"div">, "children"> & {
  /** The message itself: its words, styled however you like. */
  children: ReactNode;
  /** The words carried into the quote. Defaults to the message's text. */
  quote?: string;
  /** Who wrote it, handed back with the quote ("Replying to Kitsu"). */
  author?: string;
  /** Called with the quote when a swipe passes the line, or Reply is pressed. */
  onReply?: (quote: SwipeReplyQuote) => unknown;
  /** How far to drag, in px, before letting go replies. */
  threshold?: number;
  /** Which side the message sits on: start (theirs) swipes toward the end, end (yours) toward the start. */
  side?: SwipeReplySide;
  /** The id of your composer: the quote drop falls into its top edge. */
  composer?: string;
  /** Words, for translation. */
  labels?: Partial<SwipeReplyLabels>;
  disabled?: boolean;
  /** A key when the arrow arms and a swish as the quote leaves: true, or a volume 0–1. Off by default. */
  sound?: boolean | number;
};

const BLUR = 8;
const PEEL = 46;
const NECK = 22;
const GIVE = 0.35;
const REACH = 1.6;
const STRETCH = 0.0004;
const DROP = 40;
const SNAP = { type: "spring", stiffness: 380, damping: 30, mass: 1 } as const; // home, with mass and a hint of give
const LAND = { type: "spring", stiffness: 500, damping: 18, mass: 0.8 } as const; // the bud's swell as it arms
const SWELL = 3; // the swell's kick, scale a second: about 1.08 at its peak
const FLY = { duration: 0.6, ease: [0.45, 0, 0.55, 1] } as const; // the drop's arc into the composer
const ARC = 16; // the toss above the straight line, px
const MELT = 0.85; // the drop melts into the slot over the last 15%, and the quote is handed over then
const REST_MS = 90; // a hand still this long before letting go throws nothing
/* the key's bud grows to the line faster than a glide: a press wants its answer now */
const GROW = { ...spring.glide, visualDuration: 0.2 };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* the arrow: a hook back to the message, drawn on a 24 grid */
const Arrow = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M10 6 4.5 11.5 10 17M5 11.5h8.5a6 6 0 0 1 6 6V19" />
  </svg>
);

export function SwipeReply({
  children,
  quote,
  author,
  onReply,
  threshold = 64,
  side = "start",
  composer,
  labels,
  disabled,
  sound,
  className,
  ref,
  ...rest
}: SwipeReplyProps) {
  const still = useStill();
  const sfx = useSound(sound);
  const words = { reply: "Reply", ...labels };
  const root = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const filter = `${useId().replace(/:/g, "")}-goo`;
  const [state, setState] = useState<SwipeReplyState>("rest");
  /* the filter's reach: the body and its bud at rest, the whole fall while a quote drops */
  const [reach, setReach] = useState({ w: 600, h: 240, top: 0, len: 1 });

  /* d: the drag along the swipe, px (0 at rest); fly: the drop's fall, 0→1 */
  const d = useMotionValue(0);
  const fly = useMotionValue(0);
  const dir = useRef(1); // +1 toward the right, -1 toward the left: from side and writing direction
  const path = useRef({ x0: 0, y0: 0, x1: 0, y1: 0, top: 0, len: 1 });
  const grab = useRef<{ id: number; x: number; t: number; v: number; at: number } | null>(null);
  const pop = useMotionValue(1); // the bud's swell as it arms
  const armed = useRef(false);
  const busy = state === "carrying";

  const arm = useTransform(d, (v) => clamp(v / threshold));
  const bodyX = useTransform(d, (v) => v * dir.current);
  const bodyS = useTransform(d, (v) => Math.min(1.12, 1 + v * STRETCH));
  const budX = useTransform(d, (v) => (v - PEEL * clamp(v / threshold)) * dir.current);
  const budS = useTransform(() => (0.5 + 0.5 * arm.get()) * pop.get());
  const markS = useTransform(() => (0.6 + 0.4 * arm.get()) * pop.get());
  const neckX = useTransform(d, (v) => (v - NECK * clamp(v / threshold)) * dir.current);
  const mark = useTransform(arm, (a) => clamp((a - 0.2) / 0.8));
  const dropX = useTransform(fly, (t) => lerp(path.current.x0, path.current.x1, t));
  const dropY = useTransform(fly, (t) => lerp(path.current.y0, path.current.y1, t) - ARC * 4 * t * (1 - t));
  const dropS = useTransform(fly, (t) => (t < MELT ? lerp(0.8, 1, t / MELT) : 1 + 0.3 * ((t - MELT) / (1 - MELT))));
  const dropO = useTransform(fly, (t) => (t < MELT ? 1 : 1 - (t - MELT) / (1 - MELT)));
  /* the strand: from the body's bottom to the drop, thinning as it stretches; past 70% it snaps */
  const strandY = useTransform(fly, (t) => {
    const p = path.current;
    return Math.max(0, lerp(p.y0, p.y1, t) + DROP / 2 - p.top) / p.len;
  });
  const strandO = useTransform(fly, (t) => (t < 0.7 ? 1 : clamp(1 - (t - 0.7) / 0.12)));
  const strandW = useTransform(fly, (t) => 1 - 0.55 * Math.min(1, t / 0.7));

  const aim = () => {
    const rtl = root.current ? getComputedStyle(root.current).direction === "rtl" : false;
    dir.current = (side === "start" ? 1 : -1) * (rtl ? -1 : 1);
  };

  const reply = () => {
    const el = root.current;
    if (!el) return;
    const note: SwipeReplyQuote = { author, text: (quote ?? text.current?.textContent ?? "").trim() };
    const hand = () => onReply?.(note);
    if (still) {
      hand();
      setState("rest");
      return;
    }
    sfx("swish");
    const box = el.getBoundingClientRect();
    const t = composer ? document.getElementById(composer)?.getBoundingClientRect() : undefined;
    /* it leaves from where the bud is (32 wide, 6 off the bottom), centred on it */
    const bud = Math.max(0, d.get() - PEEL * clamp(d.get() / threshold)) + 16;
    const x0 = (dir.current > 0 ? bud : box.width - bud) - DROP / 2;
    const y0 = box.height - 22 - DROP / 2;
    /* into the composer's quote slot (its top 7 + 52), at the quote's start; with none it buds 36 below */
    const x1 = t ? t.left - box.left + 7 : x0;
    const y1 = t ? t.top - box.top + 7 + 26 - DROP / 2 : box.height + 36;
    const top = box.height - 10;
    path.current = { x0, y0, x1, y1, top, len: Math.max(1, y1 + DROP - top) };
    setReach({
      w: Math.max(box.width, x1 + DROP * 2, 600),
      h: Math.max(240, y1 + DROP * 2),
      top,
      len: path.current.len,
    });
    setState("carrying");
    fly.set(0);
    let handed = false;
    const off = fly.on("change", (v) => {
      if (handed || v < MELT) return;
      handed = true;
      hand();
    });
    animate(fly, 1, FLY).then(() => {
      off();
      if (!handed) hand();
      fly.set(0);
      setState("rest");
    });
  };

  const release = (cancel: boolean) => {
    const go = !cancel && armed.current;
    const g = grab.current;
    grab.current = null;
    armed.current = false;
    /* home at the hand's own speed, unless the hand had come to rest */
    const velocity = g && performance.now() - g.at < REST_MS ? g.v : 0;
    animate(d, 0, still ? { duration: 0 } : { ...SNAP, velocity });
    if (go) reply();
    else setState("rest");
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || busy || e.button !== 0) return;
    aim();
    d.stop();
    grab.current = { id: e.pointerId, x: e.clientX - d.get() * dir.current, t: d.get(), v: 0, at: performance.now() };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const g = grab.current;
    if (!g || g.id !== e.pointerId) return;
    const raw = Math.max(0, (e.clientX - g.x) * dir.current);
    /* tracks the finger exactly up to the line, then gives */
    const v = raw <= threshold ? raw : Math.min(threshold * REACH, threshold + (raw - threshold) * GIVE);
    /* the hand's speed along the swipe, px a second, smoothed (0.6 old + 0.4 new) */
    const now = performance.now();
    const dt = Math.max(1, now - g.at) / 1000;
    g.v = 0.6 * g.v + 0.4 * ((v - g.t) / dt);
    g.t = v;
    g.at = now;
    d.set(v);
    const on = v >= threshold;
    if (on !== armed.current) {
      armed.current = on;
      if (on) {
        sfx("key");
        if (!still) animate(pop, 1, { ...LAND, velocity: SWELL });
      }
      setState(on ? "armed" : "dragging");
    } else if (raw > 4 && state === "rest") setState("dragging");
  };
  const up = (e: PointerEvent<HTMLDivElement>) => {
    if (grab.current?.id === e.pointerId) release(e.type === "pointercancel");
  };

  /* the keyboard path: the bud grows to the line, then the same reply runs */
  const press = () => {
    if (disabled || busy) return;
    aim();
    sfx("key");
    if (still) {
      reply();
      return;
    }
    setState("armed");
    animate(d, threshold, GROW).then(() => {
      animate(pop, 1, { ...LAND, velocity: SWELL });
      animate(d, 0, SNAP);
      reply();
    });
  };

  /* Escape cancels a drag in progress: it springs home */
  const dragging = state === "dragging" || state === "armed";
  useEffect(() => {
    if (!dragging) return;
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || !grab.current) return;
      e.preventDefault();
      release(true);
    };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  });

  return (
    <LazyMotion features={domAnimation} strict>
      <div
        {...rest}
        ref={root}
        data-mu
        data-slot="swipe-reply"
        data-side={side}
        data-state={state}
        data-disabled={disabled || undefined}
        className={cn("swipe-reply", className)}
      >
        <svg className="sr-defs" aria-hidden="true">
          <filter
            id={filter}
            filterUnits="userSpaceOnUse"
            x={-reach.w / 2}
            y={-60}
            width={reach.w * 2}
            height={reach.h + 60}
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur in="SourceGraphic" stdDeviation={BLUR} result="b" />
            <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="g" />
            <feComposite in="SourceGraphic" in2="g" operator="atop" result="s" />
            <feOffset in="g" dy="1" result="o" />
            <feComposite in="g" in2="o" operator="out" result="e" />
            <feFlood className="sr-rim" />
            <feComposite in2="e" operator="in" result="r" />
            <feMerge>
              <feMergeNode in="s" />
              <feMergeNode in="r" />
            </feMerge>
          </filter>
        </svg>
        <div className="sr-goo" style={{ filter: `url(#${filter}) var(--swipe-reply-drop)` }} aria-hidden="true">
          <m.div className="sr-body" style={{ x: bodyX, scaleX: still ? 1 : bodyS }} />
          <m.div className="sr-neck" style={{ x: neckX, scaleX: still ? 1 : arm, opacity: still ? arm : 1 }} />
          <m.div className="sr-bud" style={{ x: budX, scale: still ? 1 : budS, opacity: still ? mark : 1 }} />
          {busy && (
            <>
              <m.div
                className="sr-strand"
                style={{
                  x: dropX,
                  top: reach.top,
                  height: reach.len,
                  scaleY: strandY,
                  scaleX: strandW,
                  opacity: strandO,
                }}
              />
              <m.div className="sr-drop" style={{ x: dropX, y: dropY, scale: dropS, opacity: dropO }} />
            </>
          )}
        </div>
        {busy && (
          /* the arrow rides the drop into the composer, so the eye follows the reply; under the words, so it passes beneath them */
          <m.span
            className="sr-arrow sr-ride"
            style={{ x: dropX, y: dropY, scale: dropS, opacity: dropO }}
            aria-hidden="true"
          >
            <Arrow />
          </m.span>
        )}
        <m.div
          ref={text}
          className="sr-text"
          style={{ x: bodyX }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
        >
          {children}
        </m.div>
        <m.span className="sr-arrow" style={{ x: budX, scale: still ? 1 : markS, opacity: mark }} aria-hidden="true">
          <Arrow />
        </m.span>
        <button
          type="button"
          className="sr-key"
          /* it sits 8 past the message's far edge, and the message is as wide as its words, so its x is fractional */
          data-optical="pixel"
          aria-label={words.reply}
          aria-disabled={disabled || busy || undefined}
          onClick={press}
        >
          <Arrow />
        </button>
      </div>
    </LazyMotion>
  );
}
