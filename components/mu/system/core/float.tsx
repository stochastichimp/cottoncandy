"use client";
// @mu-release 1.0.0

/* ══ Float ═════════════════════════════════════════════════
   The one surface every layer that opens from a control wears (menu,
   context menu, popover, select list, combobox list, toast): the float
   paint, a 1px rim, the float corner (14 at the host's 10), a 6 pad and
   a shadow that follows the light level (18% calm, 25% expressive by
   day; 50% and 65% by night), with a 6% lit top by night at expressive.

   Where it sits: 6 from its trigger with its origin on the trigger, no
   arrow, kept 8 from the window's edge, fixed so a scroller never clips
   it (PLACE, spread on a Base UI Positioner). It enters in --mu-float-in
   on the travel curve (opacity, scale .95 to 1, 8 from the trigger's
   side) and leaves in --mu-float-out to .97 on the exit curve, both as
   transitions, so a close during the open reverses from where it is.
   Under reduced motion it only fades, over --mu-fade, in its place.

   A float is drawn in a portal, so it leaves the section that set the
   light level, the host surface mode, a night or day (your .dark, or
   data-mu-theme), how much an app moves (data-mu-motion), the
   density (data-mu-density), the direction or the language (lang, so a
   Japanese or Chinese page's menu draws its Han glyphs in the same face
   and breaks its lines by the same rules): carry() copies them from its
   trigger. The rows inside a list are the menu's. */

import "./tokens.css";
import "./float.css";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type SetStateAction,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import { focusBy } from "./input";

/* The base gives a sheet's own properties a type as the first sheet opens, and then the whole page is styled again: the
   sheet would stop as it sets out. They are given it here, before anything is drawn. */
["swipe-movement-x", "swipe-movement-y", "snap-point-offset", "swipe-progress", "swipe-strength"].forEach((say, i) => {
  try {
    CSS.registerProperty({
      name: `--drawer-${say}`,
      syntax: i < 3 ? "<length>" : "<number>",
      inherits: false,
      initialValue: i < 3 ? "0px" : i > 3 ? "1" : "0",
    });
  } catch {
    // it has its type already, or there is no page here
  }
});

/** Where every float sits, spread on a Base UI Positioner: 6 from its trigger, 8 from the window's edge, fixed. */
export const PLACE = { sideOffset: 6, collisionPadding: 8, positionMethod: "fixed" } as const;

/** The gap from a float to its trigger, for a Positioner's sideOffset: PLACE's, or more where the trigger's finger
 * target (--mu-hit-min, 44 to a finger) reaches past it, so an open float never lies over the targets of the row it
 * opened from. `from` is the trigger, `height` the anchor's. */
export const clearOf = (from: Element | null, height: number) => {
  const min = from ? Number.parseFloat(getComputedStyle(from).getPropertyValue("--mu-hit-min")) || 0 : 0;
  return Math.max(PLACE.sideOffset, Math.ceil((min - height) / 2));
};

const NIGHT = ".dark, [data-theme='dark']";
// a night or a day said above the trigger: your own night, or our hook (data-mu-theme); the nearest one wins
const THEMED = `${NIGHT}, [data-mu-theme]`;
// where an app's "reduce motion" is honoured: core/motion.ts's STILL_ROOT, the same string (the rules check: hooks)
const STILL_ROOT = '[data-mu-motion="reduce"]:is(:root, .mu-screen, [data-mu-layer], .mu-toasts)';
/* what carry() itself put on each float, so a later carry can take off what the source no longer says (and never
   what the float had of its own) */
