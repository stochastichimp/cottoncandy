"use client";
// @mu-release 1.0.0

/* ══ cottoncandy core: reorder ═════════════════════════════
   Installed once, at components/mu/system/core/reorder.ts. Things a
   person puts in their own order: a table's columns and rows, a strip of
   tabs, a board's cards.

   Two layers, one hand:
   - useCarry() is the hand alone. It reads a press until it becomes a
     carry (a mouse or pen travels REORDER.threshold; a finger first rests
     REORDER.hold, so a quick swipe still scrolls the page), reports every
     point while it rides, scrolls whatever it was told scrolls round the
     carried thing when the hand rests near that box's side, and lets go
     on release, or cancelled on Esc or a lost pointer. The click a carry
     ends on is swallowed, so a header never sorts and a tab is never
     picked by the drop. Unmounted mid-carry, it lets go of everything.
     A board that carries across lists (kanban) stands on this.
   - useReorder(frame, { axis, order, onReorder, cells, name }) is one
     line on top of it: handle(key) gives the props for what the hand
     takes. The carried thing follows the pointer on a float shadow, the
     others step aside on --mu-enter, and on release it settles into its
     slot on --mu-morph before onReorder hears the new order. Alt and the
     arrows along the line move it one place, every moved thing gliding
     from where it stood. Each move is said politely ("Name, 2 of 5"), a
     carry cancelled by Esc says it was put back, and every handle is
     described by a hint naming the keys. Under a [data-reorder-home] (on
     the frame or round it) a carry let go well off the line, past a
     fingertip from its side across it, goes back too, as Esc puts it; a
     frame without one drops where it is. move(key, to) moves one by a
     press (a grip's Move up or Move to top), for a hand that cannot drag.

   Direction: a row runs the way its words do. Under dir="rtl" place one
   is at the right edge, and the pointer, the slots and the arrow keys all
   count from there.

   Stillness: a carry writes transforms only and renders nothing until it
   lands; with reduced motion the timing tokens are 0 and it lands at once.

   Styling: the carried cells wear data-lifted (give them an opaque
   ground above their neighbours); the frame wears data-reordering while
   one is up. Off (`disabled`), handle(key) returns nothing at all. */

import {
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type RefObject,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
} from "react";
import { announce } from "./announcer/Announcer";
import { composing, type KeyLike } from "./input";
import { useWords } from "./language";
import { durationOf, ease, useLatest } from "./motion";

/** A key from React or the DOM: the handle's keys can be heard on another element (a row that keeps the Tab stop). */
type ReorderKey = KeyLike &
  Pick<
    KeyboardEvent<HTMLElement>,
    "key" | "altKey" | "shiftKey" | "ctrlKey" | "metaKey" | "preventDefault" | "stopPropagation"
  > &
  Heard;

/** Where an event was heard (currentTarget) and where it began (target). */
type Heard = { currentTarget?: EventTarget | null; target?: EventTarget | null };

/** True where the event began inside the element that heard it: never one React carried up from a portal. */
const inside = (e: Heard) => !(e.currentTarget instanceof Node) || e.currentTarget.contains(e.target as Node | null);

/** The hand's numbers. Each is read off the core's own scales (tokens.css), so a carry feels like the rest:
 *  - `threshold` (px) a mouse or pen travels before it lifts: --mu-space-2 (8), past a hand's tremble, short of a move.
 *  - `hold` (ms) a finger rests before it may carry: --mu-enter (200), one entrance beat; a swipe before then scrolls.
 *  - `hysteresis` (px) the most a slot asks past a neighbour's middle before it changes: --mu-space-3 (12). A short
 *    neighbour asks a quarter of its own size instead, so a narrow tab never feels sticky and a slot never flickers.
 *  - `edge` (px) from a scrolling box's side where a resting hand scrolls it: --mu-size-touch (44), one fingertip.
 *  - `speed` (px) the most that scroll moves in a frame: --mu-space-4 (16). */
export const REORDER = { threshold: 8, hold: 200, hysteresis: 12, edge: 44, speed: 16 } as const;

