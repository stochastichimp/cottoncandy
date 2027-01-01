"use client";
// @mu-release 1.0.0

/* ══ Column tools ══════════════════════════════════════════
   What a person does to a table's columns, beside the sort. ColumnMenu is a 24 ⋯ key for a header (a SortHeader's
   `aside`, or after a TableHeader's words): sort either way or clear it, pin the column to the table's start, hide it;
   columnRows is the same rows for a menu of your own (a header's right-click, through the core area menu).
   ColumnPicker is a 28 "Columns" key for the table's bar: each column a check, and the last one shown can't go.
   useStuckColumns keeps a table's first columns in view while it scrolls sideways: it reads the header's widths and
   sets each pinned cell's start (--mu-stick-at), header and body, rows drawn later too; flipped under dir="rtl".

   <SortHeader aside={<ColumnMenu column="Agent" direction={dir} onSort={setDir} onHide={hide} />}>Agent</SortHeader>
   <ColumnPicker columns={[{ id: "agent", label: "Agent" }]} hidden={hidden} onHiddenChange={setHidden} /> */

import "../tokens.css";
import "./column-tools.css";
import {
  forwardRef,
  type PointerEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import { Icon } from "../icon/Icon";
import { Columns3, Ellipsis, Pin } from "../icon/icons";
import { Key } from "../key/Key";
import { useWords } from "../language";
import { Menu, MenuCheckboxItem, MenuItem, MenuSeparator } from "../menu/Menu";

/** What the tools say ({column} is the column's name). Pass your own through `labels`. */
type ColumnToolsWords = {
  more: string;
  ascending: string;
  descending: string;
  unsort: string;
  pin: string;
  unpin: string;
  hide: string;
  columns: string;
  lastShown: string;
  pinned: string;
  showAll: string;
};
export const COLUMN_TOOLS_LABELS: ColumnToolsWords = {
  more: "{column} options",
  ascending: "Sort ascending",
  descending: "Sort descending",
  unsort: "Clear the sort",
  pin: "Pin to the start",
  unpin: "Unpin",
  hide: "Hide column",
  columns: "Columns",
  lastShown: "One column stays",
  pinned: "Pinned",
  showAll: "Show all columns",
};

export type ColumnToolsLabels = { [K in keyof typeof COLUMN_TOOLS_LABELS]?: string };

type Direction = "ascending" | "descending";

export type ColumnMenuProps = {
  /** The column's name, in the key's ("Agent options"). */
  column: string;
  /** The column's order now; left out, it isn't sorted. */
  direction?: Direction | null;
  /** Sorts by it (null clears); left out, no sort rows. */
  onSort?: (direction: Direction | null) => void;
  /** It is pinned to the table's start. */
  pinned?: boolean;
  /** Pins or unpins it; left out, no pin row. */
  onPin?: (pinned: boolean) => void;
  /** Hides it; left out (the last column shown), no hide row. */
  onHide?: () => void;
  /** Shows every hidden column again: a row at the menu's foot. Pass it only while a column is hidden. */
  onShowAll?: () => void;
  /** A figures' column, whose key stands before its name: the menu opens over its own column. */
  numeric?: boolean;
  labels?: ColumnToolsLabels;
};

const fill = (s: string, column: string) => s.replace("{column}", column);
// a press on a key in a header never reaches the header's own (a column carried by its header)
const keep = (e: PointerEvent) => e.stopPropagation();

/** The ⋯ menu's rows (sort, pin, hide, show all), for a menu of your own: a header's right-click or Shift+F10 (the
 *  core area menu). Nothing to do, and it gives nothing. */
export function columnRows({
  direction,
  onSort,
  pinned,
  onPin,
  onHide,
  onShowAll,
  labels,
}: Omit<ColumnMenuProps, "column" | "numeric">) {
  if (!onSort && !onPin && !onHide && !onShowAll) return null;
  return (
    <ColumnRows
      direction={direction}
      onSort={onSort}
      pinned={pinned}
      onPin={onPin}
      onHide={onHide}
      onShowAll={onShowAll}
      labels={labels}
    />
  );
}

/* the rows themselves, a component so they read their words (columnRows is called in a host's menu callback) */
function ColumnRows({
  direction,
  onSort,
  pinned,
  onPin,
  onHide,
  onShowAll,
  labels,
}: Omit<ColumnMenuProps, "column" | "numeric">) {
  const L = useWords("core-column-tools", COLUMN_TOOLS_LABELS, labels);
  return (
    <>
      {onSort && (
        <>
          <MenuItem selected={direction === "ascending"} onClick={() => onSort("ascending")}>
            {L.ascending}
          </MenuItem>
          <MenuItem selected={direction === "descending"} onClick={() => onSort("descending")}>
            {L.descending}
          </MenuItem>
          {direction && <MenuItem onClick={() => onSort(null)}>{L.unsort}</MenuItem>}
        </>
      )}
      {onSort && (onPin || onHide) && <MenuSeparator />}
      {onPin && <MenuItem onClick={() => onPin(!pinned)}>{pinned ? L.unpin : L.pin}</MenuItem>}
      {onHide && <MenuItem onClick={onHide}>{L.hide}</MenuItem>}
      {onShowAll && (
        <>
          {(onSort || onPin || onHide) && <MenuSeparator />}
          <MenuItem onClick={onShowAll}>{L.showAll}</MenuItem>
        </>
      )}
    </>
  );
}

/** A header's ⋯ key and its menu: sort, pin, hide, show all. Nothing to do, and it draws nothing. The ref is the key. */
export const ColumnMenu = forwardRef<HTMLButtonElement, ColumnMenuProps>(function ColumnMenu(
  { column, numeric, ...p },
  ref,
) {
  const L = useWords("core-column-tools", COLUMN_TOOLS_LABELS, p.labels);
  const rows = columnRows(p);
  // it closes as it was: what a press changed (an order, its tick) shows when it is opened again
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState<ReactNode>(rows);
  if (!rows) return null;
  const name = fill(L.more, column);
  return (
    <Menu
      align={numeric ? "start" : "end"}
      open={open}
      onOpenChange={(now) => {
        if (!now) setLast(rows);
        setOpen(now);
      }}
      aria-label={name}
      trigger={
        <Key
          ref={ref}
          size={24}
          intent="ghost"
          icon={<Icon icon={Ellipsis} size={14} />}
          label={name}
          data-slot="column-menu"
          data-mu-system="core"
          onPointerDown={keep}
        />
      }
    >
      {open ? rows : last}
    </Menu>
  );
});

/** A pinned column's 12 pin, after its header's words and level with their capitals' middle. Its word ("Pinned") joins
 *  the header's name, unless the header (`header`, its words) says so already: then it is for the eye alone. */
export function PinMark({ header, labels }: { header?: ReactNode; labels?: ColumnToolsLabels }) {
  const word = useWords("core-column-tools", COLUMN_TOOLS_LABELS, labels).pinned;
  const said = typeof header === "string" && header.toLowerCase().includes(word.toLowerCase());
  return <Icon icon={Pin} size={12} label={said ? undefined : word} data-slot="pin-mark" />;
}

export type ColumnPickerProps = {
  /** Every column the person may show or hide, in the table's order. */
  columns: readonly { id: string; label: string }[];
  /** The ids hidden now. */
  hidden: readonly string[];
  onHiddenChange: (hidden: string[]) => void;
  labels?: ColumnToolsLabels;
};

/** A "Columns" key: each column a check that shows or hides it; the last one shown stays (its reason says so). The
 *  ref is the key. */
export const ColumnPicker = forwardRef<HTMLButtonElement, ColumnPickerProps>(function ColumnPicker(
  { columns = [], hidden = [], onHiddenChange, labels },
  ref,
) {
  const L = useWords("core-column-tools", COLUMN_TOOLS_LABELS, labels);
  const shown = columns.filter((c) => !hidden.includes(c.id)).length;
  return (
    <Menu
      align="end"
      aria-label={L.columns}
      trigger={
        <Key
          ref={ref}
          size={28}
          intent="ghost"
          icon={<Icon icon={Columns3} size={14} />}
          data-slot="column-picker"
          data-mu-system="core"
        >
          {L.columns}
        </Key>
      }
    >
      {columns.map((c) => {
        const on = !hidden.includes(c.id);
        const last = on && shown === 1;
        return (
          <MenuCheckboxItem
            key={c.id}
            checked={on}
            disabled={last}
            reason={last ? L.lastShown : undefined}
            closeOnClick={false}
            onCheckedChange={(v) => onHiddenChange(v ? hidden.filter((h) => h !== c.id) : [...hidden, c.id])}
          >
            {c.label}
          </MenuCheckboxItem>
        );
      })}
    </Menu>
  );
});

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** How many of a table's last columns hold at its end: what it stands in says so (data-stick-end). */
const endsOf = (t: HTMLElement) => Number(t.closest<HTMLElement>("[data-stick-end]")?.dataset.stickEnd ?? 0);

/** Keeps a table's first `count` columns in view while it scrolls sideways (0: none), and its last ones where an
 *  element round it says how many (data-stick-end). Each pinned cell, header and body, gets data-stuck ("last" or
 *  "end-last" on the innermost, which draws the edge) and --mu-stick-at, the widths of the header cells between it and
 *  its side. Read after every draw and on every resize, so rows a window draws later are pinned too. */
function stick(t: HTMLTableElement | null, count: number) {
  if (!t) return;
  const widths = [...(t.tHead?.rows[0]?.cells ?? [])].map((h) => h.getBoundingClientRect().width);
  const n = widths.length;
  const ends = n - endsOf(t);
  const at = widths.map((_, i) =>
    (i < count ? widths.slice(0, i) : i < ends ? [] : widths.slice(i + 1)).reduce((x, w) => x + w, 0),
  );
  const edge = (i: number) =>
    i < count ? (i === count - 1 ? "last" : "") : i < ends ? undefined : i === ends ? "end-last" : "end";
  for (const row of t.rows)
    for (const [i, c] of [...row.cells].entries()) {
      const to = c.colSpan === 1 ? edge(i) : undefined;
      if (to !== undefined) {
        if (c.dataset.stuck !== to) c.dataset.stuck = to;
        c.style.setProperty("--mu-stick-at", `${at[i]}px`);
      } else if (c.dataset.stuck !== undefined) {
        delete c.dataset.stuck;
        c.style.removeProperty("--mu-stick-at");
      }
    }
  reaches.delete(t);
  give(t);
  hide(t);
}
/* as much as a column gives up so the next one shows whole */
const GIVES = 40;
/* what a column has over its longest words, whole or cut; a long table draws other rows as it is read, so its columns
   stand still and give nothing */
function spares(t: HTMLTableElement, at: number, rtl: boolean) {
  if (t.querySelector(".mu-table-gap")) return Number.NEGATIVE_INFINITY;
  let least = Number.POSITIVE_INFINITY;
  const words = document.createRange();
  for (const { cells } of t.tBodies[0]?.rows ?? []) {
    const cell = cells[at];
    if (!cell || cell.colSpan > 1) continue;
    const b = cell.getBoundingClientRect();
    const walk = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      words.selectNodeContents(walk.currentNode);
      const w = words.getBoundingClientRect();
      if (w.width) least = Math.min(least, rtl ? w.left - b.left : b.right - w.right);
    }
  }
  return least - parseFloat(getComputedStyle(t.tHead?.rows[0]?.cells[at] as Element).paddingInlineEnd);
}
/** A column of short words that lacks a little beside the ones held at the end gets it from a column that can spare it:
 *  one whose width takes --mu-stick-give off (the advanced table's first), and none of its words is cut for it. Read as
 *  the table stands unscrolled. */
