"use client";

/* ══ Undo toast ═════════════════════════════════════════════
   The toast buds out of the button you pressed and drops to rest; Undo
   pulls it back in, and if time runs out it sinks away.

   One body, a liquid. The toast, the button's own outline and a strand
   between them are plain shapes in one layer that is blurred and cut
   back to a crisp edge (an SVG filter: blur, alpha threshold, the shapes
   on top), so where they meet they merge like goo. One soft shadow is
   cast from the merged outline. The words sit on a layer above, never
   inside the filter, so text is never smeared.

   Geometry (one flight, t from 0 to 1):
   - the body is the pressed button's box at t = 0 and the toast's box at
     t = 1, a pill (radius h/2) all the way;
   - the button's own outline fades in over the first fifth of the flight
     and out with the rest of it, so at rest nothing covers the button;
   - a strand 12px wide (the prototype's) hangs from the button's lower
     edge, overlapping it by 6, to the body, thinning out by t = 0.7;
   - the layer is sized once per flight to cover both boxes plus BLEED,
     about three blurs, so the filter never cuts the edge of the goo.

   Timing: the drop rides DROP, a spring with one small overshoot (bounce
   0.15; the family allows 0.2 for a landing): a 300px fall in glide's
   0.3s reads as a jump cut. Undo pulls it back on the same spring. Expiry
   sinks it SINK px over --mu-morph while it fades. The countdown is the
   ring's CSS animation, so hover and focus pause it in CSS, and its end
   is the expiry: no timer to keep in step.

   Repeats: one toast at a time, so Undo always means the last thing you
   did. A repeat in the same `group` merges in (a bead buds from the new
   button and joins the toast, the count goes up, and Undo reverses them
   all, newest first). Anything else keeps the earlier change (its
   onExpire runs) and its bead takes the toast over.

   Its words morph: when they change ("Archived" to "Undoing…" to
   "Restored") the old line leaves through a blur as the new one arrives
   from one, in place (POLISH, Choreography), never two legible at once.

   Swipe it away: it follows the finger 1:1 for TRAVEL px, then gives
   (each px past it moves GIVE), so it feels held by a rubber band; let go
   past THROW px and it leaves along the swipe (the change stands, as on
   Escape), short of it and it springs home on spring.glide's CSS twin
   (--mu-ease-glide), the same spring the bead's merge rides in JS.

   Reduced motion: no flight and no bead; the toast is at rest at once,
   the words swap without the blur, the countdown ticks in steps, and a
   swipe still tracks and snaps. */

import "../foundation.css";
import "./undo-toast.css";
import { animate, motionValue } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  type PointerEvent,
  type RefObject,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import { ease, spring, time, useLatest, useStill } from "../motion";
import { useSound } from "../sounds";

const DROP = { ...spring.glide, visualDuration: 0.5, bounce: 0.15 };
const SINK = 24;
const BLEED = 30;
const HOLD = 900; // "Restored" stays long enough to read before the toast goes home
const TRAVEL = 20; // px a swipe follows the finger 1:1
const GIVE = 0.25; // past it, each px of finger moves the toast this much
const THROW = 64; // px of finger that let it go
const OUT = 60; // px it travels on along the swipe as it leaves
const NUDGE = 6; // px a press may wander and still be a click

/* ── toast(): call it from the press; one <UndoToast /> shows it ── */
export type UndoToastOptions = {
  /** What happened; a function gets the count when repeats merge. */
  message: string | ((count: number) => string);
  /** Reverses the change; may return a promise. */
  undo?: () => unknown;
  /** Time ran out: the change stands. */
  onExpire?: () => void;
  /** ms before it expires (5000). */
  duration?: number;
  /** What it buds from; the element you pressed if left out. */
  anchor?: Element | null;
  /** Repeats with the same group merge into one toast. */
  group?: string;
};
type Live = UndoToastOptions & { n: number; undos: UndoToastOptions["undo"][] };
let live: Live | null = null;
let pressed: Element | null = null;
const subs = new Set<() => void>();
const set = (next: Live | null) => {
  live = next;
  for (const f of subs) f();
};
const watch = (f: () => void) => {
  subs.add(f);
  return () => subs.delete(f);
};