/** What is said after a move unless `moved` says otherwise: {name}, {at}, {count}. */
export const REORDER_MOVED = "{name}, {at} of {count}";
/** What is said when a carry is cancelled and the thing goes back, unless `back` says otherwise: {name}, {at},
 *  {count}. */
export const REORDER_BACK = "{name} put back, {at} of {count}";
/** What describes each handle unless `hint` says otherwise: {keys} is the arrows along the line. */
export const REORDER_HINT = "To move it, hold Alt and press {keys}.";

/** Its words, for a language pack ("core-reorder"): the three above, and what {keys} says along a row and a column. */
export const REORDER_LABELS = {
  moved: REORDER_MOVED,
  back: REORDER_BACK,
  hint: REORDER_HINT,
  across: "the left or right arrow",
  down: "the up or down arrow",
};

/** A copy of `order` where `key` sits at place `to` (clamped to the list). A key not yet in `order` is put in. */
export function moveKey(order: readonly string[], key: string, to: number): string[] {
  const out = order.slice();
  const was = out.indexOf(key);
  if (was >= 0) out.splice(was, 1);
  const slot = to < 0 ? 0 : to > out.length ? out.length : Math.trunc(to);
  out.splice(slot, 0, key);
  return out;
}

/* ── the hand ─────────────────────────────────────────────── */

/** Where the hand is on the page, and when (ms, the event's clock). */
export type CarryPoint = { x: number; y: number; t: number };

/** What a carry does at each turn. */
export type CarryHooks = {
  /** The press has become a carry. `at` is where the press began, so what is carried keeps its place under the hand
   *  (a ride to where the hand is now follows at once). Return false to leave it be; return what scrolls round the
   *  carried thing (and on which axis) for the hand to scroll it when it rests near that box's side
   *  (`still`: not now, the hand is over another place). */
  lift: (
    at: CarryPoint,
  ) => false | { scroller?: HTMLElement | null; axis?: "x" | "y"; still?: () => boolean } | undefined;
  /** Every point while it rides, and again after each step the hand scrolls. */
  ride: (at: CarryPoint) => void;
  /** It let go: on release, or `cancelled` by Esc or a lost pointer. */
  drop: (cancelled: boolean) => void;
  /** A finger lifts as soon as its hold is over, without travelling first (a card's lift); by default it still has to
   *  travel `threshold` after the hold (a tab, a row). */
  liftOnHold?: boolean;
};

/** The parts of a pointer press the hand reads (a React or a DOM pointerdown). */
export type CarryPress = {
  pointerId: number;
  pointerType: string;
  clientX: number;
  clientY: number;
  button: number;
};

export type Carry = {
  /** Start reading a press (a primary pointerdown). A second press while one is read is ignored. */
  press: (e: CarryPress, hooks: CarryHooks) => void;
  /** Whether something is up right now. */
  carrying: () => boolean;
  /** Let go now, as if Esc were pressed. */
  cancel: () => void;
};

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
const sideOf = (axis: "x" | "y", p: { x: number; y: number }) => (axis === "x" ? p.x : p.y);

