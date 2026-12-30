"use client";
// @mu-release 1.0.0

/* ══ ScrollArea ════════════════════════════════════════════
   The page's own scroll (wheel, keys, a finger, momentum), with no bar
   at rest. A 6 bar fades in while the pointer is over it or it scrolls
   (ink at 28%), 8 and 44% under the pointer or a drag, 2 from the edge,
   and fades out 800ms after the last move. Where more lies beyond an
   edge that edge fades over 24 (32 at a sideways end), and only then.
   Under reduced motion the bar shows and hides at once; the content
   still follows the hand. `orientation` picks the axis (vertical, the
   default; horizontal for a row of chips or tabs; both). Size it from
   outside (a max-height, a grid track); the viewport is one tab stop
   when it scrolls, so keys reach it, named by `label` (`stop={false}`
   where a list's own rows take the keys). `ref` reaches
   the root; `viewRef` the box that scrolls (a row window's scroller,
   a list kept at its foot). On Base UI ScrollArea. */

import "../tokens.css";
import "./scroll-area.css";
import { ScrollArea as Base } from "@base-ui/react/scroll-area";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  type Ref,
  type RefObject,
  useLayoutEffect,
} from "react";
import { cn } from "@/lib/utils";
import { useLatest } from "../motion";

/* The base gives its own properties a type as the first scroll area comes onto a page, and then the whole page is styled
   again: a page that comes in would stop in that frame. They are given it here, before anything is drawn; not in Safari,
   as in the base, where a child would keep an old value. */
if (typeof CSS !== "undefined" && "registerProperty" in CSS && !CSS.supports("-webkit-backdrop-filter:none"))
  for (const edge of ["x-start", "x-end", "y-start", "y-end"])
    try {
      const name = `--scroll-area-overflow-${edge}`;
      CSS.registerProperty({ name, syntax: "<length>", inherits: false, initialValue: "0px" });
    } catch {
      // it has its type already
    }

export type ScrollAreaProps = Omit<ComponentPropsWithoutRef<"div">, "dir"> & {
  children?: ReactNode;
  /** The axis it scrolls on. */
  orientation?: "vertical" | "horizontal" | "both";
  /** Fade an edge with more beyond it (on by default). */
  fade?: boolean;
  /** Names the scrolling region and its tab stop for a screen reader: give one whenever it scrolls. */
  label?: string;
  /** Its own tab stop while it scrolls (on by default). Off for a list whose rows are links or keys: they bring the
   *  keyboard in and scroll it as focus moves, and one more stop round them says nothing. */
  stop?: boolean;
  /** The box that scrolls (its view, `data-slot="scroll-area-view"`): what a row window or a scroll position reads. */
  viewRef?: Ref<HTMLDivElement>;
};

export const ScrollArea = forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea(
  { children, orientation = "vertical", fade = true, label, stop = true, viewRef, className, ...rest },
  ref,
) {
  const bars = orientation === "both" ? (["vertical", "horizontal"] as const) : [orientation];
  return (
    <Base.Root
      data-slot="scroll-area"
      {...(rest as object)}
      ref={ref}
      data-mu-system="core"
      data-orientation={orientation}
      data-fade={fade || undefined}
      className={cn("mu-scroll", className)}
    >
      <Base.Viewport
        ref={viewRef}
        className="mu-scroll-view"
        data-slot="scroll-area-view"
        aria-label={label}
        role={label ? "region" : undefined}
        {...(stop ? undefined : { tabIndex: -1 })}
      >
        <Base.Content className="mu-scroll-content">{children}</Base.Content>
      </Base.Viewport>
      {bars.map((o) => (
        <Base.Scrollbar key={o} orientation={o} className="mu-scroll-bar">
          <Base.Thumb className="mu-scroll-thumb" />
        </Base.Scrollbar>
      ))}
    </Base.Root>
  );
});

/** The room a region has: `read` is called before paint, and again whenever the region, what stands over it or the
 *  page it scrolls in changes size, with the region's element, the scrolling page (none: the window) and that page's height. */
export function useRoom(
  root: RefObject<HTMLElement | null>,
  read: (el: HTMLElement, tall: number, page?: HTMLElement) => void,
) {
  const latest = useLatest(read);
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    let page = el.parentElement;
    while (page && !/auto|scroll/.test(getComputedStyle(page).overflowY)) page = page.parentElement;
    const now = () => latest.current(el, page?.clientHeight ?? window.innerHeight, page ?? undefined);
    now();
    const watch = new ResizeObserver(now);
    watch.observe(el);
    if (page) watch.observe(page);
    // what stands over it: a note that is closed there leaves its room to the region
    for (let at: Element | null = el; at && at !== page; at = at.parentElement)
      for (let over = at.previousElementSibling; over; over = over.previousElementSibling) watch.observe(over);
    return () => watch.disconnect();
  }, [root, latest]);
}
