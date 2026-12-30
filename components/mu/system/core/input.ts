"use client";
// @mu-release 1.0.0

/* ══ cottoncandy core: how a person's input is read ═══════
   Installed once, at components/mu/system/core/input.ts. Three rules every
   part shares, so no part guesses them on its own:

   composing(e)  true while an input method composes (Japanese,
                 Chinese and Korean keyboards, a phone's dictation):
                 Enter, Esc, the arrows, Space and typed letters then
                 belong to the composition, so a key handler that acts
                 on one returns first. Some engines report the IME's
                 keys only as keyCode 229; both are read.
   LONG_PRESS    one long press for every part: held 480ms (long
                 enough that a tap is never one, short enough to feel
                 deliberate) within 6px of where it began (a finger's
                 tremor, not a scroll). longPress(onLong) gives the
                 pointer handlers that call onLong once, and suppress
                 the text callout for that press only.
   focusBy(el)   focus moved by script draws its ring only when the
                 last input was a key: opened by a click, a layer's
                 first control takes focus quietly; opened from the
                 keyboard, it shows where focus went. Before any
                 input, no ring.
   focusRefused(form)  a refused send (your own errors, or the
                 browser's) puts the caret in the first wrong field.
   refusedIn(at) typed words a field turned down (a day there is none
                 of) hold back the key of their sheet or form.
   clearOfKeyboard(el)  on a phone, a field focused where the keyboard
                 rises is scrolled clear of it once it is up.
   keyTaken(e)   who owns a key heard at the window: a part's
                 window-level shortcut (⌘K, ⌘1 to ⌘9, Esc) acts only
                 when this is false. Another handler took it, an input
                 method composes, the person types in a field, the key
                 was pressed in a layer, or a layer is open over the
                 page: each owns the key first. A free sheet (a side
                 panel) is part of the page: open, it holds no key,
                 and pressed in, only Esc.
   useLetGo(own, now, go)  what is typed in a field gives way to a
                 value set from outside it, and to its form's reset;
                 never to the field's own change, nor to a host that
                 only draws again.
   FOOT, dragShut(shut)  a list that picks a value is a sheet from the
                 foot on a phone (core select, a menu with `pick`):
                 where it hangs, and its grabber dragged down. */

import { type PointerEvent as ReactPointerEvent, type RefObject, useEffect, useRef } from "react";

type Composed = { isComposing?: boolean; keyCode?: number };
/** A DOM KeyboardEvent, or React's (its nativeEvent is the DOM one). */
export type KeyLike = Composed & { nativeEvent?: object };

/** True while an input method composes: a key handler acts on nothing then. */
export const composing = (e: KeyLike): boolean => {
  const n: Composed = e.nativeEvent ?? {};
  return !!(e.isComposing || n.isComposing || e.keyCode === 229 || n.keyCode === 229);
};

// a free sheet (a side panel, modal={false}) is part of the page: what sits in its port ([data-free]) holds no keys,
// though its popup is a dialog by its role
const PAGE = ":not([data-free] *)";
// a layer that holds the page's keys while it is open: every core layer but a free sheet and a tip, and any dialog or
// menu by its role; a tip (a tooltip, a hover preview) holds Esc only, which closes it
const HOLDS = `[data-mu-layer]:not([data-mu-layer=tooltip],[data-mu-layer=hover-preview],[data-free] *),[role=dialog]${PAGE},[role=alertdialog]${PAGE},[role=menu]${PAGE}`;
const TIPS = "[data-mu-layer=tooltip],[data-mu-layer=hover-preview],[role=tooltip]";
// a key pressed inside one of these is its own (a list keeps its arrows); in a free sheet only Esc is (it closes it),
// so ⌘K and ⌘1 to ⌘9 pressed in a side panel reach the window
const WITHIN = "[data-mu-layer],[role=dialog],[role=alertdialog],[role=menu],[role=listbox]";
const WITHIN_PAGE = `[data-mu-layer]${PAGE},[role=dialog]${PAGE},[role=alertdialog],[role=menu],[role=listbox]`;
const FIELDS = "input,textarea,select";

export type KeyTakenOptions = {
  /** The part's own element: a layer that holds it (or that it holds, its own open popover) is its own, never in
   *  the way of its keys. */
  mine?: Element | null;
  /** A field typed in owns the key (true); false for a modified shortcut that works from a field too (⌘K). */
  fields?: boolean;
  /** A layer pressed in, or open over the page, owns the key (true); false for a key every layer leaves (⌘Z). */
  layers?: boolean;
};

