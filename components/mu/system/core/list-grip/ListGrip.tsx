"use client";
// @mu-release 1.0.0

/* ══ List grip ═════════════════════════════════════════════
   Rows a person puts in their own order, on the core list. ListReorder
   holds the order (inside a List); each row takes a ListGrip in its
   `grip`, before the row's own press. The grip is carried by a hand
   (dragged), and pressed it opens a move menu (Move up, Move down, Move
   to top, Move to bottom), so a hand that cannot drag moves it too. The
   keys stay on the row (the list's one stop): Alt and ↑ ↓ on a row move
   it one place, and the row is described by them. Each move is said
   ("Name, 2 of 5"); a carry put back by Escape says so. On the core
   reorder.

   <List label="Pinned"><ListReorder order={ids} onReorder={setIds} name={(id) => names[id]}>
     {ids.map((id) => <ListItem key={id} grip={<ListGrip value={id} />}>{names[id]}</ListItem>)}
   </ListReorder></List> */

import "../tokens.css";
import "./list-grip.css";
import {
  createContext,
  forwardRef,
  type ReactNode,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { Icon } from "../icon/Icon";
import { GripVertical } from "../icon/icons";
import { Key } from "../key/Key";
import { type SomeOf, useWords } from "../language";
import { Menu, MenuItem } from "../menu/Menu";
import { REORDER_MOVED, type ReorderHandle, useReorder } from "../reorder";

/** The words the grip says on its own: its name ({row}), its menu's rows, and what is said after a move ({name},
 *  {at}, {count}). Pass your own through `labels`. */
export const LIST_GRIP_LABELS = {
  grip: "Move {row}",
  up: "Move up",
  down: "Move down",
  top: "Move to top",
  bottom: "Move to bottom",
  moved: REORDER_MOVED,
};
export type ListGripLabels = typeof LIST_GRIP_LABELS;

const Line = createContext<{
  order: readonly string[];
  handle: (key: string) => ReorderHandle;
  move: (key: string, to: number) => void;
  name: (key: string) => string;
  says: ListGripLabels;
  claim: (grip: HTMLElement | null) => void;
} | null>(null);

export type ListReorderProps = {
  /** Every row's value, in today's order. */
  order: readonly string[];
  /** The new order, after a carry, a key or a menu's move: draw the rows so. */
  onReorder: (order: string[]) => void;
  /** A row's name, for what is said and the grip's name. */
  name: (value: string) => string;
  /** Nothing moves (a sorted list): the grips stand still, their menus off. */
  disabled?: boolean;
  labels?: SomeOf<ListGripLabels>;
  children: ReactNode;
};

/** The order a list's grips move (inside a List, round its rows). */
export function ListReorder({ order, onReorder, name, disabled, labels, children }: ListReorderProps) {
  // the list is found from its first grip: the rows are its items, so this part draws nothing of its own
  const frameRef = useRef<HTMLElement | null>(null);
  const claim = (grip: HTMLElement | null) => {
    if (grip) frameRef.current = grip.closest<HTMLElement>(".mu-list");
  };
  const says = useWords("core-list-grip", LIST_GRIP_LABELS, labels);
  const { handle, move } = useReorder(frameRef, {
    axis: "y",
    order,
    onReorder,
    disabled,
    name,
    moved: says.moved,
    cells: (b, key) => [...b.querySelectorAll<HTMLElement>(`:scope > li:has(> [data-grip="${CSS.escape(key)}"])`)],
  });
  return <Line.Provider value={{ order, handle, move, name, says, claim }}>{children}</Line.Provider>;
}

export type ListGripProps = {
  /** Its row's value in the ListReorder's order. */
  value: string;
};

/** A row's grip: carried, moved by Alt and ↑ ↓, or pressed for its move menu. */
export const ListGrip = forwardRef<HTMLButtonElement, ListGripProps>(function ListGrip({ value }, ref) {
  const line = useContext(Line);
  const [open, setOpen] = useState(false);
  const keyRef = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => keyRef.current as HTMLButtonElement);
  useEffect(() => line?.claim(keyRef.current));
  // the keys are the row's: the list keeps one stop, so the row (not the grip) moves by Alt and the arrows and says so
  const { onKeyDown, "aria-keyshortcuts": shortcuts, "aria-describedby": hint, ...grip } = line?.handle(value) ?? {};
  const keyed = useRef(onKeyDown);
  useEffect(() => {
    keyed.current = onKeyDown;
  });
  useEffect(() => {
    const row = keyRef.current?.closest("li")?.querySelector<HTMLElement>(":scope > .mu-list-item");
    if (!row || !shortcuts) return;
    const key = (e: KeyboardEvent) => keyed.current?.(e);
    const was = row.getAttribute("aria-describedby");
    row.addEventListener("keydown", key);
    row.setAttribute("aria-keyshortcuts", shortcuts);
    if (hint) row.setAttribute("aria-describedby", [was, hint].filter(Boolean).join(" "));
    return () => {
      row.removeEventListener("keydown", key);
      row.removeAttribute("aria-keyshortcuts");
      if (was) row.setAttribute("aria-describedby", was);
      else row.removeAttribute("aria-describedby");
    };
  }, [shortcuts, hint]);
  if (!line) return null;
  const { order, move, name, says } = line;
  const at = order.indexOf(value);
  const last = order.length - 1;
  const to = (i: number) => () => move(value, i);
  return (
    <Menu
      // a press that becomes a carry never opens it: only the grip's click (a press that stayed, Enter, Space) does
      open={open}
      onOpenChange={(o) => !o && setOpen(false)}
      trigger={
        <Key
          ref={keyRef}
          intent="ghost"
          size={24}
          icon={<Icon icon={GripVertical} size={14} />}
          label={says.grip.replace("{row}", name(value))}
          data-mu-system="core"
          className="mu-list-grip"
          data-grip={value}
          {...grip}
          tabIndex={-1}
          disabled={grip["data-reorder"] == null || undefined}
          onClick={() => setOpen(true)}
        />
      }
    >
      <MenuItem disabled={at <= 0} onClick={to(at - 1)}>
        {says.up}
      </MenuItem>
      <MenuItem disabled={at >= last} onClick={to(at + 1)}>
        {says.down}
      </MenuItem>
      <MenuItem disabled={at <= 0} onClick={to(0)}>
        {says.top}
      </MenuItem>
      <MenuItem disabled={at >= last} onClick={to(last)}>
        {says.bottom}
      </MenuItem>
    </Menu>
  );
});
