"use client";
// @mu-release 1.0.0

/* ══ Column grip ═══════════════════════════════════════════
   A table column a person sizes. Set in a header cell (the core table's
   TableHeader, or a SortHeader's `aside`), it is an 8 strip inside the cell's end
   edge, against the column's line: a 1 × 16 hairline shows on hover and focus
   (at rest to a finger), and the edge follows the hand 1:1. It is a
   real separator (aria-valuenow, the column's width): ← → step 16
   (Shift 64), Home and End go to the least and the largest, and a
   double-click or Enter fits the column to its widest words. A table
   with a sized column lays out by its headers' widths (fixed), so the
   others share the rest.

   <TableHeader style={{ width: w }}>Name<ColumnGrip width={w} onWidthChange={setW} label="Name" /></TableHeader> */

import "../tokens.css";
import "./column-grip.css";
import { forwardRef, type KeyboardEvent, type PointerEvent, useImperativeHandle, useRef, useState } from "react";
import { composing, focusBy } from "../input";
import { fill, type SomeOf, useWords } from "../language";

/** What the grip says on its own: its name ({column} is the column's). Pass your own through `label`. */
export type ColumnGripLabels = { grip: string };
export const COLUMN_GRIP_LABELS: ColumnGripLabels = { grip: "Resize {column}" };

export type ColumnGripProps = {
  /** The column's width in px (with onWidthChange: the host sets it on the header cell). */
  width: number;
  onWidthChange: (width: number) => void;
  /** The column's name, for the separator's ("Resize Name"). */
  column: string;
  min?: number;
  max?: number;
  /** Its name, with `{column}`; wins over `labels.grip`. */
  label?: string;
  labels?: SomeOf<ColumnGripLabels>;
};

const STEP = 16;
const clamp = (n: number, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, n)));

/* what a cell needs to show all it says; `figure` leaves out what stands over it (an editor, a reason) and a reader's own
   words before it */
const wordsIn = (cell: Element, figure?: boolean) => {
  const css = getComputedStyle(cell);
  const said = (figure && cell.querySelector(".mu-cells-words")) || cell;
  const words = document.createRange();
  words.selectNodeContents(said);
  const unseen = figure && said.querySelector("[data-slot=unseen]");
  if (unseen) words.setStartAfter(unseen);
  return Math.ceil(
    words.getBoundingClientRect().width + parseFloat(css.paddingInlineStart) + parseFloat(css.paddingInlineEnd),
  );
};
const inColumn = (th: HTMLTableCellElement, of: (cell: HTMLTableCellElement) => number) =>
  [...(th.closest("table")?.rows ?? [])].flatMap(({ cells }) => {
    const cell = cells[th.cellIndex];
    return cell && cell.colSpan === 1 ? [of(cell)] : [];
  });

/* the widest figure of a figures' column, its head aside */
const figureIn = (th: HTMLTableCellElement) =>
  Math.max(0, ...inColumn(th, (cell) => (cell === th ? 0 : wordsIn(cell, true))));

/** A table's widths by its headers' `data-col`: each as drawn, and for a figures' column with no room for its widest
 *  figure, what it needs (undefined where all have it): a figure is never cut. */
export const widthsIn = (table: HTMLTableElement) => {
  const drawn: Record<string, number> = {};
  let needs: Record<string, number> | undefined;
  for (const th of table.querySelectorAll<HTMLTableCellElement>("thead th[data-col]")) {
    const id = th.dataset.col ?? "";
    drawn[id] = Math.round(th.getBoundingClientRect().width);
    if (!("numeric" in th.dataset)) continue;
    const most = figureIn(th);
    if (most > th.clientWidth + 1) needs = { ...needs, [id]: most };
  }
  return [drawn, needs] as const;
};

export const ColumnGrip = forwardRef<HTMLHRElement, ColumnGripProps>(function ColumnGrip(
  { width, onWidthChange, column, min = 64, max = 640, label, labels },
  ref,
) {
  const L = useWords("core-column-grip", COLUMN_GRIP_LABELS, labels);
  const el = useRef<HTMLHRElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLHRElement);
  // a drag outlives the draws it causes: each move goes to the host's handler of now, never the one of the press
  const host = useRef(onWidthChange);
  host.current = onWidthChange;
  // a figures' column goes no narrower than its widest figure: read as it is taken, by hand or by key
  const [least, setLeast] = useState(min);
  const low = useRef(min);
  const read = () => {
    const th = el.current?.closest("th");
    low.current = Math.max(min, th && "numeric" in th.dataset ? figureIn(th) : 0);
    setLeast(low.current);
  };
  const set = (n: number) => host.current(clamp(n, Math.min(low.current, max), max));
  // the widest words in the column: each cell's own width with nothing to cut, the header's too
  const fit = () => {
    const th = el.current?.closest("th");
    if (!th) return;
    set(Math.max(0, ...inColumn(th, (cell) => wordsIn(cell))));
  };
  const down = (e: PointerEvent<HTMLHRElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    // a header's own press (a column carried by its header) never hears the grip's
    e.stopPropagation();
    const edge = e.currentTarget;
    const rtl = getComputedStyle(edge).direction === "rtl" ? -1 : 1;
    const x0 = e.clientX;
    const w0 = width;
    edge.setPointerCapture?.(e.pointerId);
    focusBy(edge);
    read();
    edge.dataset.drag = "";
    const drag = (ev: globalThis.PointerEvent) => set(w0 + rtl * (ev.clientX - x0));
    const up = () => {
      edge.removeEventListener("pointermove", drag);
      delete edge.dataset.drag;
    };
    edge.addEventListener("pointermove", drag);
    edge.addEventListener("pointerup", up, { once: true });
    edge.addEventListener("pointercancel", up, { once: true });
  };
  const key = (e: KeyboardEvent<HTMLHRElement>) => {
    if (composing(e)) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const step = e.shiftKey ? STEP * 4 : STEP;
    const by = { ArrowRight: step, ArrowLeft: -step }[e.key];
    if (by) set(width + (rtl ? -by : by));
    else if (e.key === "Home") set(min);
    else if (e.key === "End") set(max);
    else if (e.key === "Enter") fit();
    else return;
    e.preventDefault();
    // a header's own keys (a sort) never hear the grip's
    e.stopPropagation();
  };
  return (
    <hr
      ref={el}
      data-mu-system="core"
      data-slot="column-grip"
      className="mu-col-grip"
      tabIndex={0}
      aria-label={fill(label ?? L.grip, { column })}
      aria-orientation="vertical"
      aria-valuenow={Math.round(width)}
      aria-valuemin={least}
      aria-valuemax={max}
      onFocus={read}
      onPointerDown={down}
      onKeyDown={key}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={fit}
    />
  );
});