export function toast(o: UndoToastOptions) {
  const at = o.anchor ?? (pressed?.isConnected ? pressed : document.activeElement);
  if (live && o.group && live.group === o.group)
    set({ ...live, ...o, anchor: at, n: live.n + 1, undos: [...live.undos, o.undo] });
  else {
    live?.onExpire?.();
    set({ ...o, anchor: at, n: 1, undos: [o.undo] });
  }
}

export type UndoToastLabels = { undo?: string; undoing?: string; restored?: string; failed?: string };
export type UndoToastState = "closed" | "open" | "undoing" | "restored" | "failed";

export type UndoToastProps = Omit<ComponentProps<"div">, "children"> & {
  /** Shown or not; leave it out and it shows what toast() sends. */
  open?: boolean;
  /** It closed itself: Undo landed, time ran out, or Escape. */
  onOpenChange?: (open: boolean) => void;
  /** What happened, e.g. "Archived 1 email"; a new message while open merges in. */
  message?: string;
  /** The element it buds from and goes back into. */
  anchor?: RefObject<Element | null> | Element | null;
  /** Reverses the change; may return a promise: the toast waits on it, and says so if it rejects. */
  onUndo?: () => unknown;
  /** Time ran out (or Escape): the change stands. */
  onExpire?: () => void;
  /** ms before it expires (5000); hover and focus pause it. */
  duration?: number;
  /** Its words: undo, undoing, restored, failed. */
  labels?: UndoToastLabels;
  /** Tints the success tick with your accent. */
  accent?: boolean;
  /** Plays a soft key on Undo, and a low note if it fails: true, or a volume 0–1. Off by default. */
  sound?: boolean | number;
};

type Box = [number, number, number, number];
const el = (a: UndoToastProps["anchor"]) => (a && "current" in a ? a.current : a) ?? null;

