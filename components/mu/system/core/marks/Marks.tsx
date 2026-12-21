"use client";
// @mu-release 1.0.0

/* ══ Marks ═════════════════════════════════════════════════
   The kit's state marks, one glyph each (14px by default) at stroke 1.75 in the
   colour it sits in (currentColor): what a row or a header says at a
   glance. Done is a tick, failed a cross, asking a raised hand, waiting
   a pause, denied a struck circle, skipped an arrow to a bar, stopped a
   square; running is a quarter turning on a faint ring (only while it
   runs, standing where it is off screen or with the tab hidden; still under
   reduced motion), pending a hollow dot. A run's other
   words each have their own: queued a dashed ring (planned, not begun),
   paused the pause held in a whole ring (it stands where it stopped and
   goes on), stale a dotted ring with a clock's hands (it stopped
   answering). A piece picks the colour (the plate's tone, its row's
   state); the mark never glows.

   `size` is 14 by default (a row, a header): 12 in a dense row, 18 in a
   card's lead. Its line stays 1.75 real pixels at 14 and 18, 1.5 at 12, as
   the core icon's.

   With `label` it is an image with that name; without, it is hidden from
   a screen reader (the words beside it say the state). The first mark a
   place shows is simply there; one that replaces it (a new key) arrives
   from a small blur. */

import "../tokens.css";
import "./marks.css";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import { spring, stillAt } from "../motion";

/* One landing (a done mark, a figure's first rise): scale `from`→1 on the core's spring.pop, integrated once into
   keyframes so the core adds no animation package. Still (reduced motion): nothing moves. */
export function popOnce(el: Element | null, from = 0.6): Animation | null {
  if (!el || stillAt(el) || !("animate" in el)) return null;
  const vd = spring.pop.visualDuration;
  const k = ((2 * Math.PI) / (vd * 1.2)) ** 2;
  const c = 2 * (1 - spring.pop.bounce) * Math.sqrt(k);
  const f: Keyframe[] = [];
  let x = 1;
  let v = 0;
  let t = 0;
  for (; t < 1.2 && (t < vd || Math.abs(x) > 0.002); t += 1 / 60) {
    f.push({ transform: `scale(${(1 - (1 - from) * x).toFixed(3)})` });
    for (let s = 0; s < 4; s++) {
      v += (-k * x - c * v) / 240;
      x += v / 240;
    }
  }
  f.push({ transform: "scale(1)" });
  return (el as HTMLElement).animate(f, { duration: Math.round(t * 1000) });
}

/** The glyphs as 14-unit paths, for a plate or a key. */
export const GLYPH = {
  tool: <path d="M8.2 1.8 3.6 7.8h3.3l-1.1 4.4 4.6-6H7.1z" />,
  done: <path d="M3 7.2l2.6 2.6L11 4.4" />,
  failed: <path d="M4 4l6 6M10 4l-6 6" />,
  asking: (
    <path d="M5 7V3.2a1 1 0 0 1 2 0V6.5M7 6V2.6a1 1 0 0 1 2 0V6.5M9 6.2V3.6a1 1 0 0 1 2 0v4.2c0 2.4-1.6 4.2-4 4.2-1.6 0-2.6-.8-3.4-2L2.4 8a1 1 0 0 1 1.6-1.2L5 8" />
  ),
  waiting: <path d="M5.5 4v6M8.5 4v6" />,
  denied: <path d="M3.4 3.4l7.2 7.2M12 7A5 5 0 1 1 2 7a5 5 0 0 1 10 0" />,
  skipped: <path d="M3 7h6.5M7.5 4.5 10 7l-2.5 2.5M11.5 3.5v7" />,
  stopped: <rect x="4" y="4" width="6" height="6" rx="1" />,
  /* six dashes round a ring: planned, not begun */
  queued: <circle cx="7" cy="7" r="5.25" pathLength={24} strokeDasharray="1.2 2.8" strokeDashoffset="0.6" />,
  /* the pause held in a whole ring: it stands where it stopped */
  paused: (
    <>
      <circle cx="7" cy="7" r="5.25" />
      <path d="M5.5 5v4M8.5 5v4" />
    </>
  ),
  /* eight dots round a ring and a clock's hands: it stopped answering */
  stale: (
    <>
      <circle cx="7" cy="7" r="5.25" pathLength={24} strokeDasharray="0 3" />
      <path d="M7 4.75V7l1.5 1" />
    </>
  ),
  list: <path d="M5.5 4h6M5.5 7h6M5.5 10h6M2.5 4h.01M2.5 7h.01M2.5 10h.01" />,
} satisfies Record<string, ReactNode>;
export type MarkName = keyof typeof GLYPH | "running" | "pending";
/** Where a process is, the one word set every core `state` takes: done, running, asking (waiting on a person) or
 * failed, each drawn by its own mark. What a thing means is a `Tone` (core/key). */
