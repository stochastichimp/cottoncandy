"use client";
// @mu-release 1.0.0

/* ══ Table parts ═══════════════════════════════════════════
   The parts a usage breakdown, a run list or a data table compose: the
   table, its head and body, a header, a sortable header, a row, a cell and
   an empty row. The header is 32 (24 under data-density="compact") at
   12/16 weight 500 in ink-3 over a hairline in your --border, and it
   sticks while the body scrolls; the body is 36 (32 compact) at 14/20 in
   tabular figures, with a 6% hairline between rows. The first and last
   cells sit on the card's inset (16), the rest take 12. A numeric column
   is right-aligned, its header too, with the sort arrow on the left.

   A sortable header is a button inside the th (aria-sort on the th): no
   arrow at rest, a two-way 12 arrow on hover or focus (and at rest to a
   finger, which has no hover), one arrow that
   turns 180° on --mu-morph when the order flips. Each column has its
   natural first direction (names A to Z, numbers high to low), so the
   first press gives the useful order; its target is 44 tall to a finger.
   A row under the pointer is ink 4%, a selected one (aria-selected) 6%.
   Rows a sort re-orders move to their new places on the place-change
   spring (ratio ~0.87); reduced motion snaps. The empty row holds three
   rows of room: one line, one hint and one key.

   On a phone a table is a designed list, never a shrunk grid: that list is
   the data table's, built from rows. */

import "../tokens.css";
import "./table-parts.css";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import { Icon } from "../icon/Icon";
import { ArrowUp, ArrowUpDown } from "../icon/icons";
import { Mark, type MarkName } from "../marks/Marks";
import { durationOf, stillAt } from "../motion";

export type SortDirection = "ascending" | "descending";

export const Table = forwardRef<HTMLTableElement, ComponentPropsWithoutRef<"table">>(function Table(
  { className, ...rest },
  ref,
) {
  return <table data-slot="table" {...rest} ref={ref} data-mu-system="core" className={cn("mu-table", className)} />;
});

export const TableHead = forwardRef<HTMLTableSectionElement, ComponentPropsWithoutRef<"thead">>(
  function TableHead(props, ref) {
    return <thead data-slot="table-head" {...props} ref={ref} />;
  },
);

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
/* the place-change spring (stiffness 380, damping 34, mass 1: ratio 0.87), sampled over its 360ms settle */
const PLACE = "linear(0, 0.094, 0.282, 0.478, 0.645, 0.774, 0.864, 0.924, 0.962, 0.984, 0.995, 1.001, 1.003, 1.004, 1)";
const PLACE_MS = 360;
/* past this many rows none glides, and no row's place is read; a page of a table that long is windowed (row-window) */
const GLIDES_TO = 1000;
/* how far past the window's edge a row still glides (px) */
const NEAR = 240;

/* a row on its way has its own ground, so no words run through another's */
const GROUND = "var(--mu-table-bg, var(--mu-card))";

/** The body: rows a sort re-orders glide from their old places to their new ones, those a person can see go or come. One
 *  that was out of sight comes up half a row, not all the way, so the view is never empty. */
