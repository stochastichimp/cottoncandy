// @mu-release 1.0.0

/* ══ cottoncandy core: where a sheet's keys, pastes and fills land ═
   Installed once, at components/mu/system/core/cell-plan.ts. The core
   cells' logic, with no look, no React and no DOM: cells by their
   place, [row, column], from 0; a key read as where the range goes or
   what it starts; a block of pasted words laid out from a range; a
   fill's source for each cell it fills; and cellsEngine, which runs
   each of them over a sheet it is handed (its values, its setters, the
   host's call) and sends one change per edit, paste, fill, clear, undo
   or redo. The text a spreadsheet copies is core/cell-clip.ts. The core
   cells (cells/Cells.tsx) hold the state and draw; a test drives this
   alone. */

import { reasonOf, settle } from "./action";
import { cellsFrom, cellsText } from "./cell-clip";

/** The core cells' words (each said politely after it happens). */
export type CellsLabels = {
  /** The editor's name. */
  edit: string;
  /** A count of cells: `{n}`, one and other. */
  cells: { one: string; other: string };
  /** Said after each, with `{cells}`. */
  picked: string;
  copied: string;
  cut: string;
  pasted: string;
  filled: string;
  cleared: string;
  undone: string;
  redone: string;
  /** A read-only cell's reason, when `reason` gives none. */
  readOnly: string;
  /** Said when the host refuses, before the refusal's own words. */
  failed: string;
};

/** A cell's place: its row and its column, from 0. */
export type Pt = [row: number, column: number];
/** A range by its top-start cell and its bottom-end cell. */
export type Box = [Pt, Pt];

/** The range two cells span, either way round. */
export const spanOf = (a: Pt, b: Pt): Box => [
  [Math.min(a[0], b[0]), Math.min(a[1], b[1])],
  [Math.max(a[0], b[0]), Math.max(a[1], b[1])],
];

/** Every cell of a range, row by row. */
export function cellsIn([[r0, c0], [r1, c1]]: Box): Pt[] {
  const out: Pt[] = [];
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) out.push([r, c]);
  return out;
}

/** How many cells a range holds. */
export const countOf = ([[r0, c0], [r1, c1]]: Box) => (r1 - r0 + 1) * (c1 - c0 + 1);

export const inBox = ([r, c]: Pt, [[r0, c0], [r1, c1]]: Box) => r >= r0 && r <= r1 && c >= c0 && c <= c1;

export const samePt = (a: Pt | null | undefined, b: Pt | null | undefined) =>
  !!a && !!b && a[0] === b[0] && a[1] === b[1];

// a place past the sheet's edge, held at it
const within = (p: Pt, last: Pt) => p.map((v, i) => Math.min(last[i] as number, Math.max(0, v))) as Pt;

/** A key as the sheet reads it. */
export type CellKeyLike = { key: string; shiftKey?: boolean; metaKey?: boolean; ctrlKey?: boolean; altKey?: boolean };

/** What a key does: the range it picks (`from` stays the active cell), what it starts, or nothing (null). */
export type CellPlan = { from: Pt; to: Pt } | { typed: string } | "edit" | "clear" | "undo" | "redo" | "fill" | null;

const STEPS: Record<string, Pt> = {
  ArrowUp: [-1, 0],
  ArrowDown: [1, 0],
  ArrowLeft: [0, -1],
  ArrowRight: [0, 1],
  PageUp: [-1, 0],
  PageDown: [1, 0],
};

/** A key on the active cell `a`, the range's far end `b`, the sheet's last cell `last`. Arrows move a cell (with
 *  ⌘ or Ctrl, to the edge); Shift keeps `a` and moves the far end; Home and End go to the row's ends (with ⌘ or
 *  Ctrl, the sheet's); PageUp and PageDown move `page` rows; Esc drops a range to its active cell; ⌘A picks all;
 *  ⌘Z undoes, and ⇧⌘Z or Ctrl+Y redoes. Right to left (`rtl`), the side arrows swap. */