/** The core's one hand: a press read until it carries, rides and lets go. */
export function useCarry(): Carry {
  // the press being read: its way to stop (quietly, or with a drop), and whether it has lifted
  const now = useRef<{ end: (how: "drop" | "cancel" | "quiet") => void; up: boolean } | null>(null);

  // gone mid-carry: let go of every listener, frame and timer, and tell no one
  useEffect(() => () => now.current?.end("quiet"), []);

  const press = (e: CarryPress, hooks: CarryHooks) => {
    if (e.button !== 0 || now.current) return;
    const finger = e.pointerType === "touch";
    const from = { x: e.clientX, y: e.clientY };
    let last: CarryPoint = { ...from, t: performance.now() };
    // a finger waits out its hold; a mouse or pen is ready at once
    let ready = !finger;
    let scroll: { el: HTMLElement; axis: "x" | "y"; still?: () => boolean } | null = null;
    let frame = 0;
    const mine = { end, up: false };
    now.current = mine;

    const hold = finger
      ? setTimeout(() => {
          ready = true;
          if (hooks.liftOnHold && !mine.up) {
            rise(last);
            if (mine.up) hooks.ride(last);
          }
        }, REORDER.hold)
      : undefined;

    // measured from the press, not from where the hand crossed the threshold: else it trails the hand by that much
    function rise(at: CarryPoint) {
      const got = hooks.lift({ ...from, t: at.t });
      if (got === false) return end("quiet");
      mine.up = true;
      scroll = got?.scroller ? { el: got.scroller, axis: got.axis ?? "y", still: got.still } : null;
    }

    // a resting hand near a side of what scrolls: one step a frame, quicker the closer it is
    function nudge() {
      frame = 0;
      if (!scroll || !mine.up || scroll.still?.()) return;
      const r = scroll.el.getBoundingClientRect();
      const lo = scroll.axis === "x" ? r.left : r.top;
      const hi = scroll.axis === "x" ? r.right : r.bottom;
      const zone = Math.min(REORDER.edge, (hi - lo) / 4);
      const p = sideOf(scroll.axis, last);
      const depth = p < lo + zone ? p - (lo + zone) : p > hi - zone ? p - (hi - zone) : 0;
      if (!depth || zone <= 0) return;
      const step = Math.sign(depth) * Math.max(1, Math.round(REORDER.speed * Math.min(1, Math.abs(depth) / zone)));
      const key = scroll.axis === "x" ? "scrollLeft" : "scrollTop";
      const before = scroll.el[key];
      scroll.el[key] = before + step;
      if (scroll.el[key] === before) return; // it is at its end
      hooks.ride({ ...last, t: performance.now() });
      frame = requestAnimationFrame(nudge);
    }

    function onMove(ev: globalThis.PointerEvent) {
      if (ev.pointerId !== e.pointerId) return;
      last = { x: ev.clientX, y: ev.clientY, t: ev.timeStamp };
      if (!mine.up) {
        if (Math.hypot(last.x - from.x, last.y - from.y) < REORDER.threshold) return;
        // a finger that travels before its hold is over is the page's scroll
        if (!ready) return end("quiet");
        rise(last);
        if (!mine.up) return;
      }
      ev.preventDefault();
      hooks.ride(last);
      if (scroll && !frame) frame = requestAnimationFrame(nudge);
    }
    function onUp(ev: globalThis.PointerEvent) {
      if (ev.pointerId === e.pointerId) end("drop");
    }
    function onLost(ev: globalThis.PointerEvent) {
      if (ev.pointerId === e.pointerId) end("cancel");
    }
    // heard first and kept: a dialog or sheet round the carried thing keeps its own Esc
    function onKey(ev: globalThis.KeyboardEvent) {
      if (composing(ev) || !mine.up || ev.key !== "Escape") return;
      ev.preventDefault();
      ev.stopPropagation();
      end("cancel");
    }
    // once a finger has held, the page stays still under it
    function onTouch(ev: TouchEvent) {
      if (ready && ev.cancelable) ev.preventDefault();
    }
    // the click a carry ends on belongs to no one
    function onClick(ev: globalThis.MouseEvent) {
      ev.preventDefault();
      ev.stopPropagation();
    }

    function end(how: "drop" | "cancel" | "quiet") {
      if (now.current === mine) now.current = null;
      clearTimeout(hold);
      cancelAnimationFrame(frame);
      removeEventListener("pointermove", onMove);
      removeEventListener("pointerup", onUp);
      removeEventListener("pointercancel", onLost);
      removeEventListener("keydown", onKey, true);
      removeEventListener("touchmove", onTouch);
      if (!mine.up || how === "quiet") return;
      mine.up = false;
      if (how === "drop") {
        addEventListener("click", onClick, true);
        setTimeout(() => removeEventListener("click", onClick, true), 0);
      }
      hooks.drop(how === "cancel");
    }

    addEventListener("pointermove", onMove);
    addEventListener("pointerup", onUp);
    addEventListener("pointercancel", onLost);
    addEventListener("keydown", onKey, true);
    if (finger) addEventListener("touchmove", onTouch, { passive: false });
  };

  return {
    press,
    carrying: () => !!now.current?.up,
    cancel: () => now.current?.end("cancel"),
  };
}