function give(t: HTMLTableElement) {
  const cells = [...(t.tHead?.rows[0]?.cells ?? [])];
  const from = cells.findIndex((c) => c.style.width.includes("--mu-stick-give"));
  const held = cells.find((c) => c.dataset.stuck === "end-last")?.getBoundingClientRect();
  const view = t.closest('[data-slot="scroll-area-view"]');
  if (from < 0 || !held || !view) return;
  const rtl = getComputedStyle(t).direction === "rtl";
  const was = Number.parseFloat(t.style.getPropertyValue("--mu-stick-give")) || 0;
  const over = view.scrollWidth - view.clientWidth + was;
  let gives = 0;
  for (const [i, c] of cells.entries()) {
    if (i <= from || c.dataset.stuck !== undefined) continue;
    const b = c.getBoundingClientRect();
    const shows = (rtl ? b.right - held.right : held.left - b.left) - Math.abs(view.scrollLeft) - was;
    if (shows <= 0 || b.width - shows <= 1) continue;
    const needs = reachOf(t, i, rtl);
    // its words and the cell's own room after them
    const lacks = Math.ceil(needs + parseFloat(getComputedStyle(c).paddingInlineEnd) - shows);
    if (needs <= SHORT && lacks > 0 && lacks <= GIVES && lacks < over) gives = lacks;
  }
  if (gives && spares(t, from, rtl) + was < gives) gives = 0;
  if (gives !== was) t.style.setProperty("--mu-stick-give", `${gives}px`);
}
/* what a column has to show beside the ones held at the end, or it shows nothing there; one of short words (a day, a
   figure, a state) shows them whole or not at all: "Feb 2" is another day than "Feb 25" */
