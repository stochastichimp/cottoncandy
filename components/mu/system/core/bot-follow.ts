"use client";
// @mu-release 1.0.0
/* ══ cottoncandy core: bot follow ══════════════════════════
   Installed with the bot, at components/mu/system/core/bot-follow.ts,
   and loaded only when a 64 hero bot is given `follow` or `gaze` (an empty chat's
   face): the bot imports it then, never before, so every other bot
   costs nothing for it.

   Its eyes look toward one point: the pointer while it moves, the text
   caret while a person types in a box. They travel at most REACH of the
   face (0.045: under 3 px on the 64), less the nearer the point, eased
   toward it on the core's morph time (--mu-morph), and after the
   core's dwell and glide with nothing new (about 2 s) they come home
   and the idle glances take over again. Coming over the bot or a key
   beside it (a starter), or focusing a box, widens them once ("ready",
   READY for the glide's time), at most once every READY_GAP.

   Only for a fine pointer, never under reduced motion (the visitor's or
   the app's `data-mu-motion`), never while the bot is working, asking,
   failed or in a voice mood: those states own the eyes, and the follow
   lets go at once. Off screen, or with the eyes not drawn yet, nothing
   runs. One passive pointer listener, plus the box's own focus and input
   events, read once a frame, and the frame loop runs only while the eyes
   are travelling: once they are there it rests, and wakes to send them
   home when the rest is up.

   `gaze(bot)` is the same eyes held on a target the host names (a hero
   bot given `gaze`): a point on the page, or an element (a text box's
   caret while it has focus, else its middle). It holds the eyes until
   the target changes, on any pointer, touch included: that is what
   lets a greeter watch the field and its caret on a phone, which the
   follow cannot (the bot's gaze at "cursor" is the follow). The same
   rules keep it off: reduced motion, a live state's eyes, off screen; and its frame loop runs only while the
   eyes travel, woken again by a scroll, a resize, a keystroke or a
   caret that moves. Both drive one engine (`eyes`): the frame loop,
   the easing, the reach, off screen and letting go. */

import { durationOf, ease, stillAt } from "./motion";

/** How far the eyes travel, at most, in the face's own units (its box is 1). */
const REACH = 0.045;
/** The point is this many faces away for the eyes to reach all the way. */
const FAR = 6;
/** Between two "ready" widens, at least. */
const READY_GAP = 4000;
/** How much the ready look widens the eyes. */
const READY = 1.14;
/** Close enough to the goal to rest the frame loop, in the face's units. */
const EPS = 0.0004;
const FINE = "(pointer: fine)";
/** A text box whose caret the eyes can follow. */
const TEXT = /^(text|email|search|url|tel|password)$/;
const isText = (t: unknown): t is HTMLTextAreaElement | HTMLInputElement =>
  t instanceof HTMLTextAreaElement || (t instanceof HTMLInputElement && TEXT.test(t.type));

/** The states that own the eyes, and the settings that keep them still: working, a voice mood, running, asking,
 *  failed, reduced motion, or the bot gone from the page. */
const owned = (bot: HTMLElement) => {
  const s = bot.dataset.state;
  return (
    !bot.isConnected ||
    bot.hasAttribute("data-working") ||
    bot.hasAttribute("data-mood") ||
    s === "running" ||
    s === "asking" ||
    s === "failed" ||
    stillAt(bot)
  );
};

/* where the caret is in a box: its line's start plus about half an em a letter, at the box's middle height (the eyes
   travel a few pixels at most, so near is enough) */
const caret = (box: HTMLTextAreaElement | HTMLInputElement) => {
  const r = box.getBoundingClientRect();
  const cs = getComputedStyle(box);
  const pad = Number.parseFloat(cs.paddingInlineStart) || 0;
  const inner = Math.max(0, r.width - 2 * pad);
  const before = box.value.slice(0, box.selectionStart ?? box.value.length);
  const line = before.length - before.lastIndexOf("\n") - 1;
  const run = Math.min(inner, line * (Number.parseFloat(cs.fontSize) || 14) * 0.5);
  const px = cs.direction === "rtl" ? r.right - pad - run : r.left + pad + run;
  return [px, r.top + r.height / 2] as const;
};