/* ── one line ─────────────────────────────────────────────── */

export type ReorderOptions = {
  axis: "x" | "y";
  /** Every key, in today's order. */
  order: readonly string[];
  /** The new order, after a drop or a key. */
  onReorder: (next: string[]) => void;
  /** What moves for a key, inside the frame. */
  cells: (frame: HTMLElement, key: string) => HTMLElement[];
  /** Its name, for what is said after a move. */
  name: (key: string) => string;
  /** What is said after a move: {name}, {at}, {count} (REORDER_MOVED by default). */
  moved?: string;
  /** What is said when a cancelled carry puts it back: {name}, {at}, {count} (REORDER_BACK by default). */
  back?: string;
  /** What describes each handle: {keys} (REORDER_HINT by default); false for none (the host describes it). */
  hint?: string | false;
  /** Nothing moves (a sorted table's rows): handle(key) gives nothing. */
  disabled?: boolean;
  /** An order you change by yourself (a move taken back) glides too. For a short line: every place is read each draw. */
  follow?: boolean;
};

/** What handle(key) gives: spread it on the thing the hand takes (empty while the reorder is off). The click a carry
 *  ends on is swallowed by the hand itself, so `onClickCapture` is no longer given; the field stays for old spreads. */
export type ReorderHandle = {
  "aria-keyshortcuts"?: string;
  /** The hint naming the keys: merge it with your own description. */
  "aria-describedby"?: string;
  "data-reorder"?: "";
  onPointerDown?: (e: PointerEvent<HTMLElement>) => void;
  onClickCapture?: (e: MouseEvent<HTMLElement>) => void;
  onKeyDown?: (e: ReorderKey) => void;
};

/* one thing's stretch of the line, counted from the line's start (the right edge of a row under dir="rtl") */
type Stretch = { at: number; size: number };
/* a carry in progress along the line */
type Trip = {
  key: string;
  /* where it set out, and the slot it would land in: an index among the others */
  from: number;
  slot: number;
  stretches: Stretch[];
  keys: readonly string[];
  /* each key's cells, found once as it lifts */
  cells: Map<string, HTMLElement[]>;
  /* +1 when the line runs with the page's x or y, -1 when against it (a row under dir="rtl") */
  flip: 1 | -1;
  shadow: HTMLElement | null;
  /* the hand's start along the axis, and what scrolls round the frame with its scroll at the lift */
  start: number;
  scroller: HTMLElement | null;
  scrolled: number;
  /* where the hand was last */
  at: CarryPoint;
};

/* the same things in another order */
const turned = (was: Map<string, number>, order: readonly string[]) =>
  was.size === order.length && order.every((k) => was.has(k)) && `${[...was.keys()]}` !== `${order}`;
const SHUFFLE = "transform var(--mu-enter) var(--mu-ease-out)";
const SETTLE = "transform var(--mu-morph) var(--mu-ease-out)";
const words = (line: string, put: Record<string, string>) =>
  line.replace(/\{(\w+)\}/g, (all, k: string) => put[k] ?? all);
const along = (axis: "x" | "y", px: number) => (px ? `translate${axis === "x" ? "X" : "Y"}(${px}px)` : "");
const flipOf = (axis: "x" | "y", el: Element | null): 1 | -1 =>
  axis === "x" && el && getComputedStyle(el).direction === "rtl" ? -1 : 1;
