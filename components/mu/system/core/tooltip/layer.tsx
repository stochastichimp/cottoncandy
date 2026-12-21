"use client";
// @mu-release 1.0.0

/* ══ Tip layer ═════════════════════════════════════════════
   The core tooltip's layer for a control that draws itself (an icon
   key's name, an off control's reason): Base UI's tooltip, anchored to
   the control, in the Tooltip's own look (tooltip.css). ./tip loads it
   on the control's first rest, focus or press. */

import "../tokens.css";
import "./tooltip.css";
import { Tooltip as Base } from "@base-ui/react/tooltip";
import { forwardRef, type ReactNode, useEffect, useState } from "react";
import { carry, clearOf, PLACE } from "../float";
import { Keycap } from "../keycap/Keycap";

export type LayerProps = {
  /** The control it names, which it sits beside. */
  at: () => HTMLElement | null;
  open: boolean;
  /** Base UI put it away: Esc ("escape-key"), or a press outside it. */
  onClose: (reason?: string) => void;
  words: ReactNode;
  shortcut?: string;
  side?: "top" | "bottom" | "inline-start" | "inline-end";
  /** Shown in a hand-off: with no fade. */
  handoff?: boolean;
  /** How it last opened or shut, as Base UI's own trigger marks it: "focus", "dismiss" or "delay" (a hand-off). */
  instant?: string;
  /** The pointer came onto the tip (true) or left it. */
  onHover?: (inside: boolean, e?: MouseEvent) => void;
  /** A press on the control is the control's to answer, never a press outside. */
  keep?: boolean;
};

/** The tip, its ref the popup (as the Tooltip's is). */
export const TipLayer = forwardRef<HTMLDivElement, LayerProps>(function TipLayer(
  { at, open, onClose, words, shortcut, side, handoff, instant, onHover, keep },
  ref,
) {
  // drawn shut first, so a tip that opens as it loads fades in as every later one does
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return (
    <Base.Root
      open={ready && open}
      onOpenChange={(o, d) => {
        if (o) return;
        const t = d.event?.target;
        if (keep && d.reason === "outside-press" && t instanceof Node && at()?.contains(t)) return;
        onClose(d.reason);
      }}
    >
      <Base.Portal>
        <Base.Positioner
          {...PLACE}
          anchor={at}
          // clear of the control's finger target, so a tip never lies over the keys of the row it opened from
          sideOffset={({ anchor }) => clearOf(at(), anchor.height)}
          side={side}
          data-mu-system="core"
          className="mu-tip-pos"
        >
          <Base.Popup
            data-slot="tooltip"
            data-mu-layer="tooltip"
            ref={(el) => {
              carry(at(), el);
              if (typeof ref === "function") ref(el);
              else if (ref) ref.current = el;
            }}
            data-mu-system="core"
            data-handoff={handoff || undefined}
            data-instant={instant}
            className="mu-tip"
            onPointerEnter={onHover && ((e) => e.pointerType !== "touch" && onHover(true))}
            onPointerLeave={onHover && ((e) => e.pointerType !== "touch" && onHover(false, e.nativeEvent))}
          >
            <span className="mu-tip-words">{words}</span>
            {shortcut && <Keycap className="mu-tip-key">{shortcut}</Keycap>}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
});