type Point = readonly [number, number];
type On = [EventTarget, string, (e: never) => void, AddEventListenerOptions?];
/* adds the listeners; returns their removal */
const listen = (all: On[]) => {
  for (const [t, type, fn, o] of all) t.addEventListener(type, fn as EventListener, o);
  return () => {
    for (const [t, type, fn, o] of all) t.removeEventListener(type, fn as EventListener, o);
  };
};

/* The engine both share: the eyes eased toward `goal` (a point on the page, or none: home) on the morph time, at most
   REACH of the face; with `rest`, the frame loop rests once they are there until `wake` (the follow's goal goes home
   by itself, so it runs on until they are home); off screen or owned, they let go at once. */
function eyes(bot: HTMLElement, goal: (now: number) => Point | null, rest: () => boolean) {
  const tau = durationOf(bot, "--mu-morph", 300) / 3;
  let x = 0;
  let y = 0;
  let frame = 0;
  let then = 0;
  let near = true;
  let held = false;
  const look = () => bot.querySelector<SVGGElement>(".mu-bot-look");
  const off = () => !near || owned(bot);
  const release = () => {
    const g = look();
    if (g) {
      g.style.translate = "";
      g.style.animation = "";
    }
    x = 0;
    y = 0;
    held = false;
    then = 0;
  };
  const step = (now: number) => {
    frame = 0;
    const g = look();
    if (!g || off()) return release();
    const dt = then ? Math.min(64, now - then) : 16;
    then = now;
    let gx = 0;
    let gy = 0;
    const p = goal(now);
    if (p) {
      const r = bot.getBoundingClientRect();
      const dx = p[0] - (r.left + r.width / 2);
      const dy = p[1] - (r.top + r.height / 2);
      const d = Math.hypot(dx, dy);
      if (d > 0) {
        const k = (REACH * Math.min(1, d / (FAR * r.width))) / d;
        gx = dx * k;
        gy = dy * k;
      }
    }
    const t = 1 - Math.exp(-dt / tau);
    x += (gx - x) * t;
    y += (gy - y) * t;
    if (!p && Math.hypot(x, y) < 0.001) return release();
    held = true;
    // the idle glances rest while the eyes are held; the translate composes with whatever transform a state sets
    g.style.animation = "none";
    g.style.translate = `${x.toFixed(4)}px ${y.toFixed(4)}px`;
    // there: a held gaze rests until something moves
    if (rest() && Math.abs(gx - x) < EPS && Math.abs(gy - y) < EPS) {
      then = 0;
      return;
    }
    frame = requestAnimationFrame(step);
  };
  const wake = () => {
    if (!frame && !off()) frame = requestAnimationFrame(step);
  };
  const io =
    typeof IntersectionObserver === "undefined"
      ? null
      : new IntersectionObserver((es) => {
          near = !!es.at(-1)?.isIntersecting;
          if (near) wake();
          else if (held) release();
        });
  io?.observe(bot);
  return {
    wake,
    stop() {
      io?.disconnect();
      cancelAnimationFrame(frame);
      frame = 0;
      release();
    },
  };
}

/** Where a gaze holds the eyes: a point on the page (viewport px), an element or its ref (a text box's caret while it
 *  has focus, else its middle), "cursor" (the follow's own: a fine pointer) or nothing (home). */
export type GazeAt = "cursor" | { x: number; y: number } | Element | { current: Element | null } | null | undefined;
/** A gaze as a host hands it: a ref to its target, read each frame. */
export type Aim = { readonly current: GazeAt };

/* a gaze's point now, null for home, or undefined for the cursor (the follow's own) */
const gazed = (aim?: Aim): Point | null | undefined => {
  if (!aim) return undefined;
  let at = aim.current;
  if (at && typeof at === "object" && "current" in at) at = at.current;
  if (at instanceof Element) {
    if (!at.isConnected) return null;
    if (isText(at) && document.activeElement === at) return caret(at);
    const r = at.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  }
  return at === "cursor" ? undefined : at && Number.isFinite(at.x + at.y) ? [at.x, at.y] : null;
};