/** Who owns a key heard at the window: true when it is not the window's to take. A window-level shortcut returns
 *  first when it is: another handler took it, an input method composes, the person types in a field or editable text,
 *  it was pressed inside a layer (a dialog, menu, popover, listbox), or a layer is open over the page (for Esc, a tip
 *  too). A layer the part holds (`mine`) is its own. */
export function keyTaken(e: KeyboardEvent, { mine, fields = true, layers = true }: KeyTakenOptions = {}) {
  if (e.defaultPrevented || composing(e)) return true;
  const t = e.target instanceof Element ? e.target : null;
  if (fields && t && ((t as HTMLElement).isContentEditable || t.closest(FIELDS))) return true;
  if (!layers || typeof document === "undefined") return false;
  const own = (l: Element) => !!mine && (l.contains(mine) || mine.contains(l));
  const inside = t?.closest(e.key === "Escape" ? WITHIN : WITHIN_PAGE);
  if (inside && !own(inside)) return true;
  return [...document.querySelectorAll(e.key === "Escape" ? `${HOLDS},${TIPS}` : HOLDS)].some(
    (l) => l.getClientRects().length > 0 && !own(l),
  );
}

/** A field that keeps words of its own while they are typed (and why it refused them) calls `go` to forget them when its
 *  value, as text in `now`, is changed from outside, and when its form is reset (`go(true)`), which may leave the value
 *  as it is. Pass each value the field itself gives to what it returns, or its own change would count as the host's. */
export function useLetGo(own: RefObject<HTMLInputElement | null>, now: string, go: (reset?: boolean) => void) {
  const sent = useRef(now);
  const latest = useRef(go);
  useEffect(() => {
    latest.current = go;
  });
  useEffect(() => {
    if (now === sent.current) return;
    sent.current = now;
    latest.current();
  }, [now]);
  useEffect(() => {
    const reset = (e: Event) => {
      if (e.target === own.current?.form) latest.current(true);
    };
    document.addEventListener("reset", reset);
    return () => document.removeEventListener("reset", reset);
  }, [own]);
  return (value: string) => {
    sent.current = value;
  };
}

/** The one long press: held this long, this still. */
export const LONG_PRESS = { ms: 480, slop: 6 } as const;

type Press = { clientX: number; clientY: number; button?: number; pointerType?: string; preventDefault?: () => void };

/** Pointer handlers for a long press: onLong runs once when a press is held LONG_PRESS.ms within LONG_PRESS.slop. */
export function longPress(onLong: (e: Press) => void, { ms = LONG_PRESS.ms, slop = LONG_PRESS.slop } = {}) {
  let t: ReturnType<typeof setTimeout> | undefined;
  let at: Press | null = null;
  let held = false;
  const end = () => {
    clearTimeout(t);
    at = null;
  };
  return {
    onPointerDown(e: Press) {
      if (e.button) return;
      end();
      held = false;
      at = e;
      t = setTimeout(() => {
        if (!at) return;
        held = true;
        onLong(at);
        at = null;
      }, ms);
    },
    onPointerMove(e: Press) {
      if (at && Math.hypot(e.clientX - at.clientX, e.clientY - at.clientY) > slop) end();
    },
    onPointerUp: end,
    onPointerCancel: end,
    onPointerLeave: end,
    /* the callout (copy, look up) gives way to this press alone; any other press keeps it */
    onContextMenu(e: Press) {
      if (held || at) e.preventDefault?.();
    },
  };
}

/* the last input, read before anything else sees it */
let keyed = false;
// the control a layer gives focus as it opens, until the next key or press
let gift: unknown;
if (typeof document !== "undefined") {
  const on = (type: string, v: boolean) =>
    document.addEventListener(
      type,
      () => {
        keyed = v;
        gift = 0;
      },
      true,
    );
  on("keydown", true);
  on("pointerdown", false);
  on("mousedown", false);
}

/** A layer names the control its opening gives focus (`give`), and that control's tip stays shut on that focus
 *  (`gave`), whatever key opened the layer: the first Escape then shuts the layer, never a tip. */
export function give<T>(el: T): T {
  gift = el;
  return el;
}
export const gave = (el: unknown) => gift === el;