export const TableBody = forwardRef<HTMLTableSectionElement, ComponentPropsWithoutRef<"tbody">>(
  function TableBody(props, ref) {
    const el = useRef<HTMLTableSectionElement>(null);
    useImperativeHandle(ref, () => el.current as HTMLTableSectionElement);
    const tops = useRef(new WeakMap<Element, number>());
    // a table with a total's row in a box it doesn't fill: how tall the box was, and its change under way
    const tall = useRef(0);
    const rowsTall = useRef(0);
    const sizing = useRef<Animation>(undefined);
    // when rows last went into another order: what opens in the same breath comes with them
    const turned = useRef(-1e9);
    useIso(() => {
      const body = el.current;
      if (!body) return;
      const before = tops.current;
      tops.current = new WeakMap();
      if (body.rows.length > GLIDES_TO) return;
      // what is seen of the table: the box that scrolls round it
      const scroll = body.closest<HTMLElement>("[data-slot=scroll-area-view]");
      sizing.current?.cancel();
      const view = scroll?.getBoundingClientRect();
      const foot = body.parentElement instanceof HTMLTableElement && body.parentElement.tFoot;
      // a box someone else made taller is no change of the rows'
      const grew =
        foot && view && body.offsetHeight !== rowsTall.current ? view.height - (tall.current || view.height) : 0;
      rowsTall.current = body.offsetHeight;
      tall.current = view?.height ?? 0;
      let last = -1;
      // the rows are in another order; some are new; or some went or came in more places than one, or at the very top
      let mixed = false;
      let fresh = false;
      let apart = false;
      let step = 0;
      // every place is read before the first glide starts: a read after one has the whole table laid out again
      const moved: [row: HTMLElement, by: number, far: boolean][] = [];
      const start = body.parentElement?.getBoundingClientRect().top ?? 0;
      const near = (top: number) => start + top > -NEAR && start + top < window.innerHeight + NEAR;
      let turns = false;
      for (const row of body.rows) {
        // the room of the rows not drawn is no row: it never moves and is never painted
        if (row.classList.contains("mu-table-gap")) continue;
        const top = row.offsetTop;
        const was = before.get(row);
        tops.current.set(row, top);
        const by = was === undefined ? 0 : was - top;
        fresh ||= was === undefined;
        if (was !== undefined) {
          mixed ||= was < last;
          // where a row opens or a group folds the top one stays, and all that move go one way
          if (by) apart ||= last < 0 || (!!step && step !== by);
          step = by || step;
          last = was;
        }
        turns ||= !!by;
        const from = was ?? top;
        const out = !!view && (start + from >= view.bottom || start + from + row.offsetHeight <= view.top);
        if (near(from) || near(top)) moved.push([row, by, out]);
      }
      // a search, or a record that puts its groups in another order: what changed comes up as one, by half a row, with no
      // hole in it and no row through another's. An order alone: each row goes to its own place
      const now = performance.now();
      const still = fresh && now - turned.current < PLACE_MS / 2;
      if (mixed) turned.current = now;
      const asOne = still || (mixed ? fresh : apart);
      const at = still ? 0 : moved.findIndex(([row, by]) => by || (asOne && !before.has(row)));
      // a table that comes in as a whole (core-dissolve) has its rows in their places
      if (!turns || at < 0 || body.closest("[data-mu-turning]") || stillAt(body) || typeof body.animate !== "function")
        return;
      // --mu-table-place, a time of the host's own; none at 0
      const ms = durationOf(body, "--mu-table-place", PLACE_MS);
      if (!ms) return;
      // the box goes to its new height with the rows, and the total's row, held at its foot, with it
      if (grew && scroll && foot) {
        const how = { duration: ms, easing: PLACE };
        const to = view?.height ?? 0;
        sizing.current = scroll.animate([{ height: `${to - grew}px` }, { height: `${to}px` }], how);
        if (grew < 0) foot.animate([{ translate: `0 ${-grew}px` }, { translate: "0 0" }], how);
      }
      for (const [row, by, out] of moved.slice(at)) {
        // one that stays while others change places is over none of them
        if (!by && !mixed && !asOne) continue;
        const half = row.offsetHeight / 2;
        const from = `0 ${asOne ? half : mixed && out ? Math.max(-half, Math.min(half, by)) : by}px`;
        row.animate(
          [
            { translate: from, backgroundColor: GROUND },
            { translate: "0 0", backgroundColor: GROUND },
          ],
          {
            duration: ms,
            easing: PLACE,
          },
        );
      }
    });
    return <tbody data-slot="table-body" {...props} ref={el} />;
  },
);

export type TableRowProps = ComponentPropsWithoutRef<"tr"> & { selected?: boolean };
export const TableRow = forwardRef<HTMLTableRowElement, TableRowProps>(function TableRow(
  { selected, className, ...rest },
  ref,
) {
  return (
    <tr
      data-slot="table-row"
      aria-selected={selected}
      data-selected={selected || undefined}
      {...rest}
      ref={ref}
      className={cn("mu-table-row", className)}
    />
  );
});

type Num = { /** A numeric column: right-aligned, its header too. */ numeric?: boolean };

export const TableHeader = forwardRef<HTMLTableCellElement, ComponentPropsWithoutRef<"th"> & Num>(function TableHeader(
  { numeric, ...rest },
  ref,
) {
  return <th data-slot="table-header" scope="col" data-numeric={numeric || undefined} {...rest} ref={ref} />;
});

