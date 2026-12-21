"use client";
// @mu-release 1.0.0

/* ══ Row window ════════════════════════════════════════════
   A long table draws only the rows in view. useRowWindow reads the box
   that scrolls round the table and gives the rows to draw,
   a few past each edge; TableGap stands in for the rows above and below
   at their height, so the scrollbar and the sticky head hold. Under
   `from` rows (200) it draws them all: a short table is never windowed,
   and find-in-page still reaches every row. Each drawn row says where it
   sits (aria-rowindex, from `rowIndex`), and the table its whole count
   (aria-rowcount), so a screen reader counts the rows it cannot see.
   With `measure`, rows may differ in height (a wrapped cell): each drawn
   row is measured as it draws, `row` stands for the rest until they are,
   and the gaps take the heights in px (beforeHeight, afterHeight).

   const w = useRowWindow(scroller, { count: runs.length, row: 36 });
   <Table aria-rowcount={runs.length + 1}><TableBody><TableGap rows={w.before} row={36} cols={5} />
   {runs.slice(w.start, w.end).map((r, i) => <TableRow key={r.id} aria-rowindex={w.rowIndex(i)}>…)}
   <TableGap rows={w.after} row={36} cols={5} /></TableBody></Table> */

import "../tokens.css";
import { forwardRef, type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type RowWindowOptions = {
  /** Every row the table has. */
  count: number;
  /** A row's height in px (the core table's 36, or 32 compact). */
  row: number;
  /** Rows drawn past each edge of the view, so a quick scroll never shows a gap (8). */
  over?: number;
  /** The fewest rows that are windowed; under it every row is drawn (200). */
  from?: number;
  /** Rows differ in height: each drawn row is measured, and `row` is the guess for those not drawn yet. */
  measure?: boolean;
};

export type RowWindow = {
  /** The first row to draw, and one past the last. */
  start: number;
  end: number;
  /** How many rows stand above and below the drawn ones (for TableGap). */
  before: number;
  after: number;
  /** Their height in px (TableGap's `height`): rows × `row`, or what was measured with `measure`. */
  beforeHeight: number;
  afterHeight: number;
  /** The aria-rowindex of the i-th drawn row (the head row is 1). */
  rowIndex: (i: number) => number;
};

/** The rows of a long table in view. `scroller` is the box that scrolls round it (a card's scroll area, a pane). */
export function useRowWindow(
  scroller: RefObject<HTMLElement | null>,
  { count, row, over = 8, from = 200, measure }: RowWindowOptions,
): RowWindow {
  const [view, setView] = useState({ top: 0, tall: 0 });
  const on = count >= from;
  // measured: each row's height by its place, a guess (`row`) until it has drawn; a change draws the window again
  const tall = useRef(new Map<number, number>());
  const [, remeasured] = useState(0);
  const first = useRef(0);
  const h = (i: number) => (measure && tall.current.get(i)) || row;
  const at = (i: number) => {
    if (!measure) return i * row;
    let y = 0;
    for (let k = 0; k < i; k++) y += h(k);
    return y;
  };
  useIso(() => {
    if (!on || !measure) return;
    const rows = scroller.current?.querySelectorAll<HTMLElement>("tbody > tr:not(.mu-table-gap)") ?? [];
    let moved = false;
    for (const [k, r] of [...rows].entries()) {
      const px = r.getBoundingClientRect().height;
      if (px && tall.current.get(first.current + k) !== px) {
        tall.current.set(first.current + k, px);
        moved = true;
      }
    }
    if (moved) remeasured((n) => n + 1);
  });
  useIso(() => {
    if (!on) return;
    const box = scroller.current;
    if (!box) return;
    // the view measured from where the rows start (past the head and anything above the table in the box)
    const read = () => {
      const body = box.querySelector("tbody");
      const lead = body ? body.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop : 0;
      const top = Math.max(0, box.scrollTop - lead);
      const tall = box.clientHeight;
      setView((v) => (v.top === top && v.tall === tall ? v : { top, tall }));
    };
    read();
    box.addEventListener("scroll", read, { passive: true });
    const watch = new ResizeObserver(read);
    watch.observe(box);
    return () => {
      box.removeEventListener("scroll", read);
      watch.disconnect();
    };
  }, [on, scroller]);
  // before the box is measured (a server render, the first draw) a screen's worth of rows
  let start = 0;
  let end = count;
  if (!on || !view.tall) end = on ? Math.min(count, Math.ceil(800 / row) + over) : count;
  else if (!measure) {
    start = Math.max(0, Math.floor(view.top / row) - over);
    end = Math.min(count, Math.ceil((view.top + view.tall) / row) + over);
  } else {
    // the first row whose foot is past the view's top, and the first whose top is past its foot
    let y = 0;
    let i = 0;
    for (; i < count && y + h(i) <= view.top; i++) y += h(i);
    start = Math.max(0, i - over);
    for (; i < count && y < view.top + view.tall; i++) y += h(i);
    end = Math.min(count, i + over);
  }
  first.current = start;
  return {
    start,
    end,
    before: start,
    after: count - end,
    beforeHeight: at(start),
    afterHeight: at(count) - at(end),
    rowIndex: (k) => start + k + 2,
  };
}

export type TableGapProps = {
  /** The rows it stands in for. */
  rows: number;
  /** A row's height in px. */
  row: number;
  /** The table's columns, so it spans them. */
  cols: number;
  /** Their height in px, when rows differ (the window's beforeHeight or afterHeight); else rows × row. */
  height?: number;
};

/** The rows not drawn, at their height: nothing a screen reader reads (the drawn rows' aria-rowindex count them). */
export const TableGap = forwardRef<HTMLTableRowElement, TableGapProps>(function TableGap(
  { rows, row, cols, height },
  ref,
) {
  if (rows <= 0) return null;
  return (
    // a gap only stands at the rows' height: its cell is hidden, and the drawn rows' aria-rowindex say where they sit
    <tr ref={ref} data-mu-system="core" className="mu-table-gap">
      <td aria-hidden="true" colSpan={cols} style={{ height: height ?? rows * row, padding: 0, boxShadow: "none" }} />
    </tr>
  );
});