export function UndoToast({
  open,
  onOpenChange,
  message,
  anchor,
  onUndo,
  onExpire,
  duration,
  labels,
  accent,
  sound,
  className,
  style,
  ref,
  ...rest
}: UndoToastProps) {
  const still = useStill();
  const sfx = useSound(sound);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const goo = useRef<HTMLDivElement>(null);
  const face = useRef<HTMLDivElement>(null);
  const fid = `ut${useId().replace(/[^\w-]/g, "")}`;
  const [t] = useState(() => motionValue(0));
  const [b] = useState(() => motionValue(1));
  const [s] = useState(() => motionValue(0));
  const geo = useRef<{ A: Box; R: Box; x: number; y: number; r: number }>(null);
  const bye = useRef(false);
  const flown = useRef(0);
  const [state, setState] = useState<UndoToastState>("closed");
  const [lap, setLap] = useState(0);
  const [seen, setSeen] = useState<unknown>(null);
  const [trip, setTrip] = useState({ n: 0, merge: false });

  const store = useSyncExternalStore(
    watch,
    () => live,
    () => null,
  );
  const own = open !== undefined;
  const on = own ? open : !!store;
  const text = own ? message : typeof store?.message === "function" ? store.message(store.n) : store?.message;
  const from = own ? el(anchor) : (store?.anchor ?? null);
  const life = (own ? duration : store?.duration) ?? 5000;
  const L = { undo: "Undo", undoing: "Undoing…", restored: "Restored", failed: "Couldn't undo. Try again.", ...labels };
  const ctx = useLatest({ from, onUndo, onExpire, onOpenChange, own, store, still });
  const up = state === "open" || state === "failed";

  /* the button's box and the toast's rest box, from the root */
  const measure = () => {
    if (face.current) face.current.style.translate = "";
    const o = root.current?.getBoundingClientRect();
    const f = face.current?.getBoundingClientRect();
    const a = ctx.current.from;
    if (!o || !f || !goo.current) return;
    const R: Box = [f.left - o.left, f.top - o.top, f.width, f.height];
    /* Undo's width follows its words: round it up so it sits on whole pixels */
    const u = face.current?.lastElementChild as HTMLElement;
    u.style.minWidth = "";
    u.style.minWidth = `${Math.ceil(u.getBoundingClientRect().width)}px`;
    const ab = a?.getBoundingClientRect();
    const A: Box = ab?.width
      ? [ab.left - o.left, ab.top - o.top, ab.width, ab.height]
      : [R[0] + R[2] / 2 - 12, R[1] + R[3] / 2 - 12, 24, 24];
    const x = Math.min(A[0], R[0]) - BLEED;
    const y = Math.min(A[1], R[1]) - BLEED;
    goo.current.style.cssText = `left:${x}px;top:${y}px;width:${Math.max(A[0] + A[2], R[0] + R[2]) - x + BLEED}px;height:${Math.max(A[1] + A[3], R[1] + R[3]) - y + BLEED + SINK}px`;
    const r = a ? Number.parseFloat(getComputedStyle(a).borderTopLeftRadius) || 0 : 12;
    geo.current = { A, R, x, y, r: Math.min(r, A[3] / 2) };
  };

  const paint = () => {
    const g = geo.current;
    const kids = goo.current?.children as HTMLCollectionOf<HTMLElement> | undefined;
    if (!g || !kids) return;
    const { A, R, x, y } = g;
    const v = t.get();
    const k = s.get();
    const [ax, ay, aw, ah] = A;
    const [rx, ry, rw, rh] = R;
    const mix = (p: number, q: number, f = v) => p + (q - p) * f;
    const grow = Math.min(1, v * 5);
    /* mu-ok: a frame loop that writes each shape's box directly: the goo needs real widths, a scaled pill would lose its round ends */
    const put = (n: number, px: number, py: number, w: number, h: number, o: number, r = h / 2) => {
      const e = (kids[n] as HTMLElement).style;
      e.transform = `translate(${px - x}px,${py - y}px)`;
      e.width = `${w}px`;
      e.height = `${h}px`;
      e.borderRadius = `${r}px`;
      e.opacity = `${o}`;
    };
    const by = mix(ay, ry) + k * SINK;
    const sy = ay + ah - 6;
    put(0, ax, ay, aw, ah, grow * (1 - v), g.r);
    put(1, mix(ax, rx), by, mix(aw, rw), mix(ah, rh), grow * (1 - k));
    put(2, mix(ax + aw / 2, rx + rw / 2) - 6, sy, 12, Math.max(0, by - sy + 12), v < 0.7 ? grow * (1 - v * 1.4) : 0, 6);
    const q = b.get();
    put(3, mix(ax + aw / 2, rx + rw / 2, q) - 12, mix(ay + ah / 2, ry + rh / 2, q) - 12, 24, 24, q < 1 ? 1 : 0);
    /* the words ride on the body: they come in before it has landed (its dip and
       give) and stay while it sinks, so they keep to its centre, never the rest box */
    const fs = face.current?.style;
    if (fs) fs.translate = `${mix(ax, rx) + mix(aw, rw) / 2 - rx - rw / 2}px ${by + mix(ah, rh) / 2 - ry - rh / 2}px`;
    root.current?.toggleAttribute("data-shown", v > 0.92 && !bye.current);
  };

  /* each flight paints as it updates (no listeners to add and drop each
     render); reduced motion sets the value at once: no frame, the same end */
  const go = async (mv: typeof t, to: number, how: object) => {
    if (ctx.current.still) {
      mv.jump(to);
      paint();
    } else await animate(mv, to, { ...how, onUpdate: paint });
  };
  const sink = () => {
    bye.current = true;
    paint();
    go(s, 1, { duration: time.morph, ease: ease.out }).then(finish);
  };
  const finish = () => {
    const c = ctx.current;
    if (face.current?.contains(document.activeElement) && c.from instanceof HTMLElement) c.from.focus();
    bye.current = false;
    setState("closed");
    if (!c.own) {
      if (live === c.store) set(null);
      else setSeen(null); // a new toast came while this one left: it buds next
    }
    c.onOpenChange?.(false);
  };

  /* open: bud out of the button; a new toast while it shows merges a bead
     in. Decided while rendering, by comparing with the last key seen, so
     the flight starts in the same frame the toast first paints. */
  const key = on ? (own ? (message ?? "") : store) : null;
  if (key !== seen && (key === null || state === "closed" || up)) {
    setSeen(key);
    if (key !== null) {
      setState("open");
      setLap((n) => n + 1);
      setTrip((p) => ({ n: p.n + 1, merge: up }));
    }
  }
  useLayoutEffect(() => {
    if (trip.n === flown.current) return;
    flown.current = trip.n;
    measure();
    if (trip.merge) {
      b.jump(0);
      paint();
      go(b, 1, spring.glide);
      return;
    }
    s.jump(0);
    t.jump(0);
    b.jump(1);
    paint();
    go(t, 1, DROP);
  });

  /* closed from outside (a controlled host, or the store cleared): it sinks */
  useEffect(() => {
    if (key === null && up && !bye.current) sink();
  });

  const expire = () => {
    if (!up || bye.current) return;
    const c = ctx.current;
    (c.own ? c.onExpire : c.store?.onExpire)?.();
    sink();
  };

  const undo = async () => {
    if (!up || bye.current) return;
    sfx("key");
    setState("undoing");
    const c = ctx.current;
    try {
      if (c.own) await c.onUndo?.();
      else for (const u of [...(c.store?.undos ?? [])].reverse()) await u?.();
    } catch {
      sfx("failed");
      setState("failed");
      setLap((n) => n + 1);
      return;
    }
    setState("restored");
    await new Promise((r) => setTimeout(r, HOLD));
    bye.current = true;
    paint();
    await go(t, 0, DROP);
    finish();
  };

  /* ⌘Z or Ctrl+Z undoes while it shows, unless a field has the keys;
     Escape inside it lets it go (the change stands) */
  useEffect(() => {
    if (!up) return;
    const k = (e: KeyboardEvent) => {
      const f = e.target as HTMLElement;
      if (e.key === "Escape" && face.current?.contains(f)) expire();
      else if (
        e.key === "z" &&
        (e.metaKey || e.ctrlKey) &&
        !e.shiftKey &&
        !f.closest?.("input,textarea,[contenteditable]")
      ) {
        e.preventDefault();
        undo();
      }
    };
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  });

  /* remember what was pressed, so toast() knows where to bud from */
  useEffect(() => {
    if (own) return;
    const p = (e: Event) => {
      pressed = e.type === "keydown" ? null : (e.target as Element).closest?.("button,a,[role=button]");
    };
    document.addEventListener("pointerdown", p, true);
    document.addEventListener("keydown", p, true);
    return () => {
      document.removeEventListener("pointerdown", p, true);
      document.removeEventListener("keydown", p, true);
    };
  }, [own]);

  const said =
    state === "restored"
      ? L.restored
      : state === "failed"
        ? L.failed
        : state === "undoing"
          ? L.undoing
          : state === "closed"
            ? ""
            : text;
  /* the line on show and the one leaving through a blur */
  const [now, setNow] = useState({ s: state, t: said });
  const [was, setWas] = useState<typeof now | null>(null);
  if (said !== now.t) {
    setWas(now.t && !still ? now : null); // reduced motion: no leaving layer
    setNow({ s: state, t: said });
  }
  const line = ({ s: st, t: words }: typeof now) => (
    <>
      {st === "restored" && (
        <svg viewBox="0 0 24 24" aria-hidden className="ut-mark ut-ok">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      )}
      {st === "failed" && (
        <svg viewBox="0 0 24 24" aria-hidden className="ut-mark ut-bad">
          <path d="M7 7l10 10M17 7 7 17" />
        </svg>
      )}
      <span className="ut-said">{words}</span>
    </>
  );

  /* swipe it away: 1:1 for TRAVEL, then a rubber band; past THROW it leaves along the swipe */
  const drag = useRef<{ x: number; y: number; d: number; dx: number; dy: number } | null>(null);
  const moved = useRef(false);
  const both = () => [goo.current?.style, face.current?.style];
  const pull = (e: PointerEvent) => {
    const g = drag.current;
    if (!g) return;
    g.dx = e.clientX - g.x;
    g.dy = e.clientY - g.y;
    g.d = Math.hypot(g.dx, g.dy);
    if (g.d < NUDGE && !moved.current) return;
    if (!moved.current) e.currentTarget.setPointerCapture(e.pointerId);
    moved.current = true;
    const k = (g.d > TRAVEL ? TRAVEL + (g.d - TRAVEL) * GIVE : g.d) / g.d;
    for (const st of both()) if (st) st.translate = `${g.dx * k}px ${g.dy * k}px`;
  };
  const release = () => {
    const g = drag.current;
    drag.current = null;
    if (!g || !moved.current) return;
    const go = g.d > THROW && up && !bye.current;
    const k = go ? (TRAVEL + (g.d - TRAVEL) * GIVE + OUT) / g.d : 0;
    for (const st of both())
      if (st) {
        /* mu-ok: home on the glide's CSS twin, or away accelerating (a final departure) */
        st.transition = go
          ? "translate var(--mu-fast) cubic-bezier(0.4,0,1,1), opacity var(--mu-fast) var(--mu-ease-out)"
          : "translate var(--mu-glide, var(--mu-morph)) var(--mu-ease-glide, var(--mu-ease-out))";
        st.translate = `${g.dx * k}px ${g.dy * k}px`;
        if (go) st.opacity = "0";
      }
    const end = () => {
      for (const st of both())
        if (st) {
          st.transition = "";
          st.opacity = "";
        }
      if (go) {
        const c = ctx.current;
        (c.own ? c.onExpire : c.store?.onExpire)?.();
        finish();
      }
    };
    if (go) bye.current = true;
    if (still) end();
    else setTimeout(end, go ? time.fast * 1000 : 600);
  };
  return (
    <div
      {...rest}
      ref={root}
      data-mu
      data-slot="undo-toast"
      data-state={state}
      data-error={state === "failed" ? "" : undefined}
      data-accent={accent ? "" : undefined}
      className={cn("undo-toast", className)}
      style={{ ...style, "--ut-goo": `url(#${fid})`, "--ut-life": `${life}ms` } as CSSProperties}
    >
      <svg width="0" height="0" aria-hidden className="ut-defs">
        <filter id={fid} x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -9" result="g" />
          <feComposite in="SourceGraphic" in2="g" operator="atop" />
        </filter>
      </svg>
      <div ref={goo} className="ut-goo" aria-hidden>
        <i />
        <i />
        <i />
        <i />
      </div>
      <span className="sr-only" role="status">
        {said}
      </span>
      <div
        ref={face}
        className="ut-face"
        inert={state === "closed"}
        onPointerDown={(e) => {
          moved.current = false;
          if (!e.button && up && !bye.current) drag.current = { x: e.clientX, y: e.clientY, d: 0, dx: 0, dy: 0 };
        }}
        onPointerMove={pull}
        onPointerUp={release}
        onPointerCancel={release}
        onClickCapture={(e) => {
          if (moved.current) e.stopPropagation();
        }}
      >
        <span className="ut-msg" aria-hidden>
          {was && (
            <span key={`${was.t}-`} className="ut-line ut-was" onAnimationEnd={() => setWas(null)}>
              {line(was)}
            </span>
          )}
          <span key={now.t} className="ut-line">
            {line(now)}
          </span>
        </span>
        <button
          type="button"
          className="ut-undo"
          aria-disabled={!up || undefined}
          aria-keyshortcuts="Meta+Z Control+Z"
          onClick={undo}
        >
          {L.undo}
          <svg viewBox="0 0 24 24" className="ut-ring" aria-hidden>
            <circle cx="12" cy="12" r="9" pathLength={1} />
            <circle key={lap} cx="12" cy="12" r="9" pathLength={1} className="ut-arc" onAnimationEnd={expire} />
          </svg>
        </button>
      </div>
    </div>
  );
}