type Laid = {
  light?: string;
  surface?: string;
  look?: string;
  theme?: string;
  motion?: string;
  dark?: boolean;
  density?: string;
  dir?: string;
  lang?: string;
};
const carried = new Map<HTMLElement, { from: Element; laid: Laid }>();
let unwatch: (() => void) | undefined;
// a float gone from the page is let go, and the watch with the last one
const sweep = () => {
  for (const to of carried.keys()) if (!to.isConnected) carried.delete(to);
  if (!carried.size) unwatch?.();
};
// every float carried and still on the page, laid again; set up with the first carry and let go with the last float
const again = () => {
  sweep();
  for (const [to, c] of carried) if (c.from.isConnected) lay(c.from, to, c.laid);
};
const watch = () => {
  // a hook or a light level anywhere, or <html>'s night (class, data-theme or style)
  const deep = new MutationObserver(again);
  deep.observe(document.documentElement, {
    attributes: true,
    subtree: true,
    attributeFilter: [
      "data-mu-theme",
      "data-mu-surface",
      "data-mu-look",
      "data-mu-motion",
      "data-mu-light",
      "data-mu-density",
      "dir",
      "lang",
    ],
  });
  const html = new MutationObserver(again);
  html.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
  unwatch = () => {
    deep.disconnect();
    html.disconnect();
    unwatch = undefined;
  };
};
function lay(from: Element, to: HTMLElement, laid: Laid) {
  // an attribute set when the source says it, taken off when it no longer does; written only when it changes, so the
  // watch never hears its own write
  const attr = (
    name: string,
    k: "surface" | "look" | "theme" | "motion" | "density" | "dir" | "lang",
    v: string | null | undefined,
  ) => {
    // one the float already says of its own is never counted as laid, so it is never taken off
    if (v) {
      if (to.getAttribute(name) !== v) {
        to.setAttribute(name, v);
        laid[k] = v;
      }
    } else {
      if (laid[k] !== undefined && to.getAttribute(name) === laid[k]) to.removeAttribute(name);
      laid[k] = undefined;
    }
  };
  const level = getComputedStyle(from).getPropertyValue("--mu-light").trim();
  const had = to.style.getPropertyValue("--mu-light");
  if (level) {
    if (had !== level) {
      to.style.setProperty("--mu-light", level);
      laid.light = level;
    }
  } else {
    if (laid.light && had === laid.light) to.style.removeProperty("--mu-light");
    laid.light = undefined;
  }
  attr("data-mu-surface", "surface", from.closest("[data-mu-surface]")?.getAttribute("data-mu-surface"));
  // the theme a section wears (data-mu-look), so its menus and dialogs wear it too
  attr("data-mu-look", "look", from.closest("[data-mu-look]")?.getAttribute("data-mu-look"));
  const near = from.closest(THEMED);
  const theme = near?.getAttribute("data-mu-theme");
  attr("data-mu-theme", "theme", theme);
  // a float wearing a look (data-mu-look on it) meets that look's day on itself, so it says the night again
  const dark = !theme && !!near && (to.hasAttribute("data-mu-look") || !to.parentElement?.closest(NIGHT));
  // .dark taken off only when carry put it there (a float's own stays)
  if (dark && !to.classList.contains("dark")) {
    to.classList.add("dark");
    laid.dark = true;
  } else if (!dark && laid.dark) {
    to.classList.remove("dark");
    laid.dark = false;
  }
  const calm = from.closest('[data-mu-motion="calm"]') ? "calm" : undefined;
  attr("data-mu-motion", "motion", from.closest(STILL_ROOT) ? "reduce" : calm);
  // the density the screen root sets (a compact page's menu rows are compact too), and the direction where the portal
  // would read another (a right-to-left section on a left-to-right page)
  attr("data-mu-density", "density", from.closest("[data-mu-density]")?.getAttribute("data-mu-density"));
  const dir = getComputedStyle(from).direction;
  const there = to.parentElement ? getComputedStyle(to.parentElement).direction : dir;
  attr("dir", "dir", dir !== there ? dir : undefined);
  // the language, where the portal would read another (a Japanese section on an English page): the face its Han glyphs
  // take and its line breaking follow lang, as an app's sheet sets them per :lang
  const lang = from.closest("[lang]")?.getAttribute("lang") ?? "";
  const home = to.parentElement?.closest("[lang]")?.getAttribute("lang") ?? "";
  attr("lang", "lang", lang !== home ? lang : undefined);
}
/** Copies what the trigger's place sets onto a float drawn in a portal: the light level, the host surface mode, the
 * theme (`data-mu-look`), the nearest night or day (your night section, or `data-mu-theme`), how much an app moves, reduced or calm (`data-mu-motion`, from
 * the screen root or a float it was carried to; one on `<html>` reaches the portal by itself), the density
 * (`data-mu-density`), and the direction and the language, where the portal's own would differ (`dir`, `lang`). Call it when the float
 * mounts. Each call sets what the source says and takes off what it no longer says, and while the float is on the
 * page it is carried again whenever a hook, a light level or `<html>`'s night changes. */
export function carry(from: Element | null | undefined, to: HTMLElement | null) {
  // a float's ref let go: once the commit has taken it off the page, it and the watch are let go
  if (!to) return void queueMicrotask(sweep);
  if (!from) return;
  sweep();
  const c = carried.get(to) ?? { from, laid: {} };
  c.from = from;
  carried.set(to, c);
  // a source taken off the page (an opener deleted while its float is open) says nothing: what was laid stays
  if (from.isConnected) lay(from, to, c.laid);
  if (!unwatch) watch();
}

