"use client";
// @mu-release 1.0.0

/* ══ Cells ═════════════════════════════════════════════════
   The engine of a sheet: a core table whose cells a person moves
   through, picks, types into, copies, pastes, fills and clears, with
   one Tab stop. useCells hands the table its grid props and each cell
   its own; it never draws the table (the core table parts do) and never
   holds the values (`read` gives them; `onCellsChange` takes each edit,
   paste, fill, clear, undo or redo as one call). While the host's answer is
   out the new words show, quiet; a refusal (a throw, a rejected promise
   or false) puts every cell back, says so and goes to onActionError.
   It draws only what it owns: the focus ring, the range's wash, the
   editor (its own input, or yours by cell), the fill handle at the
   range's end corner, and a refused cell with its reason. What each key,
   paste and fill does is core/cell-plan.ts; this holds the state, reads
   the page and draws. */

import "../tokens.css";
import "./cells.css";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { announce } from "../announcer/Announcer";
import { clipEvents } from "../cell-clip";
import {
  type CellAt,
  type CellChange,
  type CellEdit,
  type CellRange,
  type CellsCore,
  type CellsEngine,
  type CellsLabels,
  type CellsSheet,
  type CellWhy,
  cellsEngine,
  type Pt,
  samePt,
} from "../cell-plan";
import { composing, focusBy } from "../input";
import { type SomeOf, useWords } from "../language";
import { useRowWindow } from "../row-window/RowWindow";

export type { CellAt, CellChange, CellRange, CellsLabels };

/** What core/cell-again's useCellAgain hands you: the engine that keeps the cells a host refused one by one, and
 *  their line ("1 of 4 not saved", with its two keys), drawn over the sheet's `engine`. */
export type CellsAgain = {
  engine: (core: CellsCore) => CellsEngine;
  note: (engine: CellsEngine) => ReactNode;
};

/** Its words, each said politely after it happens. */
export const CELLS_LABELS: CellsLabels = {
  edit: "Edit cell",
  cells: { one: "{n} cell", other: "{n} cells" },
  picked: "{cells} picked",
  copied: "{cells} copied",
  cut: "{cells} cut",
  pasted: "{cells} pasted",
  filled: "{cells} filled",
  cleared: "{cells} cleared",
  undone: "{cells} undone",
  redone: "{cells} redone",
  readOnly: "Read-only",
  failed: "Not saved. The cells are back.",
};

/** What your editor for a cell is handed. */
export type CellEditorProps = CellAt & {
  value: unknown;
  /** The words it starts with: the cell's, or the key that started the edit. */
  text: string;
  /** Takes the value and closes; a refusal (`check`) keeps it open with its reason. */
  commit: (value: unknown) => void;
  /** Puts the cell back and focuses it. */
  cancel: () => void;
  /** Closes where the focus is, moving it nowhere: with a value it takes it, else puts the cell back. A press on
   *  another cell calls it for you. */
  leave: (value?: unknown) => void;
};

export type CellsOptions = CellsSheet & {
  selection?: CellRange | null;
  defaultSelection?: CellRange | null;
  onSelectionChange?: (range: CellRange | null) => void;
  /** Your editor for a cell (a select, a date field); undefined for its own input. */
  editor?: (props: CellEditorProps) => ReactNode;
  /** A long sheet draws only the rows in view: the box that scrolls round it, and a row's height. */
  windowRows?: { scroller: RefObject<HTMLElement | null>; row: number };
  /** A key with Alt, which the engine leaves alone: yours (a core reorder handle's keys, moving a cell's row or
   *  column; its target is the cell, or the editor in it). */
  onAltKey?: (key: KeyboardEvent<HTMLElement>) => void;
  /** Answers by cell (core/cell-again's useCellAgain): onCellsChange may answer `{ refused: [{ row, column, reason }] }`;
   *  the rest is saved, and those keep what was typed. Left out, a sheet carries none of it. */
  again?: CellsAgain;
  labels?: SomeOf<CellsLabels>;
};

const NONE = { current: null };

/** The sheet's own editor: the cell's words typed into, with no frame (the ring is the cell's). Yours may use it. */
export const CellInput = forwardRef<HTMLInputElement, ComponentPropsWithoutRef<"input">>(
  function CellInput(props, ref) {
    return <input data-cells-input="" className="mu-cells-input" {...props} ref={ref} />;
  },
);

