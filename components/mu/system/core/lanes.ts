"use client";
// @mu-release 1.0.0

/* ══ cottoncandy core: lanes ═══════════════════════════════
   Installed once, at components/mu/system/core/lanes.ts. Lanes side by
   side, each a list down (a board's columns of cards, a week's days of
   entries), and items moved among them. No look and no state of its own.

   laneKey: where a key goes. The host says how many each lane holds,
   where the focus or the carried item is, and which lanes it may go to,
   and gets back a lane and a place. ↑ ↓ a place, and with Shift the
   lane's first or last; ← → the next lane along that it may go to
   (mirrored under dir="rtl"), and with Shift the last that it may.
   Browsing (the focus going from item to item) also reads Home and End
   (the lane's ends) and PageUp and PageDown (as Shift with ↑ ↓). Carrying
   (an item lifted by keys) reads the arrows alone, and a carried item may
   go one past a new lane's end. A key it reads is taken (preventDefault),
   whether or not it moves anything.

   rectsIn and glideIn: the items glide from where they stood to where a
   change draws them (FLIP), on the host's timing (none when motion is
   reduced). useGlide: the two as one, for a host whose change is drawn by
   its next render. copyOf: the copy a hand carries, out of the reading
   order. */

import { type RefObject, useLayoutEffect, useRef } from "react";

/** A key from React or the DOM. */
export type LaneKey = { key: string; shiftKey: boolean; preventDefault(): void };

/** Where `e` moves among lanes: `sizes` is how many each lane holds, the focus (or the carried item) is at place
 *  `index` of lane `lane`, `ok(j)` says whether lane j may be gone to (it holds items, it takes this one), and `el` is
 *  the element whose direction mirrors ← →. Returns [lane, index] or null when the key moves nothing. */
export function laneKey(
  e: LaneKey,
  el: Element,
  sizes: readonly number[],
  lane: number,
  index: number,
  ok: (lane: number) => boolean,
  carry?: boolean,
): [number, number] | null {
  const k = e.key;
  if (k === "ArrowLeft" || k === "ArrowRight") {
    e.preventDefault();
    const ahead = (k === "ArrowRight") !== (getComputedStyle(el).direction === "rtl") ? 1 : -1;
    // the next lane along that it may go to (an off one is passed over); with Shift, the last that it may
    let to = -1;
    for (let j = lane + ahead; j >= 0 && j < sizes.length; j += ahead) {
      if (!ok(j)) continue;
      to = j;
      if (!e.shiftKey) break;
    }
    return to < 0 ? null : [to, Math.min(index, (sizes[to] ?? 0) - (carry ? 0 : 1))];
  }
  const last = (sizes[lane] ?? 0) - 1;
  const ends = e.shiftKey || (!carry && k.startsWith("Page"));
  let n: number;
  if (k === "ArrowUp" || (!carry && k === "PageUp")) n = ends ? 0 : index - 1;
  else if (k === "ArrowDown" || (!carry && k === "PageDown")) n = ends ? last : index + 1;
  else if (!carry && (k === "Home" || k === "End")) n = k === "Home" ? 0 : last;
  else return null;
  e.preventDefault();
  return n < 0 || n > last || n === index ? null : [lane, n];
}

/** Where each item under `root` that matches `items` stands now, keyed by its `key` attribute: taken before a change
 *  is drawn, for glideIn to read after it. No root, no items. */
export const rectsIn = (root: ParentNode | null | undefined, items: string, key: string) =>
  new Map(
    root
      ? [...root.querySelectorAll(items)].map((el) => [el.getAttribute(key) ?? "", el.getBoundingClientRect()] as const)
      : [],
  );

/** How a glide treats its items, beside its time and curve. */
export type GlideHow = {
  /** Items that change size too (a meeting that makes room) grow or shrink on the way; left out, only their place glides. */
  size?: boolean;
  /** The one put down (its key): it passes over the others, and `from` is what it leaves behind (its shadow). */
  top?: string;
  from?: Keyframe;
  /** The one under the hand (its key): it is left where it is. */
  skip?: string;
};

const RAISED = "position inset left top width height margin overflow pointer-events scale transform-origin".split(" ");
/* what each raised item goes back to, and the reading of how much its page is scaled (a window shown small) */
const raised = new WeakMap<Element, () => void>();
const scaleOf = (el: Element, r: DOMRect) => (el instanceof HTMLElement && r.width / el.offsetWidth) || 1;

/** Over everything, where it stands and as large: the item itself (never a copy, so a hand on it and the focus stay),
 *  in the browser's top layer, so no box round it cuts it on its way. It has left the layout: keep its room. Returns
 *  how much its page is scaled, for sizes set on it since. */
