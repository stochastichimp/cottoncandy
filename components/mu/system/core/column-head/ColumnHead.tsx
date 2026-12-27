"use client";
// @mu-release 1.0.0

/* ══ Column head ═══════════════════════════════════════════
   The keys a board's column carries in its head, and the column closed. ColumnFold is a 24 key that closes the
   column (aria-expanded, a disclosure); ColumnStrip is the column closed: a 40 wide press, its tone's dot, its name
   turned on its side and its count, which opens it again. ColumnActions is a 24 ⋯ key whose menu holds the column's
   own actions, the danger ones last under a line; actionRows gives the same rows for a menu of your own (a context
   menu on the head). ColumnMove is a 24 grip a column is carried by: spread a core reorder's handle on it (the drag,
   Alt and ← → along the line).

   {open ? <ColumnFold column="Done" controls={listId} onClose={close} /> : <ColumnStrip column="Done" count="4" onOpen={open} />} */

import "../tokens.css";
import "./column-head.css";
import { forwardRef, type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef } from "react";
import { formatNumber } from "../format";
import { Icon } from "../icon/Icon";
import { ChevronLeft, Ellipsis, GripVertical } from "../icon/icons";
import { Key } from "../key/Key";
import { useWords } from "../language";
import { useLocale } from "../locale";
import { Menu, MenuItem, MenuSeparator } from "../menu/Menu";
import { durationOf } from "../motion";
import { type ReorderHandle, useReorder } from "../reorder";
import type { Pressable } from "../states";
import { Unseen } from "../unseen";

/** What the head's keys say ({column} is the column's name). Pass your own through `labels`. */
export const COLUMN_HEAD_LABELS: { close: string; open: string; more: string; move: string; cap: string } = {
  close: "Close {column}",
  open: "Open {column}",
  more: "{column} options",
  move: "Move {column}",
  cap: "{n} of {cap}",
};

export type ColumnHeadLabels = { [K in keyof typeof COLUMN_HEAD_LABELS]?: string };

const fill = (s: string, column: string) => s.replace("{column}", column);

export type ColumnFoldProps = {
  /** The column's name, in the key's ("Close Done"). */
  column: string;
  /** The id of what closes (the column's list), for aria-controls. */
  controls?: string;
  onClose: () => void;
  labels?: ColumnHeadLabels;
};