const scrollOf = (axis: "x" | "y", el: HTMLElement | null) => (!el ? 0 : axis === "x" ? el.scrollLeft : el.scrollTop);
/* the nearest box from the frame outward that can scroll on the axis */
function scrollerOf(axis: "x" | "y", from: HTMLElement) {
  for (let el: HTMLElement | null = from; el && el !== document.body; el = el.parentElement) {
    const css = getComputedStyle(el);
    const can = /auto|scroll|overlay/.test(axis === "x" ? css.overflowX : css.overflowY);
    const spare = axis === "x" ? el.scrollWidth - el.clientWidth : el.scrollHeight - el.clientHeight;
    if (can && spare > 1) return el;
  }
  return null;
}
/* the arrow's step along the line: +1 on toward the end, -1 back toward the start, 0 for any other key */
function stepOf(key: string, axis: "x" | "y", flip: 1 | -1) {
  if (axis === "y") return key === "ArrowDown" ? 1 : key === "ArrowUp" ? -1 : 0;
  const physical = key === "ArrowRight" ? 1 : key === "ArrowLeft" ? -1 : 0;
  return physical * flip;
}

/** One line of things a person reorders by hand or by keys. */
export function useReorder(frameRef: RefObject<HTMLElement | null>, options: ReorderOptions) {
  const opts = useLatest(options);
  const own = useWords("core-reorder", REORDER_LABELS);
  const said = useLatest(own);
  const hand = useCarry();
  const mem = useRef({
    trip: null as Trip | null,
    // a drop handed to the host: the order it asked for, and the shadow to fade once that order is drawn
    landing: null as { order: string; shadow: HTMLElement | null } | null,
    // a key's move: where each thing stood before it, to glide from once the new order is drawn
    before: null as { flip: 1 | -1; at: Map<string, number> } | null,
    // `follow`: where each thing stands now, for an order the host changes by itself
    seen: null as { flip: 1 | -1; at: Map<string, number> } | null,
    // a static frame lent position: relative for the shadow, handed back when the shadow is gone
    lent: null as HTMLElement | null,
    timers: new Set<ReturnType<typeof setTimeout>>(),
  });

  const after = (ms: number, run: () => void) => {
    const id = setTimeout(() => {
      mem.current.timers.delete(id);
      run();
    }, ms);
    mem.current.timers.add(id);
  };
  const cellsOf = (key: string) => {
    const b = frameRef.current;
    return mem.current.trip?.cells.get(key) ?? (b ? opts.current.cells(b, key) : []);
  };
  const stretchOf = (el: HTMLElement | undefined, b: HTMLElement, flip: 1 | -1): Stretch => {
    if (!el) return { at: 0, size: 0 };
    const r = el.getBoundingClientRect();
    const f = b.getBoundingClientRect();
    if (opts.current.axis === "y") return { at: r.top - f.top, size: r.height };
    return { at: flip === 1 ? r.left - f.left : f.right - r.right, size: r.width };
  };
  // a distance along the line, written as a transform along the page
  const shift = (key: string, by: number, glide: string | null, flip: 1 | -1) => {
    for (const el of cellsOf(key)) {
      el.style.transition = glide ?? "none";
      el.style.transform = along(opts.current.axis, by * flip);
    }
  };
  const tell = (key: string, next: readonly string[], back = false) =>
    announce(
      frameRef.current,
      words((back ? opts.current.back : opts.current.moved) ?? (back ? said.current.back : said.current.moved), {
        name: opts.current.name(key),
        at: String(next.indexOf(key) + 1),
        count: String(next.length),
      }),
    );
  const giveBack = () => {
    if (!mem.current.lent || mem.current.trip || mem.current.landing) return;
    mem.current.lent.style.position = "";
    mem.current.lent = null;
  };
  // everything back at rest: no transforms, no marks; the shadow fades over --mu-fast and goes
  const rest = (shadow: HTMLElement | null) => {
    const b = frameRef.current;
    const all = b ? opts.current.order.flatMap((key) => opts.current.cells(b, key)) : [];
    for (const el of all) {
      el.style.transition = "none";
      el.style.transform = "";
      el.removeAttribute("data-lifted");
    }
    if (b) {
      // once the cells sit at rest (one style read lands them with no transition), their transition is theirs again
      void b.offsetWidth;
      for (const el of all) el.style.transition = "";
      b.removeAttribute("data-reordering");
      b.style.userSelect = "";
    }
    if (!shadow) return giveBack();
    const fade = durationOf(b, "--mu-fast");
    shadow.style.opacity = "0";
    if (fade > 0) shadow.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: fade });
    // a timer, not the animation's end: a hidden tab still lets the shadow go
    after(fade, () => {
      shadow.remove();
      giveBack();
    });
  };

  const shadowFor = (b: HTMLElement, mine: HTMLElement[]) => {
    if (!mine.length) return null;
    const f = b.getBoundingClientRect();
    const boxes = mine.map((el) => el.getBoundingClientRect());
    // lifted once measured, so the corners read below are the carried ones (a table's header rounds only when carried)
    for (const el of mine) el.setAttribute("data-lifted", "");
    const left = Math.min(...boxes.map((r) => r.left));
    // a column of a table that scrolls is as tall as what is seen of it, so its foot is in sight
    const view = opts.current.axis === "x" && b.closest("[data-slot=scroll-area-view]")?.getBoundingClientRect();
    const top = Math.max(Math.min(...boxes.map((r) => r.top)), view ? view.top : -1e9);
    const foot = Math.min(Math.max(...boxes.map((r) => r.bottom)), view ? view.bottom : 1e9);
    const css = getComputedStyle(mine[0] as HTMLElement);
    const el = document.createElement("span");
    el.setAttribute("aria-hidden", "true");
    el.dataset.slot = "reorder-lift";
    Object.assign(el.style, {
      position: "absolute",
      pointerEvents: "none",
      zIndex: "calc(var(--mu-layer-sticky) + 2)",
      left: `${left - f.left + b.scrollLeft - b.clientLeft}px`,
      top: `${top - f.top + b.scrollTop - b.clientTop}px`,
      width: `${Math.max(...boxes.map((r) => r.right)) - left}px`,
      height: `${foot - top}px`,
      // the carried thing's own corners: a tab's round, a row's square; --mu-lift-r where its strip has others
      borderRadius: css.getPropertyValue("--mu-lift-r") || css.borderRadius,
      boxShadow: "var(--mu-shadow-float)",
    });
    b.appendChild(el);
    const fade = durationOf(b, "--mu-fast");
    if (fade > 0) el.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: fade });
    return el;
  };

  const lift = (key: string, at: CarryPoint) => {
    const b = frameRef.current;
    const { axis, order } = opts.current;
    const from = order.indexOf(key);
    if (!b || from < 0) return false;
    if (!mem.current.lent && getComputedStyle(b).position === "static") {
      b.style.position = "relative";
      mem.current.lent = b;
    }
    const flip = flipOf(axis, b);
    const cells = new Map(order.map((k) => [k, opts.current.cells(b, k)] as const));
    const mine = cells.get(key) ?? [];
    const scroller = scrollerOf(axis, b);
    mem.current.trip = {
      key,
      from,
      slot: from,
      stretches: order.map((k) => stretchOf(cells.get(k)?.[0], b, flip)),
      keys: order.slice(),
      cells,
      flip,
      shadow: shadowFor(b, mine),
      start: sideOf(axis, at),
      scroller,
      scrolled: scrollOf(axis, scroller),
      at,
    };
    b.setAttribute("data-reordering", "");
    b.style.userSelect = "none";
    return { scroller, axis };
  };

  /* the slot for a carried centre: every neighbour whose middle it has passed by its band is surely behind it, every
     one within the band may be; the slot stays where it was unless that leaves those bounds */
  const slotFor = (trip: Trip, travel: number) => {
    const me = trip.stretches[trip.from] as Stretch;
    const centre = me.at + me.size / 2 + travel;
    let surely = 0;
    let maybe = 0;
    trip.stretches.forEach((s, i) => {
      if (i === trip.from) return;
      const band = Math.min(REORDER.hysteresis, s.size / 4);
      const middle = s.at + s.size / 2;
      if (middle + band < centre) surely++;
      if (middle - band < centre) maybe++;
    });
    return Math.min(Math.max(trip.slot, surely), maybe);
  };
  // the things between where it set out and its slot step aside by its size and the gap that follows it
  const makeRoom = (trip: Trip) => {
    const s = trip.stretches;
    const me = s[trip.from] as Stretch;
    const next = s[trip.from + 1];
    const prev = s[trip.from - 1];
    const gap = next ? next.at - (me.at + me.size) : prev ? me.at - (prev.at + prev.size) : 0;
    const stride = me.size + gap;
    trip.keys.forEach((k, i) => {
      if (i === trip.from) return;
      const among = i < trip.from ? i : i - 1;
      const by = i > trip.from && among < trip.slot ? -stride : i < trip.from && among >= trip.slot ? stride : 0;
      shift(k, by, SHUFFLE, trip.flip);
    });
  };
  const ride = (at: CarryPoint) => {
    const trip = mem.current.trip;
    if (!trip) return;
    trip.at = at;
    const { axis } = opts.current;
    const travel = (sideOf(axis, at) - trip.start + scrollOf(axis, trip.scroller) - trip.scrolled) * trip.flip;
    shift(trip.key, travel, null, trip.flip);
    if (trip.shadow) trip.shadow.style.transform = along(axis, travel * trip.flip);
    const slot = slotFor(trip, travel);
    if (slot === trip.slot) return;
    trip.slot = slot;
    makeRoom(trip);
  };
  const drop = (esc: boolean) => {
    const trip = mem.current.trip;
    if (!trip) return;
    // under a [data-reorder-home], let go across the line past a fingertip (REORDER.edge) from the frame's side, it
    // was taken away: it goes back
    const frame = frameRef.current;
    const f = frame?.closest("[data-reorder-home]") ? frame.getBoundingClientRect() : null;
    const [p, lo, hi] = !f
      ? [0, 0, 0]
      : opts.current.axis === "y"
        ? [trip.at.x, f.left, f.right]
        : [trip.at.y, f.top, f.bottom];
    const cancelled = esc || p < lo - REORDER.edge || p > hi + REORDER.edge;
    if (cancelled && trip.slot !== trip.from) {
      trip.slot = trip.from;
      makeRoom(trip);
    }
    const to = trip.slot;
    const s = trip.stretches;
    const me = s[trip.from] as Stretch;
    const there = s[to] as Stretch;
    // its place once it lands, from where it set out: end to end when it went on, start to start when it went back
    const land = to > trip.from ? there.at + there.size - (me.at + me.size) : to < trip.from ? there.at - me.at : 0;
    shift(trip.key, land, SETTLE, trip.flip);
    if (trip.shadow) {
      trip.shadow.style.transition = SETTLE;
      trip.shadow.style.transform = along(opts.current.axis, land * trip.flip);
    }
    const landed = () => {
      if (mem.current.trip !== trip) return;
      mem.current.trip = null;
      if (to === trip.from) {
        if (cancelled) tell(trip.key, opts.current.order, true);
        return rest(trip.shadow);
      }
      // the cells hold their landed place until the host draws the new order, then let go (no frame of the old one)
      const next = moveKey(opts.current.order, trip.key, to);
      const shadow = trip.shadow;
      mem.current.landing = { order: next.join("\n"), shadow };
      opts.current.onReorder(next);
      tell(trip.key, next);
      // a host that keeps its own order never draws ours: let go after one --mu-fast beat all the same
      after(durationOf(frameRef.current, "--mu-fast", 150), () => {
        if (!mem.current.landing || mem.current.landing.shadow !== shadow) return;
        mem.current.landing = null;
        rest(shadow);
      });
    };
    const settle = durationOf(frameRef.current, "--mu-morph");
    if (settle > 0) after(settle, landed);
    else landed();
  };

  const placesOf = (b: HTMLElement, flip: 1 | -1) => ({
    flip,
    at: new Map(opts.current.order.map((k) => [k, stretchOf(opts.current.cells(b, k)[0], b, flip).at])),
  });

  // each draw: a landed drop lets go once its order is on screen; a key's move glides from where things stood
  useIso(() => {
    const b = frameRef.current;
    const landed = mem.current.landing;
    if (landed && landed.order === options.order.join("\n")) {
      mem.current.landing = null;
      rest(landed.shadow);
    }
    const { seen, trip, landing } = mem.current;
    const before = mem.current.before ?? (trip || landed ? null : seen);
    mem.current.before = null;
    mem.current.seen = b && options.follow && !trip && !landing ? placesOf(b, flipOf(options.axis, b)) : null;
    if (!b || !before || (before === seen && !turned(before.at, options.order))) return;
    const glide = durationOf(b, "--mu-enter");
    if (glide <= 0) return;
    for (const key of options.order) {
      const was = before.at.get(key);
      const els = options.cells(b, key);
      if (was === undefined || !els.length) continue;
      const by = was - stretchOf(els[0], b, before.flip).at;
      if (Math.abs(by) < 1) continue;
      for (const el of els)
        el.animate?.([{ transform: along(options.axis, by * before.flip) || "none" }, { transform: "none" }], {
          duration: glide,
          easing: `cubic-bezier(${ease.out.join(", ")})`,
        });
    }
  });

  // gone mid-carry or mid-landing: the shadow, the timers and the lent position go too (the hand lets go itself)
  useEffect(() => {
    const m = mem.current;
    return () => {
      for (const id of m.timers) clearTimeout(id);
      m.timers.clear();
      m.trip?.shadow?.remove();
      m.trip = null;
      m.landing?.shadow?.remove();
      m.landing = null;
      if (m.lent) m.lent.style.position = "";
      m.lent = null;
    };
  }, []);

  // the hint lives once per line, hidden at the end of the page (a tablist or a list holds its own items only)
  const hintId = `mu-reorder-${useId().replace(/:/g, "")}`;
  const hint = options.disabled || options.hint === false ? "" : (options.hint ?? own.hint);
  const keys = options.axis === "x" ? own.across : own.down;
  useEffect(() => {
    if (!hint) return;
    const el = document.createElement("span");
    el.id = hintId;
    el.hidden = true;
    el.textContent = words(hint, { keys });
    document.body.append(el);
    return () => el.remove();
  }, [hint, hintId, keys]);

  // one press moves it to a place (a grip's menu): the same glide and words as a key's move
  const move = (key: string, to: number) => {
    const { axis, order, disabled } = opts.current;
    const from = order.indexOf(key);
    const at = Math.max(0, Math.min(order.length - 1, Math.trunc(to)));
    if (disabled || mem.current.trip || from < 0 || at === from) return;
    const b = frameRef.current;
    const flip = flipOf(axis, b);
    if (b) mem.current.before = placesOf(b, flip);
    const next = moveKey(order, key, at);
    opts.current.onReorder(next);
    tell(key, next);
  };

  const handle = (key: string): ReorderHandle => {
    if (options.disabled) return {};
    return {
      "aria-keyshortcuts": options.axis === "x" ? "Alt+ArrowLeft Alt+ArrowRight" : "Alt+ArrowUp Alt+ArrowDown",
      ...(hint && { "aria-describedby": hintId }),
      "data-reorder": "",
      // a press or key that only bubbles here through React (a popover or menu drawn elsewhere, opened from inside the
      // handle: a column's filter) is not the handle's own: the caret moves by a word, a press selects the words
      onPointerDown(e: PointerEvent<HTMLElement>) {
        if (opts.current.disabled || mem.current.trip || mem.current.landing || !inside(e)) return;
        hand.press(e, { lift: (at) => lift(key, at), ride, drop });
      },
      onKeyDown(e: ReorderKey) {
        const { axis, order, disabled } = opts.current;
        if (disabled || mem.current.trip || composing(e) || !inside(e)) return;
        if (!e.altKey || e.shiftKey || e.ctrlKey || e.metaKey) return;
        const b = frameRef.current;
        const flip = flipOf(axis, b);
        const step = stepOf(e.key, axis, flip);
        if (!step) return;
        e.preventDefault();
        e.stopPropagation();
        const from = order.indexOf(key);
        const to = from + step;
        if (from < 0 || to < 0 || to >= order.length) return;
        move(key, to);
      },
    };
  };

  return { handle, move };
}