export function cellKey(e: CellKeyLike, a: Pt, b: Pt, last: Pt, page = 1, rtl = false): CellPlan {
  const { key: k, shiftKey: shift } = e;
  const mod = e.metaKey || e.ctrlKey;
  if (e.altKey) return null;
  const from = shift ? b : a;
  const go = (to: Pt) => ({ from: shift ? a : to, to });
  const d = STEPS[k];
  if (d) {
    const n = k[0] === "P" ? page : 1;
    const side = rtl ? -d[1] : d[1];
    return go(
      mod && k[0] === "A"
        ? [d[0] ? (d[0] < 0 ? 0 : last[0]) : from[0], side ? (side < 0 ? 0 : last[1]) : from[1]]
        : within([from[0] + d[0] * n, from[1] + side], last),
    );
  }
  if (k === "Home" || k === "End")
    return go([mod ? (k === "Home" ? 0 : last[0]) : from[0], k === "Home" ? 0 : last[1]]);
  if (k === "Enter" || k === "F2") return "edit";
  if (k === "Delete" || k === "Backspace") return "clear";
  if (k === "Escape") return samePt(a, b) ? null : { from: a, to: a };
  const l = k.toLowerCase();
  if (mod && l === "a") return { from: [0, 0], to: last };
  if (mod && l === "z") return shift ? "redo" : "undo";
  if (e.ctrlKey && l === "y") return "redo";
  if (mod && l === "d") return "fill";
  return k.length === 1 && !mod ? { typed: k } : null;
}

/** Pasted words laid out from a range: one value fills the whole range; a block lands from its top-start cell,
 *  cut at the sheet's edge. The range it covers, and each cell's words. */
export function pasteAt(text: string[][], box: Box, last: Pt): { box: Box; cells: [Pt, string][] } {
  const one = text.length === 1 && text[0]?.length === 1;
  const [r0, c0] = box[0];
  const to: Pt = one
    ? box[1]
    : within([r0 + text.length - 1, c0 + text.reduce((n, r) => Math.max(n, r.length), 0) - 1], last);
  const cells: [Pt, string][] = [];
  for (const p of cellsIn([box[0], to])) {
    const t = one ? text[0]?.[0] : text[p[0] - r0]?.[p[1] - c0];
    if (t !== undefined) cells.push([p, t]);
  }
  return { box: [box[0], to], cells };
}

/** A fill down: the range's first row into the rest of it, or (`end`, a row past the range: the fill handle
 *  dragged) the whole range over and over down to that row. The range it covers, and each cell with its source. */
export function fillDown(box: Box, end?: number): { box: Box; cells: [Pt, Pt][] } {
  const [[r0, c0], [r1, c1]] = box;
  const tall = end === undefined ? 1 : r1 - r0 + 1;
  const to: Pt = [end ?? r1, c1];
  const cells: [Pt, Pt][] = [];
  for (const p of cellsIn([[r0 + tall, c0], to])) cells.push([p, [r0 + ((p[0] - r0) % tall), p[1]]]);
  return { box: [box[0], to], cells };
}

/** A cell by its row's key and its column's id. */
export type CellAt = { row: string; column: string };
/** A picked range: `from` is the active cell, `to` the far corner. */
export type CellRange = { from: CellAt; to: CellAt };
/** One cell's change: its value before and after. */
export type CellChange = CellAt & { from: unknown; to: unknown };

/** The sheet: its rows and columns, how its values read and are written, and the host's call. */
export type CellsSheet = {
  /** Every row's key, in order, drawn or not. */
  rows: readonly string[];
  /** Every column's id, in order. */
  columns: readonly string[];
  /** A cell's value. */
  read: (row: string, column: string) => unknown;
  /** A value as words: what a cell shows, copies and edits (left out: String, "" for none). */
  text?: (value: unknown, row: string, column: string) => string;
  /** Typed or pasted words as the column's value (left out: the words). A cleared cell is parse(""). */
  parse?: (text: string, row: string, column: string) => unknown;
  /** A reason refuses a value: the cell keeps its own and says why. */
  check?: (value: unknown, row: string, column: string) => string | undefined;
  /** Nothing changes: every cell, or those this answers true for. */
  readOnly?: boolean | ((row: string, column: string) => boolean);
  /** Why it is read-only now: shown at a cell a key would have changed. */
  reason?: string;
  /** Each edit, paste, fill, clear, undo or redo as one call. A throw, a rejected promise or false puts the cells back. */
  onCellsChange?: (changes: CellChange[]) => unknown;
  /** A refusal, handed here once; never rethrown. */
  onActionError?: (error: unknown) => unknown;
  /** How many of its own changes ⌘Z undoes (20); 0 for none. ⇧⌘Z and Ctrl+Y redo them. */
  history?: number;
  /** Shift+Enter on a cell, not editing, hands its row's key here in place of an edit. */
  onRowOpen?: (row: string) => void;
};