/** Starts the follow on a bot's root (the hero's `follow` calls it for you). With `aim`, the gaze, opt in, for a host
 *  that directs a hero's eyes (a greeter watching the field): a point or an element in `aim.current` holds them on any
 *  pointer, touch included; "cursor" is the follow (a fine pointer); nothing sends them home. Still under reduced
 *  motion, never over a live state's eyes. Returns its stop. */
export function follow(bot: HTMLElement | null, aim?: Aim): () => void {
  const fine = matchMedia(FINE).matches;
  if (!bot || (!fine && !aim)) return () => {};
  const glide = durationOf(bot, "--mu-glide", 600);
  const settle = durationOf(bot, "--mu-dwell", 1400) + glide;
  let tx = 0;
  let ty = 0;
  let last = Number.NEGATIVE_INFINITY;
  let readied = -READY_GAP;
  let typing = Number.NEGATIVE_INFINITY;
  let over = false;
  const e = eyes(
    bot,
    (now) => {
      const g = gazed(aim);
      return g !== undefined ? g : fine && now - last < settle ? [tx, ty] : null;
    },
    () => gazed(aim) !== undefined,
  );
  // a gaze's target may move with no event here (a scroll, the caret, the host naming another): while the page is
  // busy, look again about seven times a second; a settle after the last event the clock stops till the next one
  let tick = 0;
  let seen = 0;
  const busy = () => {
    seen = performance.now();
    if (aim && !tick)
      tick = window.setInterval(() => {
        e.wake();
        if (performance.now() - seen > settle) {
          clearInterval(tick);
          tick = 0;
        }
      }, 150);
  };
  busy();
  const ready = () => {
    const now = performance.now();
    const shape = bot.querySelector<SVGGElement>(".mu-bot-shape");
    if (!shape || owned(bot) || now - readied < READY_GAP) return;
    readied = now;
    shape.animate([{ scale: "1" }, { scale: String(READY) }, { scale: "1" }], {
      duration: glide,
      easing: `cubic-bezier(${ease.out})`,
    });
  };
  const to = ([px, py]: Point) => {
    tx = px;
    ty = py;
    last = performance.now();
    e.wake();
  };
  /* a key beside the bot: one in the same part (a starter in chat-start) */
  const beside = (t: Element) => {
    const part = bot.parentElement?.closest("[data-slot]");
    return !!part && part.contains(t) && !!t.closest("button, a[href]");
  };
  const un = listen([
    [window, "scroll", busy, { passive: true, capture: true }],
    [document, "keydown", busy],
    [document, "pointerdown", busy],
    [
      window,
      "pointermove",
      (ev: PointerEvent) => {
        // no busy() here: a pointer moves no gaze's target (a scroll, a key or a press does), and the cursor's own
        // gaze wakes the eyes through to(); a held gaze under a moving pointer kept the 150 ms look running (Platform 2b)
        if (ev.pointerType !== "mouse" && ev.pointerType !== "pen") return;
        const t = ev.target as Element | null;
        const now = !!t && (bot.contains(t) || beside(t));
        // once on the way in, never again while the pointer stays
        if (now && !over) ready();
        over = now;
        // the caret holds the eyes while a person types; the pointer takes them back once the typing rests
        if (fine && performance.now() - typing > settle) to([ev.clientX, ev.clientY]);
      },
      { passive: true },
    ],
    [
      document,
      "focusin",
      (ev: FocusEvent) => {
        if (isText(ev.target)) ready();
        e.wake();
      },
    ],
    [
      document,
      "input",
      (ev: Event) => {
        if (!isText(ev.target)) return;
        typing = performance.now();
        to(caret(ev.target));
      },
    ],
  ]);
  return () => {
    clearInterval(tick);
    un();
    e.stop();
  };
}