/** The grid's props, each cell's props, the rows to draw, and its own undo. */
export function useCells(o: CellsOptions) {
  const { rows, windowRows: wr } = o;
  const L = useWords("core-cells", CELLS_LABELS, o.labels);
  const [el, setEl] = useState<HTMLTableElement | null>(null);
  const [own, setOwn] = useState(o.defaultSelection ?? null);
  // the open editor and a refused cell, by row key and column id (the engine places them on each draw)
  const [editAt, setEdit] = useState<CellEdit | null>(null);
  const [why, setWhy] = useState<CellWhy | null>(null);
  const [held, setHeld] = useState<Record<string, unknown>>({});
  const [fillTo, setFillTo] = useState(-1);
  const drag = useRef("");
  // the engine's own box (the undo and redo lists, the open flag, where focus goes next); `done` is the last focus placed
  const [kept] = useState(() => ({
    past: [] as CellChange[][],
    next: [] as CellChange[][],
    open: false,
    want: null as Pt[] | null,
  }));
  const done = useRef<Pt[] | null>(null);
  const range = o.selection === undefined ? own : o.selection;
  const win = useRowWindow(wr?.scroller ?? NONE, {
    count: rows.length,
    row: wr?.row ?? 36,
    from: wr ? undefined : 1e9,
  });
  const put = (next: CellRange | null) => {
    setOwn(next);
    o.onSelectionChange?.(next);
    setWhy(null);
  };
  const E = (o.again?.engine ?? cellsEngine)({
    ...o,
    range,
    edit: editAt,
    why,
    held,
    kept,
    L,
    pick: put,
    setEdit,
    setWhy,
    setHeld,
    tell: (words) => announce(el, words, { group: "cells" }),
  });
  const { edit } = E;
  const cellEl = ([r, c]: Pt) => el?.querySelector<HTMLElement>(`[data-cell="${r}:${c}"]`);
  // a cell of this sheet's (a target may be the page, with no closest)
  const ptOf = (t: EventTarget | null) => {
    const td = (t as Element | null)?.closest?.<HTMLElement>("[data-cell]");
    return td && td.closest(".mu-cells") === el ? (td.dataset.cell?.split(":").map(Number) as Pt) : null;
  };
  const took = (e: { preventDefault(): void }, yes: unknown) => yes && e.preventDefault();

  // the edited cell's row (or column) is gone: its editor closes (the engine's `lost`)
  useLayoutEffect(() => E.lost());

  // after a draw, the cell the keys moved to takes focus and comes into view; a row not drawn yet is scrolled to
  useLayoutEffect(() => {
    const [p, show] = (kept.want !== done.current && kept.want) || [];
    const scroller = wr?.scroller.current;
    if (!p || !show) return;
    const seen = cellEl(show);
    if (!seen) {
      if (wr) scroller?.scrollTo({ top: show[0] * wr.row - scroller.clientHeight / 2 });
      else done.current = kept.want;
      return;
    }
    done.current = kept.want;
    seen.scrollIntoView?.({ block: "nearest", inline: "nearest" });
    const cell = cellEl(p);
    const field =
      samePt(edit?.p, p) &&
      cell?.querySelector<HTMLElement>(":is(input,select,textarea,button,[tabindex]):not(.mu-cells-why)");
    focusBy(field || cell);
    // the caret at the words' end (a place past them is held at their end)
    if (field instanceof HTMLInputElement) field.setSelectionRange(1e9, 1e9);
  });

  // the Tab stop: the active cell; while a long sheet has scrolled its row out of the drawn rows, the first drawn cell
  // in its column stands in (the keys still start from the active cell)
  const act = E.a ?? [0, 0];
  const stop: Pt = act[0] < win.start || act[0] >= win.end ? [win.start, act[1]] : act;
  // a fill drag ended, or taken by the browser (a scroll, a lost pointer): only a release fills
  const unpress = (e: PointerEvent) => {
    if (e.type === "pointerup" && drag.current === "fill" && fillTo >= 0) E.fill(fillTo);
    drag.current = "";
    setFillTo(-1);
  };

  /** Spread on each TableCell: its role, place and state, and its children (`shown`, else its words). The fill
   *  handle and the reason are unfocusable by Tab (-1), so the table's cut leaves the cell and they may overhang. */
  const cell = (row: string, column: string, shown?: ReactNode) => {
    const p = E.pt({ row, column }) as Pt;
    const m = E.mark(p, fillTo);
    const ed = samePt(edit?.p, p) && edit;
    return {
      role: "gridcell",
      "data-cell": p.join(":"),
      tabIndex: samePt(stop, p) ? 0 : -1,
      "aria-selected": !!m.picked,
      "aria-readonly": E.readOnly(p) || undefined,
      "aria-invalid": !!m.refused || undefined,
      "aria-busy": m.busy || undefined,
      "data-active": samePt(E.a, p) ? "" : undefined,
      children: (
        <>
          {(ed &&
            o.editor?.({
              row,
              column,
              value: E.value(p),
              text: edit.text,
              commit: (v) => E.close(v, [0, 0]),
              cancel: E.cancel,
              leave: E.leave,
            })) || (
            <>
              {/* the words stay under its own editor, unseen, so the column keeps its width */}
              <span className="mu-cells-words">{shown ?? E.words(p)}</span>
              {ed ? (
                <CellInput
                  aria-label={L.edit}
                  aria-invalid={!!m.refused || undefined}
                  value={edit.text}
                  onChange={(e) => setEdit({ row, column, text: e.target.value })}
                  // leaving it takes the words; a refused value closes, the cell keeping its own and saying why
                  onBlur={() => E.close(E.parse(edit.text, p))}
                />
              ) : (
                m.corner && (
                  <span
                    className="mu-cells-fill"
                    aria-hidden="true"
                    tabIndex={-1}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      drag.current = "fill";
                    }}
                  />
                )
              )}
            </>
          )}
          {m.refused && (
            <span className="mu-cells-why" tabIndex={-1}>
              {m.refused}
            </span>
          )}
        </>
      ),
    };
  };

  return {
    /** Spread on the core Table. */
    grid: {
      ref: setEl,
      role: "grid",
      "aria-multiselectable": true,
      "aria-readonly": o.readOnly === true || undefined,
      "aria-rowcount": wr ? rows.length + 1 : undefined,
      "data-mu-system": "core",
      "data-slot": "cells",
      className: "mu-cells",
      onKeyDown: (e: KeyboardEvent<HTMLElement>) =>
        e.altKey
          ? o.onAltKey?.(e)
          : !composing(e) &&
            (edit || ptOf(e.target)) &&
            took(
              e,
              E.key(
                e,
                (e.target as HTMLElement).dataset.cellsInput !== undefined,
                Math.max(1, Math.floor((wr?.scroller.current?.clientHeight ?? innerHeight) / (wr?.row ?? 36)) - 1),
                getComputedStyle(e.currentTarget).direction === "rtl",
              ),
            ),
      // a mouse on a cell selects no words and moves no focus: the press picks, and the pick focuses the cell
      onMouseDown: (e: MouseEvent) => {
        const p = ptOf(e.target);
        took(e, !e.button && p && !samePt(edit?.p, p));
      },
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        const p = ptOf(e.target);
        if (e.button || !p || samePt(edit?.p, p)) return;
        // an editor of yours is left where it stands (its own input takes its words as it blurs)
        if (edit && !el?.querySelector("[data-cells-input]")) E.leave();
        // a press let go off the sheet is taken back: the pick returns to this draw's, the one before it
        addEventListener("pointerup", (u) => ptOf(u.target) || put(range), { once: true });
        E.press(p, e.shiftKey);
        // a finger scrolls the sheet; a mouse or a pen drags a range
        drag.current = e.pointerType === "touch" ? "" : "pick";
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        const p = drag.current && e.buttons ? ptOf(document.elementFromPoint(e.clientX, e.clientY)) : null;
        if (p) setFillTo(E.over(p, drag.current === "fill"));
      },
      onPointerUp: unpress,
      onPointerCancel: unpress,
      onDoubleClick: (e: { target: EventTarget | null }) => {
        const p = ptOf(e.target);
        if (p && !edit) E.start(p);
      },
      // copy, cut and paste are the cells' only from a cell (a field in the head, or an editor's pop-up, keeps its own)
      ...clipEvents(E, ptOf),
    },
    cell,
    /** The rows to draw: all of them, or with `windowRows` those in view (the core row window). */
    window: win,
    selection: range,
    /** The cell being edited, and the refused cell with its reason. */
    editing: edit && { row: edit.row, column: edit.column },
    refused: E.why && why,
    undo: E.undo,
    /** The sheet's actions as drawn now (core/cell-plan): a host's menu calls them (`press`, `copy`, `paste`,
     *  `clear`, `fill`, `redo`). */
    engine: E,
  };
}