/* a cut cell's whole words on hover, where they are cut (the cell's, or a status's words): set as the pointer comes,
   so no cell is measured until someone looks; a title of the host's own is never touched */
const titleIfCut = (e: PointerEvent<HTMLTableCellElement>) => {
  const td = e.currentTarget;
  if (td.title && td.dataset.cutTitle == null) return;
  const cut = [td, ...td.querySelectorAll<HTMLElement>(".mu-table-status-words")].some(
    (w) => w.scrollWidth > w.clientWidth + 1,
  );
  td.title = cut ? (td.textContent?.trim() ?? "") : "";
  td.toggleAttribute("data-cut-title", cut);
};

export const TableCell = forwardRef<HTMLTableCellElement, ComponentPropsWithoutRef<"td"> & Num>(function TableCell(
  { numeric, onPointerEnter, ...rest },
  ref,
) {
  return (
    <td
      data-slot="table-cell"
      data-numeric={numeric || undefined}
      {...rest}
      ref={ref}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        titleIfCut(e);
      }}
    />
  );
});

export type TableStatusProps = ComponentPropsWithoutRef<"span"> & {
  /** Where the row's run stands: its mark, in its meaning's colour (done mint, asking amber, failed cherry). */
  mark: MarkName;
  /** The state's word, beside the mark. */
  children: ReactNode;
};

/** A status in a cell: the mark and its word on the row's line, cut with an ellipsis. Put it in a TableCell. */
export const TableStatus = forwardRef<HTMLSpanElement, TableStatusProps>(function TableStatus(
  { mark, children, className, ...rest },
  ref,
) {
  return (
    <span data-slot="table-status" data-mark={mark} {...rest} ref={ref} className={cn("mu-table-status", className)}>
      <Mark mark={mark} />
      <span className="mu-table-status-words">{children}</span>
    </span>
  );
});

export type SortHeaderProps = Omit<ComponentPropsWithoutRef<"th">, "onClick"> &
  Num & {
    /** This column's order now, or null when the table is sorted by another. */
    direction: SortDirection | null;
    /** A press: the column's first direction when unsorted, else the other way. */
    onSort: (next: SortDirection) => void;
    /** The column's natural first direction: ascending (A to Z), or descending for numbers by default. */
    first?: SortDirection;
    /** What sits in the header beside the sort, outside its press: the core ColumnGrip, a filter key. */
    aside?: ReactNode;
  };

/** A header you sort by: a button in the th, with aria-sort. The ref is the button (what takes focus). */
export const SortHeader = forwardRef<HTMLButtonElement, SortHeaderProps>(function SortHeader(
  { direction, onSort, first, numeric, aside, children, ...rest },
  ref,
) {
  const start = first ?? (numeric ? "descending" : "ascending");
  return (
    <th
      data-slot="sort-header"
      scope="col"
      aria-sort={direction ?? "none"}
      data-numeric={numeric || undefined}
      {...rest}
    >
      <button
        ref={ref}
        type="button"
        className="mu-sort"
        data-dir={direction ?? undefined}
        onClick={() => onSort(direction ? (direction === "ascending" ? "descending" : "ascending") : start)}
      >
        {children}
        <Icon icon={direction ? ArrowUp : ArrowUpDown} size={12} />
      </button>
      {aside}
    </th>
  );
});

export type TableEmptyProps = Omit<ComponentPropsWithoutRef<"td">, "title"> & {
  /** How many columns it spans. */
  columns: number;
  /** One line ("No runs yet"). */
  title: ReactNode;
  /** One hint under it. */
  hint?: ReactNode;
  /** One key. */
  action?: ReactNode;
};

/** The body's one row when there is nothing: three rows of room, one line, one hint, one key. */
export const TableEmpty = forwardRef<HTMLTableCellElement, TableEmptyProps>(function TableEmpty(
  { columns, title, hint, action, className, ...rest },
  ref,
) {
  return (
    <tr data-slot="table-empty">
      <td colSpan={columns} {...rest} ref={ref} className={cn("mu-table-empty", className)}>
        <b>{title}</b>
        {hint != null && <span>{hint}</span>}
        {action != null && <div>{action}</div>}
      </td>
    </tr>
  );
});