export type RunState = Extract<MarkName, "done" | "running" | "asking" | "failed">;

/** A glyph as an svg, for a plate's child. */
export const glyph = (d: ReactNode) => (
  <svg viewBox="0 0 14 14" aria-hidden="true">
    {d}
  </svg>
);

/** A mark's drawn size: 12 in a dense row, 14 in a row or a header (the default), 18 in a card's lead. */
export const MARK_SIZES = [12, 14, 18] as const;
export type MarkSize = (typeof MARK_SIZES)[number];

export type MarkProps = ComponentPropsWithoutRef<"span"> & {
  mark: MarkName;
  /** 12 (a dense row), 14 (a row or a header, the default) or 18 (a card's lead). */
  size?: MarkSize;
  /** Its name, when nothing beside it says the state: it becomes an image a screen reader reads. */
  label?: string;
  /** A done step's mark lands once on spring.pop when it mounts (a key made, an invite sent): the playful layer's
   *  one moment in a flow. Still under reduced motion. Off by default. */
  pop?: boolean;
};

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
// the places that have shown a mark: one mounted there later replaces it, and arrives
const shown = new WeakSet<Element>();

export const Mark = forwardRef<HTMLSpanElement, MarkProps>(function Mark(
  { mark, size, label, pop, className, ...rest },
  ref,
) {
  const el = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLSpanElement);
  useIso(() => {
    const at = el.current?.parentElement;
    if (!at) return;
    if (shown.has(at)) el.current?.setAttribute("data-arrive", "");
    // after this frame, so marks mounting side by side in one go are all first
    const f = requestAnimationFrame(() => shown.add(at));
    return () => cancelAnimationFrame(f);
  }, []);
  // the playful layer's done mark: one pop as it mounts, never again (a re-render keeps it still)
  const popped = useRef(false);
  useEffect(() => {
    if (!pop || popped.current) return;
    popped.current = true;
    popOnce(el.current);
  }, [pop]);
  // running, off screen or with the tab hidden the turn stands where it is (data-away), as the working dots do
  const turning = mark === "running";
  useEffect(() => {
    const me = el.current;
    if (!turning || !me) return;
    let out = false;
    const set = () => me.toggleAttribute("data-away", out || document.hidden);
    const io =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((es) => {
            out = !es.at(-1)?.isIntersecting;
            set();
          });
    io?.observe(me);
    document.addEventListener("visibilitychange", set);
    set();
    return () => {
      io?.disconnect();
      document.removeEventListener("visibilitychange", set);
      me.removeAttribute("data-away");
    };
  }, [turning]);
  return (
    <span
      data-slot="mark"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      {...rest}
      ref={el}
      data-mu-system="core"
      data-mark={mark}
      data-size={size === 14 ? undefined : size}
      className={cn("mu-mark", className)}
    >
      {mark === "running" ? (
        <i className="mu-mark-arc" aria-hidden="true" />
      ) : mark === "pending" ? (
        <i className="mu-mark-dot" />
      ) : (
        glyph(GLYPH[mark])
      )}
    </span>
  );
});
