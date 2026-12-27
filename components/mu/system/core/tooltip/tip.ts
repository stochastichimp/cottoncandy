"use client";
// @mu-release 1.0.0

/* ══ Tip ═══════════════════════════════════════════════════
   The tooltip's light half: what a control needs before its tip shows.
   An icon key's name (useNameTip) and an off control's reason
   (OffReason) watch their control here, with the same rest, focus,
   long press, hand-off and look as the core Tooltip round a control; the
   layer itself (Base UI's tooltip and its placing, ./layer) loads on the
   control's first rest, focus or press, so a page of keys no one rests
   on never loads it. */

import {
  type ComponentType,
  cloneElement,
  createContext,
  createElement,
  Fragment,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { handoff } from "../float";
import { composing, longPress } from "../input";
import type { LayerProps } from "./layer";

type TipSide = LayerProps["side"];

/** While a tooltip is open, or within 300ms of one closing, the next shows at once and without its fade. */
export const tips = handoff(300);

/** True inside a tooltip: an off control with a reason draws its own tip only where no tooltip already names it. */
export const InTooltip = createContext(false);

/* Base UI's tooltips with no provider share one group: the one that opens shuts the one open before at once. A name
   tip is no Base UI trigger, so it joins this one, as the core Tooltip does (Base UI shuts one Tooltip for another
   itself). True: another was open, so this one shows as a hand-off */
let now: { who: object; shut: () => void; base: boolean } | null = null;
export const group = {
  opened(who: object, shut: () => void, base: boolean) {
    const was = now;
    now = { who, shut, base };
    if (!was || was.who === who) return false;
    if (!(was.base && base)) was.shut();
    return true;
  },
  busy: (who: object) => !!now && now.who !== who,
  closed(who: object) {
    if (now?.who === who) now = null;
  },
};

/* Base UI's safe triangle (floating-ui's safePolygon) for a tip above or below its control: leaving the control
   toward its tip, or along the trough between them, keeps it; anywhere else, or resting on the way, shuts it */
function toward(x: number, y: number, ref: Element, tip: () => Element | null, shut: () => void) {
  let landed = false;
  let last: [number, number, number] | null = null;
  let t: ReturnType<typeof setTimeout> | undefined;
  const close = () => {
    clearTimeout(t);
    shut();
  };
  // slower than 0.1px a millisecond
  const slow = (cx: number, cy: number) => {
    const at = performance.now();
    const was = last;
    last = [cx, cy, at];
    if (!was || at === was[2]) return false;
    return (cx - was[0]) ** 2 + (cy - was[1]) ** 2 < ((at - was[2]) * 0.1) ** 2;
  };
  const crosses = (px: number, py: number, xi: number, yi: number, xj: number, yj: number) =>
    yi >= py !== yj >= py && px <= ((xj - xi) * (py - yi)) / (yj - yi) + xi;
  return (e: MouseEvent, leave = false) => {
    clearTimeout(t);
    const fl = tip();
    const side = fl?.getAttribute("data-side");
    if (!fl || !side) return;
    const target = e.target as Node;
    if (fl.contains(target)) {
      landed = true;
      if (!leave) return;
    }
    if (ref.contains(target)) {
      landed = false;
      if (!leave) {
        landed = true;
        return;
      }
    }
    if (leave && e.relatedTarget instanceof Node && fl.contains(e.relatedTarget)) return;
    if (side !== "top" && side !== "bottom") return close();
    const top = side === "top";
    const r = ref.getBoundingClientRect();
    const f = fl.getBoundingClientRect();
    if (top ? y >= r.bottom - 1 : y <= r.top + 1) return close();
    const { clientX: cx, clientY: cy } = e;
    const wide = f.width > r.width;
    const [l, rt] = wide ? [r.left, r.right] : [f.left, f.right];
    const [y1, y2] = top ? [r.top + 1, f.bottom - 1] : [f.top + 1, r.bottom - 1];
    if (cx >= l && cx <= rt && cy >= Math.min(y1, y2) && cy <= Math.max(y1, y2)) return;
    if (landed && !(cx >= r.x && cx <= r.right && cy >= r.y && cy <= r.bottom)) return close();
    if (!leave && slow(cx, cy)) return close();
    const right = x > f.right - f.width / 2;
    const off = wide ? 0.25 : 2;
    const x1 = wide || right ? x + off : x - off;
    const x2 = wide ? x - off : right ? x + off : x - off;
    const py = top ? y + 1.5 : y - 0.5;
    const [near, far] = top ? [f.bottom - 0.5, f.top] : [f.top + 0.5, f.bottom];
    const yl = right || wide ? near : far;
    const yr = right ? (wide ? near : far) : near;
    let inside = false;
    const edges: [number, number, number, number][] = [
      [x1, py, x2, py],
      [x2, py, f.left, yl],
      [f.left, yl, f.right, yr],
      [f.right, yr, x1, py],
    ];
    for (const [xi, yi, xj, yj] of edges) if (crosses(cx, cy, xi, yi, xj, yj)) inside = !inside;
    if (!inside) close();
    else if (!landed) t = setTimeout(close, 40);
  };
}

type Tip = ComponentType<LayerProps & RefAttributes<HTMLDivElement>>;
// the layer, loaded once for the page on the first control that asks
let Layer: Tip | null = null;
let coming: Promise<Tip> | null = null;
const load = () =>
  (coming ??= import("./layer").then(
    (m) => (Layer = m.TipLayer),
    (e) => {
      coming = null; // a load that failed (the network) is tried again on the next rest
      throw e;
    },
  ));
/* the layer, once this control has asked for it (a rest, a focus or a press on it) */
function useLayer() {
  const [L, setL] = useState<Tip | null>(null);
  const [ask] = useState(() => () => {
    if (Layer) setL(() => Layer);
    else
      load().then(
        (C) => setL(() => C),
        () => {},
      );
  });
  return [L, ask] as const;
}

// a key that moves focus just now: an off control it lands on (Tab, or an arrow, Home, End or a page key in a toolbar
// or a roving group) shows its reason; one focused by a script, a press or another key (Enter, Space) shows nothing
let keyed = false;
const MOVES = /^(Tab|Arrow|Home$|End$|Page)/;
if (typeof document !== "undefined") {
  document.addEventListener("keydown", (e) => (keyed = MOVES.test(e.key)), true);
  document.addEventListener("pointerdown", () => (keyed = false), true);
}

// a control that takes no children (a field, a list box): its reason's line sits beside it, never in it
const BESIDE = new Set(["input", "textarea", "select", "img"]);

/** An off control that says why (the core Key, an off segmented option, a toolbar key): the reason is its
 *  description, a hidden line its aria-describedby points at (Safari reads it, where aria-description alone is not
 *  read), and it shows in a tip of the core tooltip's look on a rest, a keyboard focus (Tab, or an arrow, Home or End
 *  in a toolbar or a roving group) or a tap (touch has no hover), unless a tooltip already names the control or the
 *  control has a title of its own. The line goes in the control, after its own children (a control that takes none,
 *  an input or a textarea, gets it just after itself); the child is one element that takes children as a list. The
 *  tip sits beside the control, never round it, so a reason that comes or goes never draws the control anew: it keeps
 *  its focus. */
export function OffReason({ reason, side, children }: { reason?: string; side?: TipSide; children: ReactElement }) {
  const id = useId();
  const wrapped = useContext(InTooltip);
  const p = children.props as { "aria-describedby"?: string; title?: string; children?: ReactNode };
  // its own tip, unless a tooltip already names it or it has a title of its own (one that is not the reason)
  const own = !!reason && !wrapped && (p.title === undefined || p.title === reason);
  const beside = typeof children.type === "string" && BESIDE.has(children.type);
  const line = reason && createElement("span", { id, hidden: true }, reason);
  const props = reason
    ? { "aria-describedby": [p["aria-describedby"], id].filter(Boolean).join(" "), ...(own && { title: undefined }) }
    : {};
  const el = beside ? cloneElement(children, props) : cloneElement(children, props, p.children, line);
  return createElement(
    Fragment,
    null,
    el,
    beside && line,
    own && createElement(OffTip, { line: id, beside, reason, side }),
  );
}

/* the reason's tip, anchored to the control its hidden line sits in */
function OffTip({ line, beside, reason, side }: { line: string; beside: boolean; reason: string; side?: TipSide }) {
  const at = useRef<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);
  // open now, for Esc: the key is spent only on a tip that was open
  const open = useRef(false);
  const [me] = useState<object>(() => ({}));
  const [L, ask] = useLayer();
  const [get] = useState(() => () => at.current);
  useEffect(() => {
    const ln = document.getElementById(line);
    const el = (beside ? ln?.previousElementSibling : ln?.parentElement) as HTMLElement | null | undefined;
    if (!el) return;
    at.current = el;
    let t: ReturnType<typeof setTimeout> | undefined;
    const set = (o: boolean | ((s: boolean) => boolean), ms = 0) => {
      clearTimeout(t);
      t = setTimeout(() => setShown(o), ms);
    };
    const mouse = (e: PointerEvent) => e.pointerType === "mouse";
    const on: [EventTarget, string, (e: never) => void][] = [
      [
        el,
        "pointerenter",
        (e: PointerEvent) => {
          ask();
          if (mouse(e)) set(true, tips.quick() ? 0 : 280);
        },
      ],
      [el, "pointerleave", (e: PointerEvent) => mouse(e) && set(false, 80)],
      // a finger has no hover: a tap shows it, the next shuts it; a click puts it away, as a tooltip's does
      [
        el,
        "pointerdown",
        (e: PointerEvent) => {
          ask();
          set(mouse(e) ? false : (s) => !s);
        },
      ],
      [
        el,
        "focus",
        () => {
          ask();
          if (keyed) set(true);
        },
      ],
      [el, "blur", () => set(false)],
      // Esc puts the tip away; an open one spends the key (a dialog round it stays), a shut one lets it go on
      [
        el,
        "keydown",
        (e: KeyboardEvent) => {
          if (composing(e) || e.key !== "Escape") return;
          if (open.current) e.stopPropagation();
          set(false);
        },
      ],
      [document, "pointerdown", (e: PointerEvent) => !el.contains(e.target as Node) && set(false)],
    ];
    for (const [to, type, f] of on) to.addEventListener(type, f as EventListener);
    return () => {
      clearTimeout(t);
      for (const [to, type, f] of on) to.removeEventListener(type, f as EventListener);
    };
  }, [line, beside, ask]);
  useEffect(() => {
    open.current = shown;
    if (shown) tips.opened(me);
    else tips.closed(me);
    return () => tips.closed(me);
  }, [shown, me]);
  return L && createElement(L, { at: get, open: shown, onClose: () => setShown(false), words: reason, side });
}