const LEAST = 40;
const SHORT = 160;
/* how far a column's widest words reach from its start, read once a layout */
const reaches = new WeakMap<HTMLTableElement, Map<number, number>>();
function reachOf(t: HTMLTableElement, at: number, rtl: boolean) {
  const read = reaches.get(t) ?? new Map<number, number>();
  reaches.set(t, read);
  let most = read.get(at);
  if (most !== undefined) return most;
  most = 0;
  const words = document.createRange();
  const count = t.tHead?.rows[0]?.cells.length;
  for (const { cells } of t.rows) {
    const cell = cells[at];
    if (!cell || cells.length !== count) continue;
    const b = cell.getBoundingClientRect();
    const end = b.width - parseFloat(getComputedStyle(cell).paddingInlineEnd);
    const said = cell.querySelector(".mu-cells-words, .mu-sort") ?? cell;
    words.selectNodeContents(said);
    // a head's arrow is no word
    if (said.matches(".mu-sort") && said.lastElementChild) words.setEndBefore(said.lastElementChild);
    const w = words.getBoundingClientRect();
    // figures stand at the end: theirs reach all the way
    const to = "numeric" in cell.dataset ? end : w.width && (rtl ? b.right - w.left : w.right - b.left);
    most = Math.max(most, Math.min(end, to));
  }
  read.set(at, most);
  return most;
}
/** A column that the held ones cut shows nothing where that leaves a sliver of it, or a part of its short words: cut
 *  letters read as a fault. How much, said on the table (--mu-stick-hide): the held cells' face reaches that much
 *  further over it. */
