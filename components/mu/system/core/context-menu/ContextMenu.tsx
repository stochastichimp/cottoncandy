"use client";
// @mu-release 1.0.0

/* ══ Context menu ══════════════════════════════════════════
   The menu for the thing under the pointer: a right-click on a file
   row, a message or a sidebar row opens the menu's own rows at the
   pointer (+2), kept 8 from the window's edge. The row it opened on
   keeps a 6% wash while it is open, so you can see what it acts on.
   Shift+F10 or the Menu key opens it on the focused row, as a
   right-click there would.

   To a finger a long press lifts the row: the page dims behind a scrim
   (its blur still, only its opacity fades), the row rises over it as a
   float (scale 1.02), and the menu hangs under the row instead of at the
   finger. Esc, a pick or a press outside closes it. */

import "../tokens.css";
import "./context-menu.css";
import { ContextMenu as Base } from "@base-ui/react/context-menu";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { giveBack, PLACE, useOpen } from "../float";
import { composing, focusBy } from "../input";
import { hush, popupRef } from "../menu/Menu";

/** The parts of an area a right-click acts on, unless you name your own. */
export const ROWS = "[data-context-row], [role='row'], [role='option'], [role='listitem'], li";

export type ContextMenuProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  /** The area it opens on: one element that takes a ref (a list, a message, a card). */
  trigger: ReactElement;
  /** The rows: the menu's MenuItem, MenuGroup, MenuSub, MenuSeparator… */
  children: ReactNode;
  /** Open, when you hold it (with onOpenChange). */
  open?: boolean;
  /** Called with the next open state: a right-click, a long press, Shift+F10, a pick, Escape or a press outside. */
  onOpenChange?: (open: boolean) => void;
  /** Which part of the area a press acts on: it keeps a wash while the menu is open, and lifts to a finger. */
  rows?: string;
};

// Shift+F10 and the Menu key on a focused part of the area (never in a field) open the menu below it
function keyOpen(e: KeyboardEvent<HTMLElement>) {
  // an IME composing a word holds every key
  if (composing(e)) return false;
  if (e.key !== "ContextMenu" && !(e.shiftKey && e.key === "F10")) return false;
  const at = e.target as HTMLElement;
  if (at.closest("input, textarea, select, [contenteditable='true']")) return false;
  e.preventDefault();
  const r = at.getBoundingClientRect();
  at.dispatchEvent(
    new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: r.left + 8, clientY: r.bottom }),
  );
  return true;
}

export const ContextMenu = forwardRef<HTMLDivElement, ContextMenuProps>(function ContextMenu(
  { trigger, children, open, onOpenChange, rows = ROWS, className, ...rest },
  ref,
) {
  const from = useRef<HTMLDivElement>(null);
  const row = useRef<Element | null>(null);
  const finger = useRef(false);
  // what it opened on, to give focus back to; and whether a key opened it, so a row takes focus as a key's menu does
  const back = useRef<Element | null>(null);
  const keyed = useRef(false);
  const set = popupRef(ref, from);
  const mount = (el: HTMLDivElement | null) => {
    set(el);
    if (!el || !keyed.current) return;
    keyed.current = false;
    requestAnimationFrame(() => focusBy(el.querySelector<HTMLElement>(".mu-menu-item:not([data-disabled])")));
  };
  const [lift, setLift] = useState<Element | null>(null);
  const [shown, setShown] = useOpen(open, false, onOpenChange);
  const change = (o: boolean) => {
    const r = row.current;
    // the row is the host's: it wears the class while the menu is open, so the rules reach only it
    if (o && r) {
      r.classList.add("mu-context-row");
      r.setAttribute("data-context-open", finger.current ? "lift" : "");
    }
    if (!o) {
      r?.classList.remove("mu-context-row");
      r?.removeAttribute("data-context-open");
    }
    setLift(o && finger.current ? r : null);
    setShown(o);
  };
  return (
    <Base.Root open={shown} onOpenChange={change}>
      <Base.Trigger
        ref={from}
        render={trigger}
        onPointerDown={(e) => {
          finger.current = e.pointerType === "touch";
          if (finger.current) row.current = (e.target as Element).closest(rows);
        }}
        onContextMenu={(e) => {
          row.current = (e.target as Element).closest(rows);
          // the control it opened on, else whatever held focus (a press on a plain row leaves focus where it was)
          const a = document.activeElement;
          back.current =
            (e.target as Element).closest("button, a[href], [tabindex]") ?? (a && a !== document.body ? a : null);
        }}
        onKeyDown={(e) => {
          finger.current = false;
          keyed.current = keyOpen(e);
        }}
      />
      <Base.Portal>
        {lift && <Base.Backdrop data-mu-system="core" data-mu-layer="context-menu" className="mu-scrim" />}
        <Base.Positioner
          {...PLACE}
          data-mu-system="core"
          className="mu-float-pos"
          {...(lift
            ? { anchor: lift, side: "bottom", align: "start", alignOffset: 8 }
            : { sideOffset: 2, alignOffset: 2 })}
        >
          <Base.Popup
            data-slot="context-menu"
            data-mu-layer="context-menu"
            onKeyDownCapture={hush}
            // Tab leaves a menu: it closes, and focus goes back to the row it opened on
            onKeyDown={(e) => {
              if (composing(e) || e.key !== "Tab") return;
              e.preventDefault();
              change(false);
            }}
            finalFocus={() => !!back.current && giveBack(back)()}
            {...rest}
            ref={mount}
            data-mu-system="core"
            className={cn("mu-float mu-menu", className)}
          >
            {children}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
});