/** The head's key that closes the column: a disclosure, open (aria-expanded). The ref is the key. */
export const ColumnFold = forwardRef<HTMLButtonElement, ColumnFoldProps>(function ColumnFold(
  { column, controls, onClose, labels },
  ref,
) {
  const W = useWords("core-column-head", COLUMN_HEAD_LABELS, labels);
  return (
    <Key
      ref={ref}
      size={24}
      intent="ghost"
      icon={<Icon icon={ChevronLeft} size={14} />}
      label={fill(W.close, column)}
      aria-expanded
      aria-controls={controls}
      data-slot="column-fold"
      data-mu-system="core"
      onClick={onClose}
    />
  );
});

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** A figure in a column's head that rolls to its new words as they change ("4", "$48k"): each changed character comes
 *  in from below as `n` (the column's count) goes up, from above as it goes down, on the row's travel, a stagger apart;
 *  under reduced motion it just reads the new words. A reader hears them whole. */
export function ColumnRoll({ text, n }: { text: string; n: number }) {
  const box = useRef<HTMLSpanElement>(null);
  const was = useRef({ text, n });
  useIso(() => {
    const from = was.current;
    was.current = { text, n };
    const el = box.current;
    const t = durationOf(el, "--mu-row");
    if (!el || from.text === text || t <= 0) return;
    const old = [...from.text].reverse();
    const ease = getComputedStyle(el).getPropertyValue("--mu-ease-travel").trim() || "linear";
    // the ones place first: each digit that differs from the one in its place before rolls in, a stagger after the
    // last; a number that gains a place rolls its new first digit in too
    // (each waits out its stagger held at its start, so no digit shows its new figure early)
    const step = durationOf(el, "--mu-stagger");
    const off = `translateY(${n < from.n ? -100 : 100}%)`;
    let k = 0;
    for (const [i, d] of [...el.children].reverse().entries())
      if (d.textContent !== old[i]) {
        const wait = k++ * step;
        d.animate(
          [{ transform: off }, { transform: off, offset: wait / (wait + t), easing: ease }, { transform: "none" }],
          wait + t,
        );
      }
  }, [text, n]);
  // the digits for the eye, the whole figure for a reader (one span a digit reads as single digits)
  return (
    <>
      <span ref={box} className="mu-column-roll" aria-hidden>
        {[...text].map((d, i, all) => (
          <span key={String(all.length - i)}>{d}</span>
        ))}
      </span>
      <Unseen>{text}</Unseen>
    </>
  );
}

/** A column's count, and with a `cap` its count against the cap ("4 of 3"): in the ask ink at the cap, the fail ink
 *  past it. No cap, the plain figure. With `roll`, a figure that changes rolls to its new value (ColumnRoll). */
export function ColumnCount({
  n,
  cap,
  labels,
  roll,
}: {
  n: number;
  cap?: number;
  labels?: ColumnHeadLabels;
  roll?: boolean;
}) {
  const W = useWords("core-column-head", COLUMN_HEAD_LABELS, labels);
  const at = useLocale();
  const f = (x: number) => formatNumber(x, undefined, at);
  const figure = roll ? <ColumnRoll text={f(n)} n={n} /> : f(n);
  if (cap == null) return figure;
  const [before, after] = W.cap.replace("{cap}", f(cap)).split("{n}");
  return (
    <span className="mu-column-cap" data-cap={n > cap ? "over" : n < cap ? undefined : "at"}>
      {before}
      {figure}
      {after}
    </span>
  );
}

export type ColumnStripProps = {
  /** The column's name, turned on its side, and in the press's ("Open Done"). */
  column: string;
  /** The column's count, as drawn ("4"), said after its name. */
  count?: string;
  /** Its tone's dot: ok, fail, ask, work, info. */
  tone?: "ok" | "fail" | "ask" | "work" | "info";
  /** The id of what opens (the column's list), for aria-controls. */
  controls?: string;
  onOpen: () => void;
  labels?: ColumnHeadLabels;
};

/** The column closed: one press the column's height, 40 wide, that opens it (aria-expanded false). The ref is it. */
export const ColumnStrip = forwardRef<HTMLButtonElement, ColumnStripProps>(function ColumnStrip(
  { column, count, tone, controls, onOpen, labels },
  ref,
) {
  const W = useWords("core-column-head", COLUMN_HEAD_LABELS, labels);
  const name = fill(W.open, column);
  return (
    <button
      ref={ref}
      type="button"
      className="mu-column-strip"
      data-slot="column-strip"
      data-mu-system="core"
      // its name reads from the top, where an open column's head stands, not down the middle of the column's height
      data-optical="centre"
      data-tone={tone}
      aria-expanded={false}
      aria-controls={controls}
      aria-label={count ? `${name}, ${count}` : name}
      onClick={onOpen}
    >
      <span className="mu-column-strip-name">{column}</span>
      {count && <span className="mu-column-strip-count">{count}</span>}
      {/* the fold key's chevron, hidden on the 40 strip: a board that lays a closed column as a row shows it */}
      <Icon icon={ChevronLeft} size={14} />
    </button>
  );
});

/** A column's own action: the system's pressable (`disabled`, and the `reason` it is off). */
export type ColumnAction = Pressable & {
  id: string;
  label: string;
  /** A 16 glyph before the words. */
  icon?: ReactNode;
  /** Red words, last in the menu, under a line. */
  danger?: boolean;
  onSelect: () => void;
};

export type ColumnActionsProps = {
  /** The column's name, in the key's ("Done options"). */
  column: string;
  actions: readonly ColumnAction[];
  labels?: ColumnHeadLabels;
};

/** Actions as a menu's rows: the plain ones, then the danger ones under a line. `lead`: rows of yours stand before
 *  these, so a danger row alone still gets its line. Put them in any core menu (a ContextMenu on the head). */
export const actionRows = (actions: readonly ColumnAction[], lead?: boolean) => {
  const row = (a: ColumnAction) => (
    <MenuItem key={a.id} icon={a.icon} danger={a.danger} disabled={a.disabled} reason={a.reason} onClick={a.onSelect}>
      {a.label}
    </MenuItem>
  );
  const plain = actions.filter((a) => !a.danger);
  const danger = actions.filter((a) => a.danger);
  return (
    <>
      {plain.map(row)}
      {(lead || plain.length > 0) && danger.length > 0 && <MenuSeparator />}
      {danger.map(row)}
    </>
  );
};

/** The head's ⋯ key and its menu: the column's actions, the danger ones last under a line. None, and it draws
 *  nothing. The ref is the key. */
export const ColumnActions = forwardRef<HTMLButtonElement, ColumnActionsProps>(function ColumnActions(
  { column, actions = [], labels },
  ref,
) {
  const W = useWords("core-column-head", COLUMN_HEAD_LABELS, labels);
  if (actions.length === 0) return null;
  const name = fill(W.more, column);
  return (
    <Menu
      align="end"
      aria-label={name}
      trigger={
        <Key
          ref={ref}
          size={24}
          intent="ghost"
          icon={<Icon icon={Ellipsis} size={14} />}
          label={name}
          data-slot="column-actions"
          data-mu-system="core"
        />
      }
    >
      {actionRows(actions)}
    </Menu>
  );
});

export type ColumnMoveProps = ReorderHandle & {
  /** The column's name, in the grip's ("Move Done"). */
  column: string;
  labels?: ColumnHeadLabels;
};

/** The grip a column is carried by: a 24 ghost key with the reorder's handle spread on it (`useReorder(...).handle(id)`
 *  from the core reorder: the drag, and Alt with ← → moving it a place). The ref is the key. */
export const ColumnMove = forwardRef<HTMLButtonElement, ColumnMoveProps>(function ColumnMove(
  { column, labels, ...handle },
  ref,
) {
  const W = useWords("core-column-head", COLUMN_HEAD_LABELS, labels);
  return (
    <Key
      ref={ref}
      size={24}
      intent="ghost"
      icon={<Icon icon={GripVertical} size={14} />}
      label={fill(W.move, column)}
      data-slot="column-move"
      data-mu-system="core"
      {...handle}
    />
  );
});

/** The core reorder along a row of columns, each drawn in an element with `data-col="{id}"` (and the class `mu-column`,
 *  for its look while carried) right inside `frame`, said by its title. Spread `.handle(id)` on the column's ColumnMove (its `onPointerDown` on the head too, to drag by the
 *  head); `onMove` gets the new order of ids. */
export const useColumnMove = (
  frame: RefObject<HTMLElement | null>,
  columns: readonly { id: string; title: string }[],
  onMove: (ids: string[]) => void,
  disabled?: boolean,
) =>
  useReorder(frame, {
    axis: "x",
    order: columns.map((c) => c.id),
    onReorder: onMove,
    name: (id) => columns.find((c) => c.id === id)?.title ?? id,
    cells: (b, id) => [...b.querySelectorAll<HTMLElement>(`:scope > [data-col="${CSS.escape(id)}"]`)],
    disabled,
  });
