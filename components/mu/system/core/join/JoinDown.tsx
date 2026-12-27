"use client";
// @mu-release 1.0.0

/* ══ Join: a column down into its answer ═════════════════════
   One column of a chart, picked, runs down and opens into the box that
   says what it is: the hour everybody is free, and why that one. Column
   and box are one closed outline in one paint, so nothing has to say
   which hour the words are about.

   It is only drawn: put it in what holds both, behind them, and hand it
   the two elements. It measures them, follows what scrolls or changes
   size, and on a new pick moves the numbers over --mu-enter, the outline
   drawn new from them in every frame. */

import "../tokens.css";
import "./join.css";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import { durationOf } from "../motion";
import { outline, slab } from "./outline";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type JoinDownProps = Omit<ComponentPropsWithoutRef<"svg">, "children" | "from" | "to"> & {
  /** The picked column: its sides and its top are the shape's. */
  column: RefObject<HTMLElement | null>;
  /** The box it opens into, under it. */
  box: RefObject<HTMLElement | null>;
  /** Which one is picked: a change moves the shape. */
  picked?: string | number | null;
};

type Drawn = {
  picked?: unknown;
  /** Its seven numbers, and the ones it set out from. */
  shape?: number[];
  from?: number[];
  at: number;
  frame: number;
  see?: ResizeObserver;
  /** What it watches the size of: a new pick is another column. */
  on: Element[];
};

export const JoinDown = forwardRef<SVGSVGElement, JoinDownProps>(function JoinDown(
  { column, box, picked, className, ...rest },
  ref,
) {
  const ink = useRef<SVGSVGElement>(null);
  useImperativeHandle(ref, () => ink.current as SVGSVGElement);
  const now = useRef<Drawn>({ at: 0, frame: 0, on: [] });

  const draw = () => {
    const s = now.current;
    cancelAnimationFrame(s.frame);
    const el = ink.current;
    const host = el?.parentElement;
    const [a, b] = [column.current, box.current];
    if (!el || !host) return;
    for (const e of [host, a, b])
      if (e && s.see && !s.on.includes(e)) {
        s.on.push(e);
        s.see.observe(e);
      }
    if (!b) {
      s.shape = undefined;
      return el.removeAttribute("data-drawn");
    }
    const o = el.getBoundingClientRect();
    const k = o.width / host.clientWidth || 1; // shown smaller than it is (a page in a picture): the sums stay true
    const at = (e: Element) => {
      const r = e.getBoundingClientRect();
      return [r.left - o.left, r.right - o.left, r.top - o.top, r.bottom - o.top].map((v) => v / k);
    };
    const [left = 0, right = 0, top = 0, foot = 0] = at(b);
    // a column scrolled past the box's side is cut there
    const [x = 0, y = 0, high = 0] = a ? at(a).map((v, i) => (i < 2 ? Math.max(left, Math.min(right, v)) : v)) : [];
    const css = getComputedStyle(el);
    const turn = parseFloat(css.borderTopRightRadius);
    // a narrow column is as round as it has room for
    const end = Math.min(parseFloat(css.borderTopLeftRadius), (y - x) / 2);
    const joined = y - x > 2 && high < top;
    const to = joined ? [x, y, high, left, right, top, foot] : undefined;
    const long = durationOf(el, "--mu-enter");
    if (s.picked !== picked) {
      s.from = s.shape;
      s.at = s.shape && long ? performance.now() : 0;
    }
    s.picked = picked;
    const go = s.from && to ? (1 - Math.min(1, (performance.now() - s.at) / (long || 1))) ** 4 : 0;
    s.shape = to?.map((v, i) => v + ((s.from?.[i] ?? v) - v) * go);
    const [c0, c1, c2, l, r, t, f] = s.shape ?? [];
    el.firstElementChild?.setAttribute(
      "d",
      s.shape
        ? outline(
            { row: { top: c0 as number, bottom: c1 as number }, box: { top: l as number, bottom: r as number } },
            [c2 as number, t as number, f as number],
            end,
            turn,
            true,
          )
        : slab(left, right, { top, bottom: foot }, turn),
    );
    el.dataset.drawn = "";
    if (go) s.frame = requestAnimationFrame(() => latest.current());
    else s.from = undefined;
  };
  const latest = useRef(draw);
  useIso(() => {
    latest.current = draw;
    // it lies before the column in the page, so the column's ref has moved to a new pick only once all of this is done:
    // then, and still before anything is painted
    queueMicrotask(() => latest.current());
  });

  useEffect(() => {
    const s = now.current;
    const host = ink.current?.parentElement;
    const go = () => latest.current();
    s.see = new ResizeObserver(go);
    host?.addEventListener("scroll", go, { capture: true, passive: true });
    go();
    return () => {
      s.see?.disconnect();
      s.on = [];
      host?.removeEventListener("scroll", go, true);
      cancelAnimationFrame(s.frame);
    };
  }, []);

  return (
    <svg
      data-slot="join-down"
      {...rest}
      ref={ink}
      data-mu-system="core"
      aria-hidden="true"
      focusable="false"
      className={cn("mu-join-down", className)}
    >
      <path />
    </svg>
  );
});