/** Move focus by script: its ring shows only when the last input was a key. */
export const focusBy = (el: HTMLElement | null | undefined, options: FocusOptions = {}) =>
  el?.focus({ preventScroll: true, ...options, focusVisible: keyed } as FocusOptions);

/** A refused send: focus the first wrong field (marked aria-invalid, or refused by the browser) in a form or a part. */
export const focusRefused = (root: ParentNode | null | undefined) =>
  focusBy(root?.querySelector<HTMLElement>('[aria-invalid="true"], :is(input, select, textarea):invalid'), {
    preventScroll: false,
  });

/** Before a sheet's or a form's own key sends, with the element pressed (or one round the fields): true where a field
 *  turned down its typed words and says so. It still holds the value before them, so nothing goes, and the caret is
 *  back in it. */
export function refusedIn(at: Element | null | undefined) {
  const root = at?.closest("form,[role=dialog]") ?? at;
  const wrong = [...(root?.querySelectorAll<HTMLInputElement>("input[aria-invalid=true]") ?? [])].find(
    (i) => i.willValidate && i.validity.customError,
  );
  focusBy(wrong, { preventScroll: false });
  return !!wrong;
}

/** On a phone, a focused field is scrolled 12 clear of the keyboard once it is up (or 400ms on, if it was up). */
export function clearOfKeyboard(el: HTMLElement) {
  const vv = typeof window === "undefined" ? null : window.visualViewport;
  if (!vv || !matchMedia("(pointer: coarse)").matches) return;
  const fit = () => {
    const by = el.getBoundingClientRect().bottom + 12 - vv.offsetTop - vv.height;
    if (document.activeElement !== el || by <= 0) return;
    // the nearest box that scrolls, else the page
    let box = el.parentElement;
    while (box && !(box.scrollHeight > box.clientHeight && /auto|scroll/.test(getComputedStyle(box).overflowY)))
      box = box.parentElement;
    (box ?? window).scrollBy(0, by);
  };
  vv.addEventListener("resize", fit, { once: true });
  setTimeout(fit, 400);
}

/** Base UI's hidden input, the form's copy of a control with no `name`, is fixed at the page's top left: right to left,
 *  as a narrowing page settles, it holds the page past its start edge. Pinned, it keeps to the start edge (a logical
 *  inset: the top right, right to left), as nothing else on the page may pass it. Passes the element on to `ref`. */
export const pinInput =
  (ref?: { current: HTMLInputElement | null } | ((el: HTMLInputElement | null) => void) | null) =>
  (el: HTMLInputElement | null) => {
    if (el?.style.position === "fixed") Object.assign(el.style, { left: "", insetInlineStart: "0" });
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };

/** Where a phone's sheet hangs from: the window's foot, full width. The anchor is the window's last row, so the
 * positioner never takes it for one off the screen (which hides the sheet), and the sheet drawn over that row (offset
 * -1) meets the foot. Spread it on the positioner. */
export const FOOT = {
  anchor: { getBoundingClientRect: () => new DOMRect(0, window.innerHeight - 1, window.innerWidth, 1) },
  side: "top" as const,
  align: "start" as const,
  sideOffset: -1,
  collisionPadding: 0,
};

/** A phone's sheet closed by its grabber: dragged down past a third of the sheet's height, `shut` runs. */
export const dragShut = (shut: () => void) => (e: ReactPointerEvent<HTMLElement>) => {
  const pop = e.currentTarget.closest<HTMLElement>(".mu-float");
  if (!pop) return;
  const y0 = e.clientY;
  const band = e.currentTarget;
  band.setPointerCapture(e.pointerId);
  const move = (m: PointerEvent) => pop.style.setProperty("--mu-drag", `${Math.max(0, m.clientY - y0)}px`);
  // a lift, or a press the browser takes back (a scroll, a system gesture): the listeners go, the sheet goes back
  const up = (u: PointerEvent) => {
    band.removeEventListener("pointermove", move);
    band.removeEventListener("pointerup", up);
    band.removeEventListener("pointercancel", up);
    pop.style.removeProperty("--mu-drag");
    if (u.type === "pointerup" && u.clientY - y0 > pop.offsetHeight / 3) shut();
  };
  band.addEventListener("pointermove", move);
  band.addEventListener("pointerup", up);
  band.addEventListener("pointercancel", up);
};