/** The open editor with its words, and a refused cell with why: each held by its row's key and column's id, so one
 *  whose row moves (a row arrives, one goes, the order changes) stays with its record; placed on each draw. */
export type CellEdit = CellAt & { text: string };
export type CellWhy = CellAt & { reason: string };
type Edit = CellEdit | null;
type Why = CellWhy | null;

/** What cellsEngine is handed each draw: the sheet, where it stands, and the setters that change that. */
export type CellsCore = CellsSheet & {
  /** The picked range. */
  range: CellRange | null;
  /** The cell being edited and its words. */
  edit: Edit;
  /** The refused cell and why. */
  why: Why;
  /** New values shown while the host's answer is out, by a cell's id. */
  held: Record<string, unknown>;
  /** Kept between draws and written only by the actions: its own changes it can undo and redo (newest last), whether
   *  the editor is open (its blur after a close does nothing), the cell to focus after the next draw with the cell
   *  to bring into view, and the undo or redo that is out with the host, with what of it stays in its list. */
  kept: {
    past: CellChange[][];
    next: CellChange[][];
    open: boolean;
    want: Pt[] | null;
    out?: CellChange[] | false;
    rest?: CellChange[];
  };
  L: CellsLabels;
  /** Picks a range (the actions set where focus goes after the next draw). */
  pick: (range: CellRange) => void;
  setEdit: (edit: Edit) => void;
  setWhy: (why: Why) => void;
  setHeld: (held: (was: Record<string, unknown>) => Record<string, unknown>) => void;
  /** Says words politely. */
  tell: (words: string) => void;
  /** Cells refused one by one (core/cell-again hands both): what a cell shows, which a fill copies, and whether its
   *  host refused it, so its old value typed back is a change too. */
  shown?: (p: Pt) => unknown;
  no?: (p: Pt) => unknown;
};

const said = (v: unknown) => (v == null ? "" : String(v));
// a change: plain values by their words (12 and "12", none and ""), an object (a person, a tag list) by itself
const plain = (v: unknown) => v == null || typeof v !== "object";
/** Whether two values stand for the same in a cell. */
export const sameValue = (x: unknown, y: unknown) => Object.is(x, y) || (plain(x) && plain(y) && said(x) === said(y));

/** The sheet's actions, as cellsEngine gives them. */
export type CellsEngine = ReturnType<typeof cellsEngine>;

