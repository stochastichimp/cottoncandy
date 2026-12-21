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
   when it scrolls, so keys reach it, named by `label`. `ref` reaches
   the root; `viewRef` the box that scrolls (a row window's scroller,
   a list kept at its foot). On Base UI ScrollArea. */

import "../tokens.css";
import "./scroll-area.css";
import { ScrollArea as Base } from "@base-ui/react/scroll-area";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode, type Ref } from "react";
import { cn } from "@/lib/utils";

export type ScrollAreaProps = Omit<ComponentPropsWithoutRef<"div">, "dir"> & {
  children?: ReactNode;
  /** The axis it scrolls on. */
  orientation?: "vertical" | "horizontal" | "both";
  /** Fade an edge with more beyond it (on by default). */
  fade?: boolean;
  /** Names the scrolling region and its tab stop for a screen reader: give one whenever it scrolls. */
  label?: string;
  /** The box that scrolls (its view, `data-slot="scroll-area-view"`): what a row window or a scroll position reads. */
  viewRef?: Ref<HTMLDivElement>;
};

export const ScrollArea = forwardRef<HTMLDivElement, ScrollAreaProps>(function ScrollArea(
  { children, orientation = "vertical", fade = true, label, viewRef, className, ...rest },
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