function hide(t: HTMLTableElement) {
  const cells = [...(t.tHead?.rows[0]?.cells ?? [])];
  const held = cells.find((c) => c.dataset.stuck === "end-last")?.getBoundingClientRect();
  if (!held) return;
  const rtl = getComputedStyle(t).direction === "rtl";
  let by = 0;
  for (const [i, c] of cells.entries()) {
    if (c.dataset.stuck !== undefined) continue;
    const b = c.getBoundingClientRect();
    const shows = rtl ? b.right - held.right : held.left - b.left;
    if (shows <= 0 || b.width - shows <= 1) continue;
    const needs = shows < SHORT ? reachOf(t, i, rtl) : 0;
    if (shows < LEAST || (needs <= SHORT && shows < needs)) by = Math.ceil(shows);
  }
  t.toggleAttribute("data-stick-hides", by > 0);
  if (t.style.getPropertyValue("--mu-stick-hide") !== `${by}px`) t.style.setProperty("--mu-stick-hide", `${by}px`);
}
/** What takes the focus under the pinned columns is brought out beside them, with 4 for its ring: the browser scrolls
 *  only to what its box hides, and a pinned cell over it is no edge of that. */
function clear(e: FocusEvent) {
  const el = e.target as HTMLElement;
  const cell = el.closest<HTMLElement>("th, td");
  const view = el.closest<HTMLElement>('[data-slot="scroll-area-view"]') ?? el.closest("table")?.parentElement;
  if (!cell || !view || cell.dataset.stuck !== undefined) return;
  const box = (edge: string) => cell.parentElement?.querySelector(`[data-stuck="${edge}"]`)?.getBoundingClientRect();
  const sides = [box("last"), box("end-last")];
  // read right to left, the columns held at the start stand on the right
  if (getComputedStyle(view).direction === "rtl") sides.reverse();
  const [left, right] = sides;
  const at = el.getBoundingClientRect();
  // laid over the header from a cell of its own (the keys for the picked rows): nothing held covers it
  const own = cell.getBoundingClientRect();
  if (at.left >= own.right || at.right <= own.left) return;
  const past = right ? at.right + 4 - right.left : 0;
  if (past > 0) view.scrollLeft += past;
  const under = left ? left.right + 4 - (at.left - Math.max(past, 0)) : 0;
  if (under > 0) view.scrollLeft -= under;
}
export function useStuckColumns(table: RefObject<HTMLTableElement | null>, count: number) {
  useIso(() => stick(table.current, count));
  useEffect(() => {
    const t = table.current;
    if (!t || (!count && !endsOf(t))) return;
    const view = t.closest('[data-slot="scroll-area-view"]');
    // the table's own size, and how wide the box round it is: a wide table keeps its width in a narrower one
    let wide = "";
    const ro = new ResizeObserver(() => {
      const now = `${t.offsetWidth} ${t.offsetHeight} ${view?.clientWidth}`;
      if (now !== wide) stick(t, count);
      wide = now;
    });
    ro.observe(t);
    if (view) ro.observe(view);
    const slid = () => hide(t);
    view?.addEventListener("scroll", slid, { passive: true });
    t.addEventListener("focusin", clear);
    return () => {
      ro.disconnect();
      view?.removeEventListener("scroll", slid);
      t.removeEventListener("focusin", clear);
    };
  }, [table, count]);
}
