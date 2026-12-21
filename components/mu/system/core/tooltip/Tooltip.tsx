"use client";
// @mu-release 1.0.0

/* ══ Tooltip ═══════════════════════════════════════════════
   A short name for a control, read when you rest on it: an icon key's
   name, its shortcut, a disabled key's reason. 24 high, 4/8 in, words
   12/16 at 500, the key's small corner (6), at most 240 wide (longer
   words wrap); a shortcut sits in a keycap of 16. It is ink by day and a
   raised grey by night (never inverted white), 6 above its control, no
   arrow. Nothing changes between calm and expressive.

   A fine pointer resting on the control opens it after `delay` (280ms);
   keyboard focus opens it at once; leaving keeps it `hideDelay` (80ms).
   Moving on to the next control while one is open (or just after) shows
   the next at once, with no fade. Touch has no hover: a long press (480ms)
   shows it and spends that press (the control does not act), the next
   press anywhere puts it away; a tap on a disabled control shows its
   reason. `truncated` shows it only while the control's words are cut
   (a table cell, a row's name). It fades in over 120ms with a 2px rise. */

import "../tokens.css";
import "./tooltip.css";
import { Tooltip as Base } from "@base-ui/react/tooltip";
import {
  type ComponentPropsWithoutRef,
  cloneElement,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { carry, clearOf, PLACE, useOpen } from "../float";
import { gave, longPress } from "../input";
import { Keycap } from "../keycap/Keycap";
import { group, InTooltip, tips } from "./tip";

// the off control's reason and the context it reads live in ./tip, which a key loads without Base UI
export { InTooltip, OffReason } from "./tip";

export type TooltipProps = Omit<ComponentPropsWithoutRef<"div">, "children" | "content"> & {
  /** The control it names: one element that takes a ref (a Key). */
  children: ReactElement;
  /** What it says: a few words, or a disabled control's reason. */
  content: ReactNode;
  /** The key that does the same ("⌘C"), in a keycap after the words. */
  shortcut?: string;
  /** Open, when you hold it (with onOpenChange). */
  open?: boolean;
  /** Open on first render, then it opens and closes on its own. */
  defaultOpen?: boolean;
  /** Called with the next open state: the pointer, focus, a tap on a disabled control, Escape. */
  onOpenChange?: (open: boolean) => void;
  /** Above the control (the default), or another side; it flips when there is no room. */
  side?: "top" | "bottom" | "inline-start" | "inline-end";
  /** A fine pointer's wait before it opens, in ms. */
  delay?: number;
  /** Its grace after the pointer leaves, in ms. */
  hideDelay?: number;
  /** Only while the control's words are cut (a table cell, a row's name): its whole words, said where they don't fit. */
  truncated?: boolean;
};

// the control's words are cut: it, or a part inside it, ends in an ellipsis with more than it shows, or is clamped
// to fewer lines than it holds
const cut = (el: Element | null) =>
  !!el &&
  [el, ...el.querySelectorAll("*")].some((x) => {
    if (!(x instanceof HTMLElement) || !x.clientWidth) return false;
    const s = getComputedStyle(x);
    return (
      (s.textOverflow === "ellipsis" && x.scrollWidth > x.clientWidth) ||
      (s.webkitLineClamp !== "none" && x.scrollHeight > x.clientHeight + 1)
    );
  });

export const Tooltip = forwardRef<HTMLDivElement, TooltipProps>(function Tooltip(
  {
    children,
    content,
    shortcut,
    open,
    defaultOpen,
    onOpenChange,
    side = "top",
    delay = 280,
    hideDelay = 80,
    truncated,
    className,
    ...rest
  },
  ref,
) {
  const from = useRef<Element | null>(null);
  const hold = (el: Element | null) => {
    from.current = el;
    if (!truncated || !el) return;
    // a hover trigger only while its words are cut, so nothing offers a tip that never comes
    const mark = () => el.toggleAttribute("data-mu-hover", cut(el));
    mark();
    const ro = new ResizeObserver(mark);
    ro.observe(el);
    return () => {
      ro.disconnect();
      from.current = null;
    };
  };
  const [shown, setShown] = useOpen(open, defaultOpen, onOpenChange);
  const [quick, setQuick] = useState(false);
  // this tooltip, to the hand-off; gone from the page, it is closed
  const [me] = useState<object>(() => ({}));
  useEffect(() => () => tips.closed(me), [me]);
  // open in the hand-off only while it shows: a holder that keeps it shut (a key's tip on a focus a script gave) leaves
  // no tip counted open, which would show every later tip at once
  useEffect(() => (shown ? tips.opened(me) : tips.closed(me)), [shown, me]);
  // and in the group a key's name tip shares with it (Base UI's own shuts one Tooltip for another)
  useEffect(() => {
    if (!shown) return group.closed(me);
    group.opened(me, () => latest.current(false), true);
    return () => group.closed(me);
  }, [shown, me]);
  const flip = (o: boolean) => {
    if (o === shown || (o && truncated && !cut(from.current))) return;
    if (o) setQuick(tips.quick());
    setShown(o);
  };
  // a finger's long press shows it and spends that press; the next press anywhere puts it away
  const latest = useRef(flip);
  useEffect(() => {
    latest.current = flip;
  });
  const spent = useRef(false);
  // made at the first press, never during a render
  const timer = useRef<ReturnType<typeof longPress> | null>(null);
  const held = () =>
    (timer.current ??= longPress((e) => {
      if (e.pointerType === "mouse") return;
      spent.current = true;
      latest.current(true);
      const away = () => {
        document.removeEventListener("pointerdown", away, true);
        latest.current(false);
      };
      document.addEventListener("pointerdown", away, true);
    }));
  const mount = (el: HTMLDivElement | null) => {
    carry(from.current, el);
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };
  // it is the name now: the control's own title would show a second, native tip
  const props = children.props as { title?: string; disabled?: boolean; "aria-disabled"?: boolean | "true" | "false" };
  const control = props.title === undefined ? cloneElement(children, { title: "" } as object) : children;
  // an off control's press does nothing, so it never shuts the tip: a tap opens its reason and the next tap shuts it
  const off = props.disabled === true || `${props["aria-disabled"]}` === "true";
  return (
    <InTooltip.Provider value>
      <Base.Root open={shown} onOpenChange={flip}>
        <Base.Trigger
          ref={hold}
          render={control}
          closeOnClick={!off}
          data-mu-hover={truncated ? undefined : ""}
          delay={delay}
          closeDelay={hideDelay}
          onPointerEnter={(e) => e.pointerType === "mouse" && tips.quick() && flip(true)}
          // keyboard focus shows it at once, even after an Esc put it away; a focus a click made shows nothing
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && !gave(e.currentTarget) && flip(true)}
          onPointerDown={(e) => {
            spent.current = false;
            held().onPointerDown(e);
            if (e.pointerType === "touch" && e.currentTarget.getAttribute("aria-disabled") === "true") flip(!shown);
          }}
          onPointerMove={(e) => held().onPointerMove(e)}
          onPointerUp={() => held().onPointerUp()}
          onPointerCancel={() => held().onPointerCancel()}
          onPointerLeave={() => held().onPointerLeave()}
          onContextMenu={(e) => held().onContextMenu(e)}
          onClickCapture={(e) => {
            if (!spent.current) return;
            spent.current = false;
            e.preventDefault();
            e.stopPropagation();
          }}
        />
        <Base.Portal>
          <Base.Positioner
            {...PLACE}
            // clear of the trigger's finger target, so a tip never lies over the keys of the row it opened from
            sideOffset={({ anchor }) => clearOf(from.current, anchor.height)}
            side={side}
            data-mu-system="core"
            className="mu-tip-pos"
          >
            <Base.Popup
              data-slot="tooltip"
              data-mu-layer="tooltip"
              {...rest}
              ref={mount}
              data-mu-system="core"
              data-handoff={quick || undefined}
              className={cn("mu-tip", className)}
            >
              <span className="mu-tip-words">{content}</span>
              {shortcut && <Keycap className="mu-tip-key">{shortcut}</Keycap>}
            </Base.Popup>
          </Base.Positioner>
        </Base.Portal>
      </Base.Root>
    </InTooltip.Provider>
  );
});