// a phone, to a finger: a submenu drills in place, a select and a form dialog open as a bottom sheet
const PHONE = "(pointer: coarse) and (width < 600px)";
const phone = (on: () => void) => {
  const m = matchMedia(PHONE);
  m.addEventListener("change", on);
  return () => m.removeEventListener("change", on);
};
/** A phone, to a finger: a submenu drills in place, a select and a form dialog open as a bottom sheet. */
export const usePhone = () =>
  useSyncExternalStore(
    phone,
    () => matchMedia(PHONE).matches,
    () => false,
  );

/** A layer's open state, held by you (`open` with `onOpenChange`) or by itself (`defaultOpen`); a change you make
 * never calls you back. */
export function useOpen(open?: boolean, defaultOpen?: boolean, onOpenChange?: (open: boolean) => void) {
  const [own, setOwn] = useState(!!defaultOpen);
  const shown = open ?? own;
  const set = (o: boolean) => {
    if (o === shown) return;
    setOwn(o);
    onOpenChange?.(o);
  };
  return [shown, set] as const;
}

/** A value held by you (`value`, with its callback) or by itself (`defaultValue`): useOpen's twin for any value (a
 * choice, a range, an order). `set` keeps the next value only while you don't hold it (a function of the last one
 * too), then hands it to `onValueChange`; left out, the part says it in its own words. Unlike useOpen, the same value
 * again is still said, as a control's own change is. */
export function useValue<T>(value: T | undefined, defaultValue: T | (() => T), onValueChange?: (value: T) => void) {
  const [own, setOwn] = useState(defaultValue);
  // a value that was given and is taken away (the open record gone from an address) begins again, and never falls back
  // on the one picked before it was given
  const given = value !== undefined;
  const [was, setWas] = useState(given);
  if (given !== was) {
    setWas(given);
    if (!given) setOwn(defaultValue);
  }
  const now = value === undefined ? own : value;
  const set = (next: SetStateAction<T>) => {
    if (value === undefined) setOwn(next);
    onValueChange?.(typeof next === "function" ? (next as (last: T) => T)(now) : next);
  };
  return [now, set] as const;
}

/** An action (core/action) whose presses go to places (a page, a chat, a row to open): the last one pressed wins. Another
 * place pressed while one is out goes at once, and the earlier answer says nothing any more (a refusal still reaches
 * `onError`); the same place again does nothing. `of` names the place a press goes to, itself unless you say. */
export function useLast<A extends unknown[], T extends { run: (...args: A) => Promise<boolean>; reset: () => void }>(
  action: T & { run: (...args: A) => Promise<boolean> },
  of: (...args: A) => unknown = (...args) => args[0],
): T {
  const at = useRef<unknown>(undefined);
  const run = (...args: A) => {
    const to = of(...args);
    if (to !== at.current) action.reset();
    at.current = to;
    return action.run(...args);
  };
  return { ...action, run };
}

/** A hand-off between layers of one kind (tooltips, previews): while one is open, or within `ms` of one closing, the
 * next opens at once. Module-wide, so it needs no provider. */
export function handoff(ms: number) {
  // who is open, by owner: a layer told twice that it opened (focus and the pointer in one tick) still counts once
  const open = new Set<object>();
  let closed = 0;
  return {
    quick: () => open.size > 0 || Date.now() - closed < ms,
    opened: (who: object) => {
      open.add(who);
    },
    closed: (who: object) => {
      if (open.delete(who)) closed = Date.now();
    },
  };
}

/* the last control used outside a layer, and the rows beside its row: what opened a layer that has no trigger (a
   dialog opened from a menu row, a shortcut or a table row), and where focus goes when a layer's opener has left the
   page (a row deleted from its own menu or dialog). A toast's keys are never an opener: a toast leaves as it acts. Nor
   are the stops a layer sets before and after itself to send Tab round: they stand outside it, and are part of it */