export function raise(el: HTMLElement) {
  lower(el);
  const r = el.getBoundingClientRect();
  const k = scaleOf(el, r);
  const was = el.style.cssText;
  Object.assign(el.style, {
    position: "fixed",
    inset: "auto",
    left: `${r.left}px`,
    top: `${r.top}px`,
    width: `${r.width / k}px`,
    height: `${r.height / k}px`,
    margin: "0",
    overflow: "clip",
    pointerEvents: "none",
  });
  if (k !== 1) Object.assign(el.style, { scale: `${k}`, transformOrigin: "0 0" });
  const own = el.style.cssText;
  el.popover = "manual";
  el.showPopover?.();
  raised.set(el, () => {
    el.hidePopover?.();
    el.popover = null;
    // the host may have drawn it since: only what was put on it here goes
    if (el.style.cssText === own) el.style.cssText = was;
    else for (const x of RAISED) el.style.removeProperty(x);
  });
  return k;
}
/** Back in its own place in the page. */
export function lower(el: Element) {
  raised.get(el)?.();
  raised.delete(el);
}

/** Once a change is drawn, each item glides from where `before` had it to where it now stands (FLIP), over `ms` on
 *  `easing`: only those shown both times that moved a pixel or more. No `before` or no time (reduced motion), no glide. */
export function glideIn(
  root: ParentNode,
  items: string,
  key: string,
  before: ReadonlyMap<string, DOMRect> | null,
  ms: number,
  easing: string,
  { size, top, from, skip }: GlideHow = {},
) {
  if (!before || ms <= 0) return;
  // every place read before any is written, so the page is laid out once
  const all = [...root.querySelectorAll<HTMLElement>(items)].map((el) => {
    const id = el.getAttribute(key) ?? "";
    return { el, id, was: before.get(id), now: el.getBoundingClientRect() };
  });
  for (const { el, id, was, now } of all) {
    if (!was?.width || !now.width || id === skip) continue;
    const grows = size && Math.abs(was.width - now.width) + Math.abs(was.height - now.height) >= 1;
    const up = id === top;
    // a size changes from the item's own start: the right edge in a right-to-left page
    const dx = grows && !up && getComputedStyle(el).direction === "rtl" ? was.right - now.right : was.left - now.left;
    const dy = was.top - now.top;
    if (Math.abs(dx) + Math.abs(dy) < 1 && !grows) continue;
    const k = up ? raise(el) : scaleOf(el, now);
    const mine = raised.get(el);
    const box = (r: DOMRect) => grows && { width: `${r.width / k}px`, height: `${r.height / k}px` };
    // one that changes lane passes over those that only close up
    const zIndex = dx && 1;
    const go = el.animate(
      [
        { transform: `translate(${dx / k}px, ${dy / k}px)`, zIndex, ...box(was), ...(up && from) },
        { transform: "none", zIndex, ...box(now) },
      ],
      { duration: ms, easing },
    );
    // down once it lands, unless a hand has it again
    if (mine) go.onfinish = go.oncancel = () => raised.get(el) === mine && lower(el);
  }
}

/** The glide of a host that draws its change on its next render: `glide(ms, how)` reads where the items stand now, and
 *  the next draw glides them from there. Call it just before the state changes; read again before that draw, the last
 *  reading counts, but for one with a `top` (a drop), which stands. `scroller` is what scrolls round them: what it has
 *  scrolled between the two is no move of theirs. */
export function useGlide(
  root: RefObject<HTMLElement | null>,
  items: string,
  key: string,
  scroller?: RefObject<HTMLElement | null>,
) {
  const held = useRef<{ was: Map<string, DOMRect>; ms: number; how: GlideHow; y: number } | null>(null);
  useLayoutEffect(() => {
    const h = held.current;
    const el = root.current;
    held.current = null;
    if (!h || !el) return;
    const by = (scroller?.current?.scrollTop ?? 0) - h.y;
    if (by)
      for (const x of scroller?.current?.querySelectorAll(items) ?? []) {
        const k = x.getAttribute(key) ?? "";
        const r = h.was.get(k);
        if (r) h.was.set(k, new DOMRect(r.x, r.y - by, r.width, r.height));
      }
    glideIn(el, items, key, h.was, h.ms, getComputedStyle(el).getPropertyValue("--mu-ease-travel").trim(), h.how);
  });
  return (ms: number, how: GlideHow = {}) => {
    if (held.current?.how.top) return;
    held.current = { was: rectsIn(root.current, items, key), ms, how, y: scroller?.current?.scrollTop ?? 0 };
  };
}

/** The copy a hand carries: `el`'s own markup at its own size, out of the reading order (hidden, inert, no ids, no
 *  Tab stops and no `key` attribute, so nothing finds it as the item). The host places and styles it. */
export function copyOf(el: HTMLElement, key: string) {
  const r = el.getBoundingClientRect();
  const copy = el.cloneNode(true) as HTMLElement;
  for (const x of [copy, ...copy.querySelectorAll(`[id], [tabindex], [${key}]`)]) {
    x.removeAttribute("id");
    x.removeAttribute("tabindex");
    x.removeAttribute(key);
  }
  copy.setAttribute("aria-hidden", "true");
  copy.setAttribute("inert", "");
  copy.style.width = `${r.width}px`;
  copy.style.height = `${r.height}px`;
  return copy;
}
