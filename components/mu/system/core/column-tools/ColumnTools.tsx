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
import { forwardRef, type PointerEvent, type ReactNode, type RefObject, useEffect, useLayoutEffect } from "react";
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
}: Omit<ColumnMenuProps, "column">) {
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
function ColumnRows({ direction, onSort, pinned, onPin, onHide, onShowAll, labels }: Omit<ColumnMenuProps, "column">) {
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
export const ColumnMenu = forwardRef<HTMLButtonElement, ColumnMenuProps>(function ColumnMenu({ column, ...p }, ref) {
  const L = useWords("core-column-tools", COLUMN_TOOLS_LABELS, p.labels);
  const rows = columnRows(p);
  if (!rows) return null;
  const name = fill(L.more, column);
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
          data-slot="column-menu"
          data-mu-system="core"
          onPointerDown={keep}
        />
      }
    >
      {rows}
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
    const ro = new ResizeObserver(() => stick(t, count));
    ro.observe(t);
    t.addEventListener("focusin", clear);
    return () => {
      ro.disconnect();
      t.removeEventListener("focusin", clear);
    };
  }, [table, count]);
}