const CONTROL = "button, a[href], input, select, textarea, [tabindex]:not([tabindex='-1'])";
const ROW = "[role=row], tr, li, [data-row]";
type Used = { el?: Element; next?: Element | null; prev?: Element | null };
let used: Used = {};
// the same inside each layer: what opened one over it that has no trigger (a dialog from the menu of a sheet's row)
const within = new WeakMap<Element, Used>();
// from the module's load, so the press that opens the first layer is noted too
if (typeof document !== "undefined") {
  const note = (e: Event) => {
    const t = e.target;
    if (!(t instanceof Element) || t.closest("[data-base-ui-focus-guard], .mu-toasts")) return;
    // a row the keys reach takes focus before its list makes it the one stop, so it is no control yet: read first, or
    // the region that scrolls round the rows would be the nearest one
    const el = e.type === "focusin" && t.matches(`:is(${ROW}):focus-visible`) ? t : t.closest(CONTROL);
    if (!el) return;
    const row = t.closest(ROW);
    const now = { el, next: row?.nextElementSibling, prev: row?.previousElementSibling };
    const layer = t.closest("[data-mu-layer]");
    if (layer) within.set(layer, now);
    else used = now;
  };
  document.addEventListener("focusin", note, true);
  document.addEventListener("pointerdown", note, true);
}
/** The last control used outside a layer, while it is on the page: what opened a layer that has no trigger (it
 * carries its light from it and grows from it). */
export const opener = () => (used.el?.isConnected ? used.el : null);

/* the opener has gone: the row after its row (or before it, at the end), else the sheet or dialog it stood in, else the
   page's heading */
function fallback(was = used, layer?: Element): boolean {
  const row = [was.next, was.prev].find((r) => r?.isConnected && r.getClientRects().length);
  const to =
    (row && (row.matches(CONTROL) ? row : (row.querySelector(CONTROL) ?? (row.matches("[tabindex]") ? row : null)))) ??
    layer ??
    document.querySelector("main h1") ??
    document.querySelector("h1");
  if (!(to instanceof HTMLElement)) return true;
  if (!to.matches(CONTROL)) to.tabIndex = -1;
  focusBy(to);
  return false;
}

/** Where focus goes when a layer shuts (a popup's finalFocus): back to its opener, with a ring only when the last
 * input was a key (focusBy), so a picked row or a press leaves none. A layer with no trigger (opened from state) takes
 * the last control used outside a layer as its opener; over a sheet or a dialog still open, the last one used in
 * that. Focus the person moved elsewhere (a press on another control)
 * stays there. An opener that has left the page hands focus to the row after its row (or before it), else the page's
 * heading, else Base UI's own fallback. */
export const giveBack = (to: { current: Element | null }) => (): boolean => {
  // the sheet or dialog still open under it: focus never goes behind it (the one shutting is closed by now, and a free
  // sheet holds nothing)
  const under = [...document.querySelectorAll("[data-mu-layer][role$=dialog]:not([data-closed], [data-free] *)")].pop();
  const was = (under && within.get(under)) ?? used;
  const el = to.current ?? was.el;
  const lost = () => !document.activeElement || document.activeElement === document.body;
  // a sheet taken off the page as it shuts still looks open here: a frame later, focus goes to the page instead
  if (under)
    requestAnimationFrame(() => {
      if (under.isConnected && !under.matches("[data-closed]")) return;
      if (!lost() && !under.contains(document.activeElement)) return;
      if (used.el instanceof HTMLElement && used.el.isConnected) focusBy(used.el);
      else fallback();
    });
  if (!(el instanceof HTMLElement) || !el.isConnected) return fallback(was, under);
  const a = document.activeElement;
  if (a && a !== document.body && !a.closest("[data-mu-layer]")) return false;
  focusBy(el);
  // the opener can leave the page in the same update that shut its layer (a row deleted from its own menu): look
  // again a frame later
  requestAnimationFrame(() => {
    if (!el.isConnected && lost()) fallback(was, under);
  });
  return false;
};

/** After a layer has shut (a Root's onOpenChangeComplete): an opener that took focus back with a ring is focused
 * again by focusBy, so the ring stays after a key and goes after a press. Base UI returns focus with a ring only
 * after a key, but leaves a press to the browser, which may keep the ring an earlier key drew. */
export function settle(el: Element | null) {
  // Base UI gives focus back once the popup has gone, after this runs: look a frame later
  requestAnimationFrame(() => {
    if (!(el instanceof HTMLElement) || document.activeElement !== el || !el.matches(":focus-visible")) return;
    el.blur();
    focusBy(el);
  });
}

export type FloatProps = ComponentPropsWithoutRef<"div">;

/** The float surface as a plain element, for a layer drawn by hand. Base UI popups take the class `mu-float`. */
export const Float = forwardRef<HTMLDivElement, FloatProps>(function Float({ className, ...rest }, ref) {
  return <div data-slot="float" {...rest} ref={ref} data-mu-system="core" className={cn("mu-float", className)} />;
});
