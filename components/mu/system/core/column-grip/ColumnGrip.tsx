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
import { forwardRef, type KeyboardEvent, type PointerEvent, useImperativeHandle, useRef } from "react";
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

export const ColumnGrip = forwardRef<HTMLHRElement, ColumnGripProps>(function ColumnGrip(
  { width, onWidthChange, column, min = 64, max = 640, label, labels },
  ref,
) {
  const L = useWords("core-column-grip", COLUMN_GRIP_LABELS, labels);
  const el = useRef<HTMLHRElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLHRElement);
  const set = (n: number) => onWidthChange(clamp(n, min, max));
  // the widest words in the column: each cell's own width with nothing to cut, the header's too
  const fit = () => {
    const th = el.current?.closest("th");
    const table = th?.closest("table");
    if (!th || !table) return;
    let most = 0;
    for (const row of table.rows) {
      const cell = row.cells[th.cellIndex];
      if (!cell || cell.colSpan > 1) continue;
      const css = getComputedStyle(cell);
      const pad = parseFloat(css.paddingInlineStart) + parseFloat(css.paddingInlineEnd);
      const words = document.createRange();
      words.selectNodeContents(cell);
      most = Math.max(most, Math.ceil(words.getBoundingClientRect().width + pad));
    }
    set(most);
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
      aria-valuemin={min}
      aria-valuemax={max}
      onPointerDown={down}
      onKeyDown={key}
      onClick={(e) => e.stopPropagation()}
      onDoubleClick={fit}
    />
  );
});