/** An icon key's name (and its shortcut) for a control that draws itself (the core Key): the core Tooltip's rest
 *  (280ms of a still pointer, at once in a hand-off), keyboard focus, long press, grace (80ms), safe way onto the tip
 *  and look, with its layer loaded on the control's first rest, focus or press. `open` and `onOpenChange` hold it;
 *  spread `props` on the control (its ref is `at`) and draw `layer` beside it. */
export function useNameTip(
  at: RefObject<HTMLElement | null>,
  {
    on,
    side = "top",
    open,
    onOpenChange,
  }: {
    on: boolean;
    side?: TipSide;
    open: boolean;
    onOpenChange: (open: boolean, why?: "focus" | "dismiss" | "hover") => void;
  },
) {
  const [quick, setQuick] = useState(false);
  // how it last opened or shut (a keyboard focus, a dismissal) or that it showed in a hand-off: Base UI's data-instant
  const [how, setHow] = useState<"focus" | "dismiss" | undefined>();
  const [after, setAfter] = useState(false);
  const [L, ask] = useLayer();
  const pop = useRef<HTMLDivElement | null>(null);
  const [get] = useState(() => () => at.current);
  const [me] = useState<object>(() => ({}));
  const flip = (o: boolean, why?: "focus" | "dismiss" | "hover") => {
    if (o === open) return;
    if (o) {
      setQuick(tips.quick());
      setAfter(group.busy(me));
    }
    if (why) setHow(why === "hover" ? undefined : why);
    onOpenChange(o, why);
  };
  // the latest flip and open state, to the listeners set once
  const latest = useRef({ flip, open });
  useEffect(() => {
    latest.current = { flip, open };
  });
  // the pointer's rest to open and its grace to close, one at a time; `set` puts it so now. A close (or a press) holds
  // the pointer's rest off until it comes onto the control again; leaving toward the tip keeps it (the safe triangle)
  const [time] = useState(() => {
    let wait: ReturnType<typeof setTimeout> | undefined;
    let resting = false;
    let held = false;
    let watch: (() => void) | null = null;
    let step: ((e: MouseEvent, leave?: boolean) => void) | null = null;
    const stop = () => {
      clearTimeout(wait);
      resting = false;
    };
    const unwatch = () => {
      watch?.();
      watch = null;
      step = null;
    };
    const set = (o: boolean, why?: "focus" | "dismiss" | "hover") => {
      stop();
      unwatch();
      if (!o) held = true;
      latest.current.flip(o, why);
    };
    const shut = () => {
      unwatch();
      stop();
      wait = setTimeout(() => set(false, "hover"), 80);
    };
    return {
      set,
      stop,
      enter() {
        held = false;
        stop();
        unwatch();
      },
      // a still pointer: a move of under 1.4px goes on resting
      rest(e: PointerEvent) {
        if (latest.current.open || (resting && e.movementX ** 2 + e.movementY ** 2 < 2)) return;
        stop();
        resting = true;
        wait = setTimeout(() => {
          resting = false;
          if (!held && !latest.current.open) set(true, "hover");
        }, 280);
      },
      leave(e: PointerEvent, el: Element) {
        stop();
        unwatch();
        if (!latest.current.open) return;
        // a tip whose layer is still on its way has no safe way to watch: the same grace
        if (!pop.current) return shut();
        const go = toward(e.clientX, e.clientY, el, () => pop.current, shut);
        const move = (m: MouseEvent) => go(m);
        document.addEventListener("mousemove", move);
        watch = () => document.removeEventListener("mousemove", move);
        step = go;
        go(e, true);
      },
      // the pointer on the tip holds it open; off it, the safe way watched reads that leave (as Base UI's tip does), or
      // with none, the same grace
      hover: (inside: boolean, e?: MouseEvent) => (inside ? stop() : step ? e && step(e, true) : shut()),
    };
  });
  // this tooltip, to the hand-off and the group; gone from the page, it is closed. Open in them only while it shows: a
  // holder that keeps it shut (a key's tip on a focus a script gave) leaves no tip counted open
  useEffect(
    () => () => {
      tips.closed(me);
      group.closed(me);
    },
    [me],
  );
  useEffect(() => {
    if (!open) {
      tips.closed(me);
      group.closed(me);
      return;
    }
    tips.opened(me);
    group.opened(me, () => time.set(false), false);
  }, [open, me, time]);
  useEffect(() => {
    const el = at.current;
    if (!on || !el) return;
    // a pen hovers as a mouse does (Base UI's tip counts it so); only a finger does not
    const mouse = (e: PointerEvent) => e.pointerType !== "touch";
    const off = () => el.getAttribute("aria-disabled") === "true" || (el as HTMLButtonElement).disabled === true;
    // a finger's long press shows it and spends that press; the next press anywhere puts it away
    let spent = false;
    const away = () => {
      document.removeEventListener("pointerdown", away, true);
      latest.current.flip(false);
    };
    const held = longPress((e) => {
      if (e.pointerType === "mouse") return;
      spent = true;
      time.set(true, "hover");
      document.addEventListener("pointerdown", away, true);
    });
    // a window that comes back to the front gives the control its focus again: that is no keyboard focus
    let back = false;
    let later: ReturnType<typeof setTimeout> | undefined;
    const listen: [EventTarget, string, (e: never) => void, boolean?][] = [
      [
        el,
        "pointerenter",
        (e: PointerEvent) => {
          ask();
          if (!mouse(e)) return;
          time.enter();
          // in a hand-off it shows at once, else on a rest that a move starts (a key that comes under a still pointer, as a
          // page scrolls, shows nothing)
          if (tips.quick()) time.set(true, "hover");
        },
      ],
      [
        el,
        "pointermove",
        (e: PointerEvent) => {
          held.onPointerMove(e);
          if (mouse(e)) time.rest(e);
        },
      ],
      [
        el,
        "pointerleave",
        (e: PointerEvent) => {
          held.onPointerLeave();
          if (mouse(e)) time.leave(e, el);
        },
      ],
      // keyboard focus shows it at once, even after an Esc put it away; a focus a click made shows nothing
      [
        el,
        "focusin",
        () => {
          ask();
          if (back) back = false;
          else if (el.matches(":focus-visible")) time.set(true, "focus");
        },
      ],
      [el, "focusout", (e: FocusEvent) => !el.contains(e.relatedTarget as Node) && time.set(false)],
      [window, "blur", () => (back = document.activeElement === el)],
      [window, "focus", () => (later = setTimeout(() => (back = false)))],
      [
        el,
        "pointerdown",
        (e: PointerEvent) => {
          ask();
          spent = false;
          held.onPointerDown(e);
          // a press shuts it (and a rest on its way); an off control's press does nothing, so it never shuts the tip:
          // a tap opens its reason and the next tap shuts it
          if (!off()) time.set(false, latest.current.open ? "dismiss" : undefined);
          else if (e.pointerType === "touch") time.set(!latest.current.open);
        },
      ],
      // Esc puts an open tip away and spends the key (a dialog round it stays); a shut one lets it go on
      [
        el,
        "keydown",
        (e: KeyboardEvent) => {
          if (composing(e) || e.key !== "Escape" || !latest.current.open) return;
          e.stopPropagation();
          time.set(false, "dismiss");
        },
      ],
      // a press by Enter or Space shuts it too (a long press's click never gets here: it is spent at the document)
      [el, "click", () => !off() && time.set(false, latest.current.open ? "dismiss" : undefined)],
      [el, "pointerup", () => held.onPointerUp()],
      [el, "pointercancel", () => held.onPointerCancel()],
      [el, "contextmenu", (e: MouseEvent) => held.onContextMenu(e as PointerEvent)],
      // the click a long press would make is spent: it reaches nothing
      [
        document,
        "click",
        (e: MouseEvent) => {
          if (!spent || !el.contains(e.target as Node)) return;
          spent = false;
          e.preventDefault();
          e.stopPropagation();
        },
        true,
      ],
    ];
    for (const [to, type, f, cap] of listen) to.addEventListener(type, f as EventListener, cap);
    return () => {
      time.enter();
      held.onPointerCancel();
      clearTimeout(later);
      document.removeEventListener("pointerdown", away, true);
      for (const [to, type, f, cap] of listen) to.removeEventListener(type, f as EventListener, cap);
    };
  }, [at, on, ask, time]);
  return {
    // a hover trigger (the hover tests find it so), and no title: it is the name now, so a native tip never shows too
    // (the open mark only while it shows, so a menu's own mark on the same key stands)
    props: on ? { "data-mu-hover": "", title: "", ...(open && { "data-popup-open": "" }) } : {},
    layer: (words: ReactNode, shortcut?: string) =>
      on &&
      L &&
      createElement(L, {
        ref: pop,
        at: get,
        open,
        onClose: (why?: string) => time.set(false, why === "escape-key" ? "dismiss" : undefined),
        words,
        shortcut,
        side,
        handoff: quick,
        instant: open && after ? "delay" : how,
        onHover: time.hover,
        keep: true,
      }),
  };
}