/** The sheet's actions over what it is handed: each change is one call to the host, said once it lands. */
export function cellsEngine(c: CellsCore) {
  const { rows, columns, L, held } = c;
  const last: Pt = [rows.length - 1, columns.length - 1];
  const at = ([r, col]: Pt): CellAt => ({ row: rows[r] as string, column: columns[col] as string });
  const pt = (x?: CellAt | null): Pt | null => {
    const p: Pt = [rows.indexOf(x?.row as string), columns.indexOf(x?.column as string)];
    return p[0] < 0 || p[1] < 0 ? null : p;
  };
  const id = (p: Pt) => `${rows[p[0]]}\n${columns[p[1]]}`;
  // the editor and the refusal at their place on this draw; a row (or a column) gone has neither
  const place = <T extends CellAt>(x: T | null) => {
    const p = pt(x);
    return x && p ? { ...x, p } : null;
  };
  const edit = place(c.edit);
  const why = place(c.why);
  const a = pt(c.range?.from);
  const b = pt(c.range?.to) ?? a;
  const box = a && b && spanOf(a, b);
  const value = (p: Pt) => (id(p) in held ? held[id(p)] : c.read(at(p).row, at(p).column));
  const words = (p: Pt) => (c.text ?? said)(value(p), at(p).row, at(p).column);
  const parse = (t: string, p: Pt) => (c.parse ? c.parse(t, at(p).row, at(p).column) : t);
  const ro = (p: Pt) => (typeof c.readOnly === "function" ? c.readOnly(at(p).row, at(p).column) : !!c.readOnly);
  const { kept } = c;
  const seek = (p: Pt, show = p) => {
    kept.want = [p, show];
  };
  const pick = (from: Pt, to = from) => {
    seek(from, to);
    c.pick({ from: at(from), to: at(to) });
  };
  const tell = (w: string, n = 0) =>
    c.tell(w.replace("{cells}", L.cells[n === 1 ? "one" : "other"].replace("{n}", `${n}`)));
  const hold = (go: CellChange[], on: boolean) =>
    c.setHeld((was) => {
      const next = { ...was };
      for (const x of go) {
        const k = `${x.row}\n${x.column}`;
        if (on) next[k] = x.to;
        // a later change to the same cell, still out, keeps its own value shown
        else if (Object.is(next[k], x.to)) delete next[k];
      }
      return next;
    });
  // why the sheet itself refuses a value for a cell
  const bars = (p: Pt, to: unknown) => (ro(p) ? (c.reason ?? L.readOnly) : c.check?.(to, at(p).row, at(p).column));
  const keep = (to: CellChange[][], go: CellChange[]) => {
    const deep = c.history ?? 20;
    if (deep > 0 && to.push(go) > deep) to.shift();
  };
  // one call for the lot; a refused value keeps its cell and says why, the first reason shown
  // a new change empties the redo list; an undo or a redo (`back`) hears its answer: what landed, or nothing
  const change = (list: [Pt, unknown][], done: string, back?: (went?: CellChange[]) => void) => {
    let no: Why = null;
    const go: CellChange[] = [];
    for (const [p, to] of list) {
      const reason = bars(p, to);
      if (reason) no ??= { ...at(p), reason };
      else if (!sameValue(value(p), to) || c.no?.(p)) go.push({ ...at(p), from: value(p), to });
    }
    c.setWhy(no);
    if (no) tell(no.reason);
    if (!go.length || !c.onCellsChange) return !no;
    const refused = (error: unknown) => {
      back?.();
      hold(go, false);
      tell(`${L.failed} ${reasonOf(error)}`.trim());
      c.onActionError?.(error);
    };
    hold(go, true);
    if (back) kept.out = go;
    settle(
      () => c.onCellsChange?.(go),
      (answer) => {
        if (answer === false) return refused(answer);
        hold(go, false);
        if (back) back(go);
        else {
          kept.next.length = 0;
          keep(kept.past, go);
        }
        if (done) tell(done, go.length);
      },
      refused,
    );
    return !no;
  };
  const start = (p: Pt, typed?: string) => {
    if (ro(p)) return change([[p, null]], "");
    kept.open = true;
    c.setEdit({ ...at(p), text: typed ?? words(p) });
    c.setWhy(null);
    seek(p);
  };
  /** Takes the editor's value; with `move`, a refusal keeps it open, else it moves on by `move`. */
  const close = (to: unknown, move?: Pt) => {
    if (!edit || !kept.open) return;
    if (!change([[edit.p, to]], "") && move) return;
    kept.open = false;
    c.setEdit(null);
    if (move) pick(within([edit.p[0] + move[0], edit.p[1] + move[1]], last));
  };
  /** Closes where the focus is, moving it nowhere (a press on another cell): with a value it takes it, else puts the
   *  cell back. True when an open editor closed; an editor already closed (committed, or left) puts nothing back. */
  const leave = (to?: unknown): unknown => {
    if (to !== undefined) return close(to);
    if (!kept.open) return false;
    kept.open = false;
    c.setEdit(null);
    c.setWhy(null);
    return true;
  };
  /** The edited cell's row (or column) is gone from the sheet: the editor closes, its words dropped (nothing is
   *  written to the record now in its place), and says the cell is back. Run after each draw. */
  const lost = () => {
    if (!c.edit || edit) return;
    kept.open = false;
    c.setEdit(null);
    c.tell(L.failed);
  };
  /** Puts the cell back and focuses it. */
  const cancel = () => {
    if (leave() && edit) seek(edit.p);
  };
  const fill = (end?: number) => {
    if (!box) return;
    const f = fillDown(box, end);
    change(
      f.cells.map(([p, from]) => [p, (c.shown ?? value)(from)]),
      L.filled,
    );
    if (end !== undefined) pick(f.box[0], f.box[1]);
  };
  // a change put back: its cells to what they were, the reverse landing on `to`. One at a time, and it leaves its list
  // only once the host has said yes. What can't go back now (its row is not in the sheet, the sheet refuses the value)
  // stays in the list, and the newest change that can goes first; with none, the newest one here says why
  const replay = (from: CellChange[][], done: string, to: CellChange[][]) => {
    if (kept.out) return;
    const can = (x: CellChange) => {
      const p = pt(x);
      return !!p && !sameValue(value(p), x.from) && !bars(p, x.from);
    };
    const newest = [...from].reverse();
    const step = newest.find((s) => s.some(can)) ?? newest.find((s) => s.some(pt));
    if (!step) return;
    const rest = step.filter((x) => !can(x));
    kept.rest = rest;
    change(
      step.flatMap((x) => {
        const p = pt(x);
        return p ? [[p, x.from]] : [];
      }),
      done,
      (went) => {
        kept.out = false;
        if (!went) return;
        const i = from.indexOf(step);
        if (i >= 0) from.splice(i, 1, ...(rest.length ? [rest] : []));
        keep(to, went);
      },
    );
  };
  const undo = () => replay(kept.past, L.undone, kept.next);
  const redo = () => replay(kept.next, L.redone, kept.past);
  const clear = (done = L.cleared) =>
    box &&
    change(
      cellsIn(box).map((p) => [p, parse("", p)]),
      done,
    );
  return {
    a,
    /** The open editor and the refused cell, each with its place on this draw (null when its row is gone). */
    edit,
    why,
    at,
    pt,
    value,
    words,
    parse,
    readOnly: ro,
    /** A cell's state: in a picked range of more than one cell (or under a fill dragged to row `fillTo`); the
     *  range's end corner (the fill handle's); waiting on the host; refused, with why. */
    mark(p: Pt, fillTo: number) {
      return {
        picked:
          !!box &&
          // a fill from one cell marks the cells under it, not the cell
          (!samePt(...box) || p[0] > box[1][0]) &&
          inBox(p, [box[0], [Math.max(box[1][0], fillTo), box[1][1]]]),
        corner: samePt(box?.[1], p) && !ro(p),
        busy: id(p) in held,
        refused: samePt(why?.p, p) ? why?.reason : undefined,
      };
    },
    /** A press on a cell (Shift keeps the active cell), and a drag over one: the range's far end, or with
     *  `filling` the row a fill reaches (returned). */
    press: (p: Pt, shift?: boolean) => pick(shift && a ? a : p, p),
    over(p: Pt, filling: boolean) {
      if (filling) return box ? Math.max(box[1][0], p[0]) : -1;
      if (a && !samePt(b, p)) pick(a, p);
      return -1;
    },
    start,
    close,
    cancel,
    leave,
    lost,
    fill,
    undo,
    redo,
    clear,
    /** Values into cells, as one change; `done` is said once they are saved. */
    send: change,
    /** A key: true when the sheet took it. `mine` is true when it was pressed in the sheet's own editor. */
    key(e: CellKeyLike & { defaultPrevented?: boolean }, mine: boolean, page: number, rtl: boolean) {
      // the sheet's handler has already let a composing key by (composing, core/input)
      const { key: k } = e;
      if (edit) {
        const s = e.shiftKey ? -1 : 1;
        // its own input commits on Enter (down; Shift up) and Tab (on; Shift back); any editor's Esc puts it back
        if (k === "Escape" && !e.defaultPrevented) cancel();
        else if (mine && (k === "Enter" || k === "Tab")) close(parse(edit.text, edit.p), k === "Tab" ? [0, s] : [s, 0]);
        else return false;
        return true;
      }
      // nothing picked: the keys start from the first cell, where Tab lands (a key reaches a cell only)
      const on: Pt = a ?? [0, 0];
      const plan = cellKey(e, on, b ?? on, last, page, rtl);
      if (!plan) return false;
      if (plan === "edit") {
        if (e.shiftKey && k === "Enter" && c.onRowOpen) c.onRowOpen(at(on).row);
        else start(on);
      } else if (typeof plan === "string") ({ clear, undo, redo, fill })[plan]();
      else if ("typed" in plan) start(on, plan.typed);
      else {
        pick(plan.from, plan.to);
        if (!samePt(plan.from, plan.to)) tell(L.picked, countOf(spanOf(plan.from, plan.to)));
      }
      return true;
    },
    /** The range as tab-separated text (cut clears it), or null while editing or with nothing picked. */
    copy(cut?: boolean) {
      if (edit || !box) return null;
      const text = cellsText(box, words);
      if (cut) clear(L.cut);
      else tell(L.copied, countOf(box));
      return text;
    },
    /** Tab-separated text into the range; false while editing, with nothing picked or no words. */
    paste(text: string) {
      // an empty clipboard, or one with no words (an image, a file), clears nothing
      if (edit || !box || !text) return false;
      const p = pasteAt(cellsFrom(text), box, last);
      change(
        p.cells.map(([q, t]) => [q, parse(t, q)]),
        L.pasted,
      );
      pick(p.box[0], p.box[1]);
      return true;
    },
  };
}
