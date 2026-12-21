"use client";
// @mu-release 1.0.0

/* ══ cottoncandy core: area menu ═══════════════════════════
   Installed once, at components/mu/system/core/area-menu.tsx. One
   context menu over a whole area whose parts each have rows of their
   own: a board's cards and column heads, a table's header and its
   cells. The rows come from what was pressed, read at the press (a
   right-click, Shift+F10, the Menu key) and again as the menu draws.
   A press on a part with no rows opens nothing and leaves the page
   its own menu.

   hold={false} is for an area whose finger hold does something else
   (a board's hold lifts a card): a finger's long press opens nothing,
   while a right-click and the keys still do.

   It is the core context menu, unchanged, with the area's own
   handlers put first on the trigger: Base UI runs the rendered
   element's handlers before its own, so they may stop them. */

import {
  cloneElement,
  forwardRef,
  type MouseEvent,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  type TouchEvent,
  useRef,
  useState,
} from "react";
import { ContextMenu, type ContextMenuProps } from "./context-menu/ContextMenu";

type Own = {
  onPointerDown?: (e: PointerEvent<Element>) => void;
  onTouchStart?: (e: TouchEvent<Element>) => void;
  onContextMenu?: (e: MouseEvent<Element>) => void;
};
// what Base UI adds to an event it merges handlers for: the handlers after this one (the menu's) are skipped
const skip = (e: object) => (e as { preventBaseUIHandler(): void }).preventBaseUIHandler();

export type AreaMenuProps = Omit<ContextMenuProps, "children"> & {
  /** The rows for what was pressed (the element under the press). Nothing (null, false, undefined), no menu: the page
   *  keeps the press. */
  menu: (target: Element) => ReactNode;
  /** false: a finger's long press opens nothing, for an area whose hold does something else. */
  hold?: boolean;
};

export const AreaMenu = forwardRef<HTMLDivElement, AreaMenuProps>(function AreaMenu(
  { trigger, menu, hold = true, ...rest },
  ref,
) {
  const [at, setAt] = useState<Element | null>(null);
  const finger = useRef(false);
  // the area's own press handlers still run
  const area = trigger as ReactElement<Own>;
  const own = area.props;
  // a press with rows marks what it was on; one without skips the menu's handlers and is not taken: the area's parents
  // still hear it, and for a mouse it goes no further than the app's root, so the menu's page-wide listener (which
  // would keep the page's own menu away) never hears it and the page's own menu shows
  const take = (e: MouseEvent<Element> | TouchEvent<Element>, mouse?: boolean) => {
    const t = e.target as Element;
    if (menu(t)) return setAt(t);
    skip(e);
    if (mouse) e.nativeEvent.stopPropagation();
  };
  return (
    <ContextMenu
      ref={ref}
      {...rest}
      trigger={cloneElement(area, {
        onPointerDown: (e) => {
          finger.current = e.pointerType === "touch";
          own.onPointerDown?.(e);
        },
        onTouchStart: (e) => {
          own.onTouchStart?.(e);
          if (hold) take(e);
          else skip(e);
        },
        onContextMenu: (e) => {
          own.onContextMenu?.(e);
          const f = finger.current;
          finger.current = false;
          // a finger's own contextmenu (a long press on some phones) under hold={false}: the menu stays shut, and the
          // menu's page-wide listener still keeps the phone's callout away
          if (f && !hold) skip(e);
          else take(e, true);
        },
      })}
    >
      {at && menu(at)}
    </ContextMenu>
  );
});
