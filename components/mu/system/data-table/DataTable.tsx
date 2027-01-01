"use client";
// @mu-release 1.0.0

/* ══ Data table ═════════════════════════════════════════════
   Records a person sorts, picks and acts on: runs, keys, members, usage.
   A component, never a data grid. Two things a long or wide table needs
   are yours to turn on: `windowRows` draws only the rows in view (the core
   row window, from 200 rows), and `resizeColumns` puts the core column
   grip on each header's end edge.

   Calm, one look (12 Dec), all from the core table parts: on the core
   card (its own ground, one 1px key-rim ring on its 16 corner, drawn over
   the sticky header, so the header never cuts it), a 40 header at 12/16
   weight 500 in ink-3 that sticks while the body scrolls in the core scroll
   area, its line showing only once the body has scrolled under it; 42 rows
   at 14/20 in tabular figures, ink-2 words and ink-3 quiet ones, row lines
   at 6%; cells 14 each side, the first and last on a 24 gutter; the end
   fades 24 while more lies past it sideways, and a pinned column casts a
   soft shadow only then. Compact: 34 rows under a 32 header. Sorting is
   the core sort header: no arrow at rest, a two-way 12 arrow on hover or
   focus, one arrow on the sorted column that turns over (on --mu-fast)
   when the order flips; each column's first press gives its useful order
   (names A to Z, numbers high to low). Rows a sort re-orders glide on the
   place-change spring (the table body's own). The plate lies under the
   row in the pointer's way; the keyboard's row takes the focus ring
   inside it. Opt in: a 44 title row (`heading`: a name, its quiet count,
   your keys at the end), a 12 pin after a pinned column's name
   (`markPinned`, its "Pinned" in the header's name); your pager goes in `below`.

   Picking: a 16 core checkbox at the start of each row, and one in the
   header that ticks every row, or clears them, with a dash while some are
   picked; a picked row takes a plain wash. Shift with a click ticks the run
   from the last box pressed. Once some are picked the header's column
   names give way, in its own 40, to "{n} selected" in ink, a ghost Clear
   and your bulk keys at its end, so nothing below moves; the count is
   said aloud through the core announcer. Row actions: a ghost key at 28
   with three dots at the row's end opens the core menu (danger last).
   Loading: the core skeleton, the same header over five rows of bones the
   width of what they stand for; it waits 150 before it shows and says
   "{label} loaded" once. Nothing: the core empty row (a line, a hint, one
   key).

   Under 600 wide (its own width: a phone, a side panel) a table is a
   designed list, never a shrunk grid: a bar with Select all and a sort key
   (the core menu: Sort by, then Order), then one two-line row per record
   (its title, the rest as one quiet line, its figure at the end), a 20
   checkbox and the same actions key. */

import "../core/tokens.css";
import "./data-table.css";
import {
  type ComponentProps,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  memo,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type SyntheticEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { Announcer } from "../core/announcer/Announcer";
import { AreaMenu } from "../core/area-menu";
import { Card } from "../core/card/Card";
import { CardHeader } from "../core/card-header/CardHeader";
import { Checkbox } from "../core/checkbox/Checkbox";
import { type ColFilterLabels, ColumnFilter, fieldOf, useColumnRules } from "../core/col-filter";
import { type ColTallyLabels, type Tally, TallyFoot } from "../core/col-tally";
import { ColumnGrip, widthsIn } from "../core/column-grip/ColumnGrip";
import {
  ColumnMenu,
  type ColumnToolsLabels,
  columnRows,
  PinMark,
  useStuckColumns,
} from "../core/column-tools/ColumnTools";
import { ContextMenu } from "../core/context-menu/ContextMenu";
import { applyRule, type FilterField, type FilterGroup, ruleCount } from "../core/filter";
import { useValue } from "../core/float";
import { compareWords, formatNumber, numberFormat, type Plural, plural } from "../core/format";
import { Icon } from "../core/icon/Icon";
import { ArrowDown, ArrowUp, ArrowUpDown, Ellipsis, GripVertical } from "../core/icon/icons";
import { composing, focusBy, keyTaken } from "../core/input";
import { Key } from "../core/key/Key";
import { fill, useWords } from "../core/language";
import { useRoving } from "../core/list/List";
import { useLocale } from "../core/locale";
import { Menu, MenuGroup, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSeparator } from "../core/menu/Menu";
import { useMoveHistory } from "../core/move-history";
import { useReorder } from "../core/reorder";
import { useTableRows } from "../core/row-window/RowWindow";
import { ScrollArea } from "../core/scroll-area/ScrollArea";
import { Bone, Skeleton } from "../core/skeleton/Skeleton";
import type { Pressable } from "../core/states";
import type { TableLaid, TableLines, TableSheet } from "../core/table-lines";
import { type TableMoreLabels, useTableMore } from "../core/table-more";
import {
  type SortDirection,
  SortHeader,
  Table,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from "../core/table-parts/TableParts";
import { useTablePicks } from "../core/table-picks";
import { type TableTreeLabels, useTableTree } from "../core/table-tree";

export type { SortDirection };

export type DataTableColumn<R> = {
  id: string;
  /** The header's words. */
  header: string;
  /** What the cell shows. */
  cell: (row: R) => ReactNode;
  /** A 24 mark before the cell's words (a customer's tile: the core plate with a `name`). In the narrow list the title's
   * stands at the row's start, centred on its lines. */
  lead?: (row: R) => ReactNode;
  /** The value it sorts by: the column sorts here, in the browser. */
  sortBy?: (row: R) => string | number;
  /** It sorts, but your server does it (onSortChange): no local sort. */
  sortable?: boolean;
  /** The first press's order: ascending (A to Z), or descending for a numeric column by default. */
  first?: SortDirection;
  /** Figures: right-aligned, its header too. */
  numeric?: boolean;
  /** Its width (any CSS length); left out, the table shares the room. */
  width?: string;
  /** Short words that never break (a time, a status); figures never break. */
  nowrap?: boolean;
  /** A supporting column (a date, an id): ink-3, lit to ink-2 on the row under the pointer or the keyboard. */
  quiet?: boolean;
  /** Its cells lead with a 14 mark or glyph before their words (a status, a trigger): the header's words start on the
   * cells' words, past the mark. */
  marked?: boolean;
  /** In the narrow list: the row's title, a part of its quiet line, its figure at the end, a line of its own under all of
   * them, the row's whole width between its insets and never cut (a meter), or left out ("hidden"). Not given, the
   * first column is the title, the first numeric one the end, the rest the line. */
  phone?: "title" | "detail" | "end" | "under" | "hidden";
  /** A total in the foot row (the core column tally): "sum" adds its `sortBy` figures, "count" counts the rows
   * that hold one. Over the rows past the rules (the top rows, with subRows); wide only. */
  tally?: Tally;
  /** The total's words (a currency, a unit); left out, the figure in the table's locale. */
  tallyText?: (n: number) => string;
  /** A filter key in its header (the core column filter): the column's rule, with its field locked, in a popover. The
   * field is the one of `fields` it names (true: the column's id), else one made from the column, read by `sortBy`. */
  filter?: true | string;
};

export type DataTableSort = { column: string; direction: SortDirection };

/** What the picked rows are: rows of this page, or every row that matches (the person pressed "Select all {total}"). */
export type DataTableScope = "page" | "every";

/** A row's action: the system's pressable (`disabled`, and the `reason` it is off, drawn at the row's end). */
export type DataTableAction = Pressable & {
  id: string;
  label: string;
  /** A 16 glyph before the words. */
  icon?: ReactNode;
  /** Red words, after a thin line at the end of the menu. */
  danger?: boolean;
  /** A thin line stands between two groups: give the actions that belong together one word ("money"). */
  group?: string;
  onSelect: () => void;
};

export type DataTableEmpty = {
  title: ReactNode;
  hint?: ReactNode;
  action?: { label: string; onAction: () => unknown };
};

/** `heading`: the 44 row first in the card. */
export type DataTableHeading = {
  /** What the records are ("Customers"), medium, in ink. */
  name: ReactNode;
  /** Every record's count, quiet beside the name, in the table's locale. */
  count?: number;
  /** Your keys at the row's end (a search, a filter): ghost keys at 28, their glyphs on the 24 gutter. */
  tools?: ReactNode;
  /** The name is the card's title, a heading at this level; the card round it becomes a region named by it. */
  level?: 2 | 3 | 4 | 5 | 6;
};

/** A row that stands for the records under it (`groupOf`). */
export type DataTableGroup = {
  name: ReactNode;
  ids: readonly string[];
  /** In the narrow list, where its figure shares the title's line: the name alone, and quiet words (how many) that begin
   * the line under it. Left out, `name` is the title. */
  title?: ReactNode;
  note?: ReactNode;
};

export type DataTableLabels = {
  /** The header menus' words (columnMenu): the core column tools' own, each one yours to replace. */
  column?: ColumnToolsLabels;
  /** The foot row's words (a column's tally): the core column tally's own. */
  tally?: ColTallyLabels;
  /** A column's filter key and its popover (column.filter): the core column filter's own. */
  filter?: ColFilterLabels;
  /** The list's foot (listRows): the core table more's own. */
  more?: TableMoreLabels;
  /** The fold key (subRows): the core table tree's own. */
  tree?: TableTreeLabels;
  /** The header's box (and the list's): every row. */
  selectAll: string;
  /** {n}: how many are picked, in the header (the list's bar on a phone) and said aloud. */
  selected: string;
  /** {count}: how many rows, at the start of the narrow list's bar where none can be picked; your own noun ("14
   *  invoices"). */
  rows: Plural;
  /** Said aloud once the last pick is cleared. */
  none: string;
  /** The key that clears every pick. */
  clear: string;
  /** {n} and {total}: the count once some are picked and there are more rows than this page (`total`). */
  selectedOf: string;
  /** {total}: picks every row, past this page. */
  selectEvery: string;
  /** There are no rows, and `empty` says nothing of its own. */
  empty: string;
  /** No row matches what the person filtered by (`filtered`). */
  noMatch: string;
  /** The load failed (`failed`). */
  failed: string;
  retry: string;
  /** {row}: a row's box. */
  selectRow: string;
  /** {row}: a row's actions key. */
  actions: string;
  /** The actions column's header, for a screen reader. */
  actionsHeader: string;
  /** The narrow list's sort key: {column} and {direction}. */
  sortKey: string;
  sortBy: string;
  order: string;
  ascending: string;
  descending: string;
  /** {row}: a row's grip. */
  moveRow: string;
  /** Said after a row or a column moves: {name}, {at}, {count}. */
  moved: string;
  /** The key that sets a sorted table back to its own order (rows that move). */
  unsort: string;
  /** {label}: said once when the rows land after a load. */
  loaded: string;
  /** What a row that opens does (`onOpen`), read after its words. */
  opens: string;
  /** With `history`: said before a move taken back or made again ({move}: the `moved` line). "Undone. {move}" and
   *  "Redone. {move}" when left out. */
  undone?: string;
  redone?: string;
};
export const DATA_TABLE_LABELS: DataTableLabels = {
  selectAll: "Select all",
  selected: "{n} selected",
  rows: { one: "{count} row", other: "{count} rows" },
  none: "None selected",
  empty: "Nothing here yet",
  clear: "Clear",
  selectedOf: "{n} of {total} selected",
  selectEvery: "Select all {total}",
  noMatch: "No rows match",
  failed: "Couldn't load the rows",
  retry: "Retry",
  selectRow: "Select {row}",
  actions: "Actions for {row}",
  actionsHeader: "Actions",
  sortKey: "Sort by {column}, {direction}",
  sortBy: "Sort by",
  order: "Order",
  ascending: "Ascending",
  descending: "Descending",
  moveRow: "Move {row}",
  moved: "{name}, {at} of {count}",
  unsort: "Back to your own order",
  loaded: "{label} loaded",
  opens: "Opens the record",
};

export type DataTableProps<R> = Omit<ComponentProps<"div">, "ref" | "children" | "defaultValue"> & {
  /** What the table is, for a screen reader ("Runs"); its loaded line says it too. */
  label: string;
  rows: readonly R[];
  columns: readonly DataTableColumn<R>[];
  /** Each row's id: its key, and what the picking holds. */
  rowKey: (row: R) => string;
  /** Each row's name for a screen reader ("Select Weekly digest"); left out, its id. */
  rowLabel?: (row: R) => string;
  /** The order (controlled, with onSortChange); null is the rows as given (or as moved). */
  sort?: DataTableSort | null;
  defaultSort?: DataTableSort | null;
  /** A new order; null when the person sets a sorted table back to its own order. */
  onSortChange?: (sort: DataTableSort | null) => void;
  /** More than one order, first to last (controlled, with onSortsChange); given any of the three, Shift with a press on a
   * header adds its column after the others, or turns it over where it is, and a plain press sorts by that one alone.
   * `onSortChange` still hears the first. */
  sorts?: readonly DataTableSort[];
  defaultSorts?: readonly DataTableSort[];
  onSortsChange?: (sorts: DataTableSort[]) => void;
  /** Filters the rows here, in the browser, by `fields` (the core filter's group): the rows that pass are shown, and
   * with whole rules and none left it says "No rows match". */
  rules?: FilterGroup;
  /** What `rules` reads: each field's id, words, kind and where the row holds it (core/filter). */
  fields?: readonly FilterField<R>[];
  /** Called with the group as a column's filter key changes it; left out of `rules`, the table holds the group itself.
   * Hand it to your filter bar too, so the two stay one. */
  onRulesChange?: (rules: FilterGroup) => void;
  /** The rows were filtered before they came (by your server, or by a part that draws this table): the headers show
   * `rules` and change them, and no row is filtered here again. */
  served?: boolean;
  /** Rows can be picked: a box at each row's start and one in the header. */
  selectable?: boolean;
  /** The picked rows' ids (controlled, with onSelectedChange). */
  selected?: readonly string[];
  defaultSelected?: readonly string[];
  onSelectedChange?: (ids: string[]) => void;
  /** What can be done to the picked rows: keys (size 28) beside the count once some are picked. `ids` are the picked
   * rows of this page and `scope` "page"; once the person has picked everything that matches, `scope` is "every" and
   * `ids` is all you hold in `selected`: a server that holds the rest acts on its own query. */
  bulk?: (ids: string[], scope: DataTableScope) => ReactNode;
  /** Every row's count when these are one page of more (your pager's total): the count says "of {total}". */
  total?: number;
  /** Picks every row past this page: offered once this whole page is picked. Put their ids in `selected` where you have
   * them. It counts once your answer is in (a promise is waited for; a refusal is said and leaves this page's rows picked),
   * and ends when a row is cleared or `query` changes. */
  onSelectEvery?: () => unknown;
  /** What these rows were asked for, as one string (your search and filters): another one ends "Select all {total}", so
   * rows of an older filter are never acted on. Give it with `onSelectEvery`; left out, any other page ends it too. */
  query?: string;
  /** A press on a row (not on its box or its actions), or Enter on it: open the record. */
  onOpen?: (row: R) => void;
  /** A row's menu: what can be done to it. */
  actions?: (row: R) => readonly DataTableAction[];
  /** The row's `actions` open at the row too: a right-click, a long press, or Shift+F10 or the Menu key on it. */
  rowMenu?: boolean;
  /** The row that is open beside the table, or pointed at from outside it, by its key: it is drawn as a picked one
   * (`selectable`, its box stays as it is). */
  current?: string;
  /** The rows take one Tab stop: ↑ ↓ (or J K) go row to row, Home End Page Up Page Down further. The row in hand's own
   * controls are the Tab stops after it; Space or X picks it (`selectable`, Shift for the run), Enter opens it
   * (`onOpen`). */
  rowKeys?: boolean;
  /** The rows are on their way: the skeleton. */
  loading?: boolean;
  /** What it says when there are no rows. */
  empty?: DataTableEmpty;
  /** The rows were filtered: with none left it says "No rows match", never the empty words; give words and a key of your
   * own as `empty` takes them ("Clear the search"). */
  filtered?: boolean | Partial<DataTableEmpty>;
  /** The load failed: the header stays, the body says so. */
  failed?: boolean;
  /** With `failed`: a Retry key that calls this. */
  onRetry?: () => void;
  /** The locale names sort in ("de", "sv"); left out, the one its figures are written in (the nearest core
   * LocaleProvider's, else core/format.ts's). */
  locale?: string;
  /** Columns move: dragged by their header, or Alt and ← → on it (wide table only). */
  moveColumns?: boolean;
  /** The columns' ids in the person's order (controlled, with onColumnsMove); left out, the table keeps it. */
  columnOrder?: readonly string[];
  /** The columns' ids in their new order. */
  onColumnsMove?: (ids: string[]) => void;
  /** Rows move: dragged by a grip at their start, or Alt and ↑ ↓ on it; off while a column sorts them. */
  moveRows?: boolean;
  /** The rows' ids in the person's order (controlled, with onRowsMove); left out, the table keeps it. */
  rowOrder?: readonly string[];
  /** The rows' ids in their new order. */
  onRowsMove?: (ids: string[]) => void;
  /** Columns are sized by a grip on their header's end edge (the core ColumnGrip: dragged, ← → on it, Enter fits the
   * widest words); the table then lays out by its headers' widths. Wide table only. */
  resizeColumns?: boolean;
  /** The columns' widths in px by id (controlled, with onColumnWidthsChange); left out, the table keeps them. */
  columnWidths?: Readonly<Record<string, number>>;
  /** Every sized column's width, a column just sized among them. */
  onColumnWidthsChange?: (widths: Record<string, number>) => void;
  /** A long table draws only the rows in view, and a few past each edge (the core row window, from 200 rows), each
   * saying where it sits; under 200 every row is drawn. Its rows are one line each, as the core table's cells are.
   * Off while rows move (`moveRows`). Wide table only. */
  windowRows?: boolean;
  /** Under 600 wide, the list draws this many rows, then where it stands and a "Show {n} more" key for the next as
   * many (the core table more), focus going to the first new row; left out, every row. */
  listRows?: number;
  /** Rows that hold rows: a row's own rows lie under it while it is open, set in by 20 a depth, a fold key before its
   * first cell's words (the core table tree) saying whether it is open, a row past the top saying its level to a
   * reader. With rowKeys, → opens the row in hand and ← closes it or goes to the row it sits in. Sorting and the rules
   * order and pass the rows at every depth; totals count the top rows. Off while rows move (`moveRows`). */
  subRows?: (row: R) => readonly R[] | undefined;
  /** The open rows' keys (controlled, with onOpenRowsChange); left out, the table keeps them. */
  openRows?: readonly string[];
  /** The rows open at first (uncontrolled). */
  defaultOpenRows?: readonly string[];
  onOpenRowsChange?: (open: string[]) => void;
  /** With `subRows`, a row that is a group, by its key: its name, which stands in the first column (the title, in the
   * narrow list), and the ids of the records under it; nothing for a record. Its box picks them all, a press on it or
   * Enter folds it, never `onOpen`, and Select all, the counts and `bulk` are of records, folded away or not. */
  groupOf?: (key: string) => DataTableGroup | undefined;
  /** What stands between its rows and under them (the core table lines' `useTableLines`): rows in groups, a row that opens
   * in place, a row that just came in, the picked rows' count and keys under the card. Groups are off while rows move
   * (`moveRows`) or are windowed (`windowRows`); a row opens in place without `subRows` or `windowRows`. */
  between?: TableLines<R>;
  /** Its cells typed into: what the core table cells hand on (the advanced table's `cells`). The wide table only. */
  sheet?: TableSheet<R>;
  /** Each header has a ⋯ menu (the core ColumnMenu): sort either way or clear it, pin the column, hide it. Wide table
   * only; put the core ColumnPicker in your bar to show hidden columns again. */
  columnMenu?: boolean;
  /** The hidden columns' ids (controlled, with onHiddenColumnsChange); left out, the table keeps them. */
  hiddenColumns?: readonly string[];
  /** The ids hidden on first draw, then the table keeps them. */
  defaultHiddenColumns?: readonly string[];
  onHiddenColumnsChange?: (ids: string[]) => void;
  /** The pinned columns' ids (controlled, with onPinnedColumnsChange): drawn first, they hold at the start while the
   * table scrolls sideways (with the checkbox and grip columns before them). Wide table only. */
  pinnedColumns?: readonly string[];
  /** The ids pinned on first draw, then the table keeps them. */
  defaultPinnedColumns?: readonly string[];
  onPinnedColumnsChange?: (ids: string[]) => void;
  /** "compact": 34 rows under a 32 header; "comfortable" or left out, 42 rows under a 40 header. */
  density?: "comfortable" | "compact";
  /** Some cells hold a second line under the first (a name over its contact): 8 stands above and below the two. `2`: every
   * row takes the two lines' height, so they stay even; "own": only a row that holds a second line does. Left out, a row
   * is one line high. Wide table only: a list's record is two lines already. */
  lines?: 2 | "own";
  /** Under the rows, inside the card, on the 24 gutter: your pager, a count, a key to load more. */
  below?: ReactNode;
  /** A 44 row first in the card (the core card header): the records' name, their quiet count, your keys at the end. */
  heading?: DataTableHeading;
  /** A pinned column's header shows a 12 pin in ink-3 after its name (wide table only). */
  markPinned?: boolean;
  /** A header's own menu on a right-click, or Shift+F10 or the Menu key on a key in it: its sort rows, and with
   *  `columnMenu` its pin and hide rows (the ⋯ menu's). Wide table only; a finger's long press on a header opens none. */
  headerMenu?: boolean;
  /** With `selectable`: Shift with a press on a row picks the run from the last row picked, ⌘ (Ctrl off a Mac) with
   *  one picks or clears that row alone, and ⌘A (Ctrl+A) in the rows picks every row shown. */
  pickKeys?: boolean;
  /** With more than one order (`sorts`): ⌘ (Ctrl off a Mac) with a press on a header adds its column, as Shift does. */
  modSort?: boolean;
  /** How many landed row and column moves ⌘Z or Ctrl+Z takes back (⇧⌘Z, Ctrl+Shift+Z or Ctrl+Y makes one again),
   *  heard while focus is in the table, never in a field; each glides as a key's move does. 0, the default, keeps none. */
  history?: number;
  labels?: Partial<DataTableLabels>;
};

const NONE: readonly string[] = [];
/* the bar of keys on its way out still says what it said */
const Held = memo(
  ({ children }: { on: boolean; children: ReactNode }) => children,
  (_, next) => !next.on,
);
const NO_SORTS: readonly DataTableSort[] = [];
const NO_ROWS: readonly never[] = [];
// with rowKeys, a row's own controls follow its stop in and out of the Tab order
const followRows = (box: HTMLElement | null) => {
  for (const r of box?.querySelectorAll<HTMLElement>("[data-row-key]") ?? []) {
    // where cells are typed into, the row of the cell in hand
    const on = r.querySelector("[data-cell]") ? r.querySelector<HTMLElement>('[data-cell][tabindex="0"]') : r;
    for (const k of r.querySelectorAll<HTMLElement>("button, a[href], [role=checkbox]"))
      k.tabIndex = on?.tabIndex ?? -1;
  }
};
// ⌘ on a Mac, Ctrl elsewhere (a Mac's Ctrl with a press is its right-click)
const modKey = (e: { metaKey: boolean; ctrlKey: boolean }) =>
  typeof navigator !== "undefined" && /Mac|iP/.test(navigator.platform || navigator.userAgent) ? e.metaKey : e.ctrlKey;
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
// the core's first container threshold: under it the table is the list
const NARROW = 600;
// five loading rows, each bone a little shorter than the last, so the shape reads as words, not a grid
const BONES = ["72%", "56%", "64%", "48%", "60%"] as const;
// names sort in the page's locale (core/format's, or the table's own), numbers by value
const order = (a: string | number, b: string | number, locale: string) =>
  typeof a === "number" && typeof b === "number" ? a - b : compareWords(String(a), String(b), locale);
const rank = (keys: readonly string[], k: string) => {
  const i = keys.indexOf(k);
  return i < 0 ? keys.length : i;
};

function placeOf<R>(c: DataTableColumn<R>, i: number, all: readonly DataTableColumn<R>[]) {
  if (c.phone) return c.phone;
  if (i === 0) return "title";
  return c.numeric && all.findIndex((x) => x.numeric) === i ? "end" : "detail";
}

// what a press on a row leaves to its own controls
const OWN = "button, a, input, label, [role=checkbox], [role=menuitem]";

/* a list of ids the table keeps unless you hold it: what it hands over is yours to change */
type Kept = (ids: readonly string[]) => void;

function DataTableInner<R>(
  {
    label,
    rows,
    columns,
    rowKey,
    rowLabel,
    sort,
    defaultSort = null,
    onSortChange,
    sorts,
    defaultSorts,
    onSortsChange,
    rules,
    fields,
    onRulesChange,
    served = false,
    selectable = true,
    selected,
    defaultSelected = NONE,
    onSelectedChange,
    bulk,
    total,
    onSelectEvery,
    query,
    onOpen,
    filtered,
    failed = false,
    onRetry,
    locale,
    actions,
    rowMenu = false,
    current,
    rowKeys = false,
    loading = false,
    empty,
    moveColumns = false,
    columnOrder,
    onColumnsMove,
    moveRows = false,
    rowOrder: rowOrderGiven,
    onRowsMove,
    resizeColumns = false,
    columnWidths,
    onColumnWidthsChange,
    windowRows = false,
    listRows,
    subRows,
    openRows,
    defaultOpenRows,
    onOpenRowsChange,
    groupOf,
    between,
    sheet,
    columnMenu = false,
    hiddenColumns,
    defaultHiddenColumns,
    onHiddenColumnsChange,
    pinnedColumns,
    defaultPinnedColumns,
    onPinnedColumnsChange,
    density,
    lines,
    below,
    heading,
    markPinned = false,
    headerMenu = false,
    pickKeys = false,
    modSort = false,
    history,
    labels,
    className,
    onKeyDown,
    ...rest
  }: DataTableProps<R>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const L = useWords("data-table", DATA_TABLE_LABELS, labels);
  // the one hidden line every row that opens points at (aria-describedby: Safari reads it, aria-description it doesn't)
  const opensLine = useId();
  const card = useRef<HTMLDivElement | null>(null);
  // one layout mounted, by the card's own width (the server, and the first draw over its markup, have both and the
  // container query picks): so every row's menu and box exists once
  const [shape, setShape] = useState<"wide" | "narrow" | null>(null);
  useIso(() => {
    const el = card.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const fit = () => setShape(el.clientWidth < NARROW ? "narrow" : "wide");
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  // figures in the app's locale (core/locale: its provider, else the page's), names sorted in the table's own if given
  const loc = useLocale();
  const sortIn = locale ?? numberFormat(undefined, loc).resolvedOptions().locale;
  const nameOf = (r: R) => rowLabel?.(r) ?? rowKey(r);

  // the order
  const [ownSort, setOwnSort] = useState(defaultSort);
  const [ownSorts, setOwnSorts] = useState(defaultSorts ?? NO_SORTS);
  const multi = !!(sorts || defaultSorts || onSortsChange);
  const one = sort === undefined ? ownSort : sort;
  // held between draws, so the sorted rows below are worked out again only when the order changes
  const sorting = useMemo(() => (multi ? (sorts ?? ownSorts) : one ? [one] : NO_SORTS), [multi, sorts, ownSorts, one]);
  const by = sorting[0] ?? null;
  // a header pressed with Shift (by the pointer, or the key that pressed it) adds its column to the order
  const adding = useRef(false);
  const setSort = (next: DataTableSort | null, add = false) => {
    if (multi) {
      const n = next;
      const list = !n
        ? []
        : !add
          ? [n]
          : sorting.some((s) => s.column === n.column)
            ? sorting.map((s) => (s.column === n.column ? n : s))
            : [...sorting, n];
      if (sorts === undefined) setOwnSorts(list);
      onSortsChange?.(list);
      next = list[0] ?? null;
    } else if (sort === undefined) setOwnSort(next);
    onSortChange?.(next);
  };
  const sortCol = columns.find((c) => c.id === by?.column);
  // the person's own order: rows and columns as last moved, anything new after them as given
  const [ownRows, setRowOrder] = useState<readonly string[] | null>(null);
  const [ownCols, setColOrder] = useState<readonly string[] | null>(null);
  const rowOrder = rowOrderGiven ?? ownRows;
  const colOrder = columnOrder ?? ownCols;
  const inOrder = <T,>(xs: readonly T[], key: (x: T) => string, keys: readonly string[] | null) =>
    keys ? [...xs].sort((a, b) => rank(keys, key(a)) - rank(keys, key(b))) : xs;
  // the hidden columns left out, and the pinned ones first (each list kept by the table unless you hold it)
  const [hidden, setHidden] = useValue(hiddenColumns, defaultHiddenColumns ?? NONE, onHiddenColumnsChange as Kept);
  const [pinned, setPinned] = useValue(pinnedColumns, defaultPinnedColumns ?? NONE, onPinnedColumnsChange as Kept);
  const ordered = moveColumns ? inOrder(columns, (c) => c.id, colOrder) : columns;
  const seen = hidden.length ? ordered.filter((c) => !hidden.includes(c.id)) : ordered;
  const pins = seen.filter((c) => pinned.includes(c.id)).length;
  const cols = pins
    ? [...seen.filter((c) => pinned.includes(c.id)), ...seen.filter((c) => !pinned.includes(c.id))]
    : seen;
  // the sized columns: the person's widths in px, and each header's width as drawn until it is first sized
  const [ownWidths, setOwnWidths] = useState<Readonly<Record<string, number>>>({});
  const widths = columnWidths ?? ownWidths;
  const [drawn, setDrawn] = useState<Readonly<Record<string, number>>>({});
  const sizeColumn = (id: string, width: number) => {
    const next = { ...widths, [id]: width };
    if (columnWidths === undefined) setOwnWidths(next);
    onColumnWidthsChange?.(next);
  };
  // a figures' column too narrow for one of its figures grows to it, until the person sizes it: a figure is never cut
  const [least, setLeast] = useState<Readonly<Record<string, number>>>({});
  const widthOf = (c: DataTableColumn<R>) => {
    const width = (resizeColumns ? widths[c.id] : undefined) ?? least[c.id] ?? c.width;
    return width ? { width } : undefined;
  };
  // the rows that pass the rules (filtered here), then each order in turn, the next breaking the last's ties: worked
  // out when the rows, rules, orders, columns or locale change, never on a draw that changes none of them
  const ruled = useColumnRules(served ? NO_ROWS : rows, columns, fields, rules, onRulesChange);
  const { group, setGroup, fields: allFields } = ruled;
  const passing = served ? rows : ruled.passing;
  const sortRows = useMemo(() => {
    // each order's column found once, not on every compare
    const gets = sorting.flatMap((s) => {
      const get = columns.find((c) => c.id === s.column)?.sortBy;
      return get ? [{ get, sign: s.direction === "ascending" ? 1 : -1 }] : [];
    });
    if (!columns.find((c) => c.id === sorting[0]?.column)?.sortBy) return null;
    return (list: readonly R[]) =>
      [...list].sort((a, b) => {
        for (const { get, sign } of gets) {
          const v = order(get(a) ?? "", get(b) ?? "", sortIn);
          if (v) return v * sign;
        }
        return 0;
      });
  }, [sorting, columns, sortIn]);
  const sorted = useMemo(() => sortRows?.(passing), [sortRows, passing]);
  // a row's own rows pass the same rules and take the same order as the top rows
  const kids = useMemo(
    () =>
      subRows &&
      ((r: R) => {
        const k = subRows(r);
        const p = k && !served && group.rules.length ? applyRule(k, group, allFields) : k;
        return p && sortRows ? sortRows(p) : p;
      }),
    [subRows, served, group, allFields, sortRows],
  );
  // the top rows, before the tree lays them flat: what the totals count, so opening a row never moves them
  const flat = sorted ?? (moveRows ? inOrder(passing, rowKey, rowOrder) : passing);
  // its groups' lines, each before the first row of its own
  const lay = moveRows || windowRows ? undefined : between?.lay;
  const { rows: top, lines: heads } = useMemo<TableLaid<R>>(
    () => lay?.(flat, rowKey) ?? { rows: flat },
    [lay, flat, rowKey],
  );
  const tree = useTableTree(
    top,
    rowKey,
    // a row's own rows are off while rows move: a move runs over one flat list, a tree's rows over their parent's
    moveRows ? undefined : kids,
    openRows,
    defaultOpenRows,
    onOpenRowsChange,
    nameOf,
    L.tree,
  );
  const shown = tree.rows;
  const sortable = columns.filter((c) => c.sortBy || c.sortable);
  const firstOf = (c: DataTableColumn<R>): SortDirection => c.first ?? (c.numeric ? "descending" : "ascending");

  // the picking
  const ids = shown.map(rowKey);
  const picks = useTablePicks({
    ids,
    all: groupOf && top.flatMap((r) => groupOf(rowKey(r))?.ids ?? rowKey(r)),
    under: groupOf && ((id) => groupOf(id)?.ids),
    selected,
    defaultSelected,
    onSelectedChange,
    total,
    onSelectEvery,
    asked: [query ?? ids, group],
    root: card,
  });
  const picking = picks.some;
  const acts = bulk?.(picks.ids, picks.every ? "every" : "page");
  const heldShift = (e: MouseEvent) => picks.hold(e.shiftKey);
  const counts = {
    n: formatNumber(picks.count, undefined, loc),
    total: formatNumber(total ?? 0, undefined, loc),
  };
  const count = fill(picks.more ? L.selectedOf : L.selected, counts);
  // past this page there are more, and every row of this page is picked
  const further = !!onSelectEvery && picks.all && picks.more && !picks.every;
  const everyKey = onSelectEvery && (
    <Key size={28} intent="ghost" hidden={!further} onClick={picks.reach}>
      {fill(L.selectEvery, counts)}
    </Key>
  );
  // Esc clears the picks, from anywhere inside the card (a menu's own Esc, in its float, never reaches here); the key
  // is spent there, so a dialog or sheet round the table does not shut on the same press
  const clearKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    adding.current = e.shiftKey || (modSort && modKey(e));
    if (composing(e)) return;
    // pickKeys: ⌘A (Ctrl+A) in the rows picks every row shown, never in a field
    if (
      pickKeys &&
      canPick &&
      e.key.toLowerCase() === "a" &&
      modKey(e) &&
      !e.altKey &&
      !e.shiftKey &&
      !keyTaken(e.nativeEvent, { layers: false }) &&
      (e.target as Element).closest(".mu-data-table-wide, .mu-data-table-narrow")
    ) {
      e.preventDefault();
      picks.page(true);
    }
    if (e.key === "Escape" && picking && !e.defaultPrevented && e.currentTarget.contains(e.target as Node)) {
      e.preventDefault();
      e.stopPropagation();
      picks.page(false);
    }
  };

  // a press on a row opens it (a group's folds it), unless it lands on something of its own (the box, the actions key, a
  // link)
  const opens = (r: R) => {
    const folds = groupOf?.(rowKey(r));
    const act = folds ? tree.turn : onOpen;
    return act
      ? {
          tabIndex: 0,
          // a row that opens a record: present or absent, never "false" (core/states.md); data-open stays "is open"
          "data-opens": "",
          "data-group": folds && "",
          // a row has no role of its own that says it opens: its description does, the card's one hidden line
          "aria-describedby": folds ? undefined : opensLine,
          onClick: (e: MouseEvent<HTMLElement>) => {
            // a press in a row's menu reaches the row through React's tree, never its DOM: not the row's own press
            if (!e.currentTarget.contains(e.target as Node)) return;
            if (!(e.target as Element).closest(OWN)) act(r);
          },
          onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
            // a key the row keys took (Space picks) is spent
            if (composing(e) || e.defaultPrevented || e.target !== e.currentTarget) return;
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              act(r);
            }
          },
        }
      : between?.opens
        ? between.press(rowKey(r))
        : {};
  };
  const canPick = selectable && !loading && !failed && passing.length > 0;
  // pickKeys: Shift with a press on a row picks the run from the last row picked, ⌘ (Ctrl) with one picks it alone;
  // a press on the row's own controls is theirs, and the row does not open
  const pickPress = (id: string) =>
    pickKeys && canPick
      ? {
          onClickCapture: (e: MouseEvent<HTMLElement>) => {
            const t = e.target as Element;
            if (!(e.shiftKey || modKey(e)) || e.altKey || !e.currentTarget.contains(t)) return;
            if (t.closest(OWN)) return;
            e.preventDefault();
            e.stopPropagation();
            getSelection()?.removeAllRanges();
            heldShift(e);
            picks.one(id, picks.is(id) !== true);
          },
        }
      : {};

  // the cells before the columns (a grip, a box), and every cell in a row
  const lead = (moveRows ? 1 : 0) + (selectable ? 1 : 0);
  const span = cols.length + lead + (actions ? 1 : 0) + (between?.opens ? 1 : 0);
  // the bar of keys lies over the column names, unless it stands at the foot
  const over = picking && !between?.foot;

  // moving: what moves is drawn inside the table's own box in its scroll
  const tableRef = useRef<HTMLTableElement | null>(null);
  const boneRef = useRef<HTMLTableElement | null>(null);
  const [frame] = useState(() => ({
    get current(): HTMLElement | null {
      return tableRef.current?.parentElement ?? null;
    },
  }));
  const all$ = (b: HTMLElement, sel: string) => [...b.querySelectorAll<HTMLElement>(sel)];
  // history: a move played back says "Undone." with its own line, so the glide's own line stays silent
  const playing = useRef(false);
  const held = useRef<Element | null>(null);
  const colIds = cols.map((c) => c.id);
  const colMove = useReorder(frame, {
    axis: "x",
    order: colIds,
    onReorder: (next) => {
      record(true, colIds, next);
      setColOrder(next);
      onColumnsMove?.(next);
    },
    cells: (b, k) => all$(b, `[data-col="${CSS.escape(k)}"]`),
    name: (k) => tableRef.current?.querySelector(`th[data-col="${CSS.escape(k)}"]`)?.textContent ?? k,
    get moved() {
      return playing.current ? "" : L.moved;
    },
    disabled: !moveColumns,
    // an order the host puts back (an undo) glides as a move does
    follow: !!columnOrder,
  });
  const rowName = (k: string) => {
    const r = shown.find((x) => rowKey(x) === k);
    return r ? nameOf(r) : k;
  };
  const rowMove = useReorder(frame, {
    axis: "y",
    order: ids,
    onReorder: (next) => {
      record(false, ids, next);
      setRowOrder(next);
      onRowsMove?.(next);
    },
    cells: (b, k) => all$(b, `tr[data-row="${CSS.escape(k)}"] > *`),
    name: rowName,
    get moved() {
      return playing.current ? "" : L.moved;
    },
    disabled: !moveRows || !!by,
  });
  /* history: ⌘Z takes a landed row or column move back, ⇧⌘Z makes it again, each through the same glide as a key's
     move; while a carry is up or a column sorts the rows, not now */
  const past = useMoveHistory<{ x: boolean; key: string; from: number; to: number }>(card, {
    keep: history,
    labels: L,
    run: (m, back) => {
      const order = m.x ? colIds : ids;
      if (frame.current?.hasAttribute("data-reordering") || (!m.x && by)) return;
      if (!(m.x ? moveColumns : moveRows) || !order.includes(m.key)) return false;
      const to = back ? m.from : m.to;
      playing.current = true;
      try {
        (m.x ? colMove : rowMove).move(m.key, to);
      } finally {
        playing.current = false;
      }
      return fill(L.moved, {
        name: m.x ? (cols.find((c) => c.id === m.key)?.header ?? m.key) : rowName(m.key),
        at: String(to + 1),
        count: String(order.length),
      });
    },
  });
  // which one moved, read from the two orders: one that went on lands where the run ends, one that went back where it
  // starts; two side by side swap either way, so the one in hand (pressed for a carry, focused for a key) says which
  function record(x: boolean, prev: readonly string[], next: readonly string[]) {
    const i = prev.findIndex((k, n) => k !== next[n]);
    let j = prev.length - 1;
    while (j > i && prev[j] === next[j]) j--;
    if (!history || i < 0) return;
    const at = frame.current?.hasAttribute("data-reordering") ? held.current : document.activeElement;
    const hand = at?.closest<HTMLElement>(x ? "[data-col]" : "[data-row]")?.dataset[x ? "col" : "row"];
    const key = (j - i === 1 ? hand === prev[j] : next[j] !== prev[i]) ? (prev[j] as string) : (prev[i] as string);
    past.push({ x, key, from: prev.indexOf(key), to: next.indexOf(key) });
  }
  // sorted, the rows keep no grips: the grip column's header sets the table back to the person's own order
  const unsort = moveRows && by && (
    <Key
      size={24}
      intent="ghost"
      icon={<Icon icon={ArrowUpDown} size={14} />}
      label={L.unsort}
      onClick={() => setSort(null)}
    />
  );
  // with nothing to show: a failed load (with Retry), a filter that left none, or the host's empty words
  const none: DataTableEmpty = failed
    ? { title: L.failed, action: onRetry && { label: L.retry, onAction: onRetry } }
    : filtered || ruleCount(group, (fields && allFields) as readonly FilterField[] | undefined) > 0
      ? { title: L.noMatch, ...(typeof filtered === "object" && filtered) }
      : { title: L.empty, ...empty };
  const noneKey = none.action && (
    <Key size={28} onClick={() => none.action?.onAction()}>
      {none.action.label}
    </Key>
  );
  const body = failed ? [] : shown;
  // a long table's rows in view (windowRows)
  const windowed = windowRows && !moveRows && shape !== "narrow";
  const drawnRows = useTableRows(tableRef, body, { rowKey, cols: span, on: windowed });

  // a row's actions as menu rows: the plain ones in their groups, then the danger ones, a line between
  const items = (list: readonly DataTableAction[]) => {
    let was: string | undefined;
    return [false, true].flatMap((danger) =>
      list
        .filter((a) => !!a.danger === danger)
        .map(({ id, label, group = "", onSelect, ...a }) => {
          const line = was !== undefined && was !== group + danger && <MenuSeparator key="line" />;
          was = group + danger;
          return [
            line,
            <MenuItem key={id} {...a} onClick={onSelect}>
              {label}
            </MenuItem>,
          ];
        }),
    );
  };
  const menu = (r: R) => {
    const list = actions?.(r) ?? [];
    if (list.length === 0) return null;
    return (
      <Menu
        align="end"
        aria-label={fill(L.actions, { row: nameOf(r) })}
        trigger={
          <Key
            size={28}
            intent="ghost"
            icon={<Icon icon={Ellipsis} size={14} />}
            label={fill(L.actions, { row: nameOf(r) })}
            className="mu-data-table-more"
            // a press on it inside a text selection (words dragged across the rows) would drag the selection and
            // lose the press's release, so the menu, open from the press, would stay open on a press let go off it
            onDragStart={(e) => e.preventDefault()}
          />
        }
      >
        {items(list)}
      </Menu>
    );
  };
  // rowMenu: the same rows at the row a right-click, a long press or Shift+F10 lands on (the core context menu); the
  // row is read as the press comes, and a press off every row opens nothing
  const aimed = useRef<string | null>(null);
  const finger = useRef(false);
  const [menuFor, setMenuFor] = useState<readonly DataTableAction[] | null>(null);
  const aim = (e: SyntheticEvent) => {
    held.current = e.target as Element;
    finger.current = (e.nativeEvent as PointerEvent).pointerType === "touch";
    aimed.current = (e.target as Element).closest<HTMLElement>("[data-row-key]")?.dataset.rowKey ?? null;
  };
  const rowsMenu = (area: ReactElement) =>
    rowMenu && actions ? (
      <ContextMenu
        rows="[data-row-key]"
        open={!!menuFor}
        onOpenChange={(o) => {
          const r = o ? shown.find((x) => rowKey(x) === aimed.current) : undefined;
          const list = r ? actions(r) : [];
          setMenuFor(list.length ? list : null);
        }}
        trigger={area}
      >
        {menuFor && items(menuFor)}
      </ContextMenu>
    ) : (
      area
    );
  // headerMenu: one area menu over the wide table, a header's rows at a header, a row's actions at a row (rowMenu)
  const rowsAt = (t: Element) => {
    const c = cols.find((x) => x.id === t.closest<HTMLElement>("thead th[data-col]")?.dataset.col);
    if (c) return !finger.current && columnRows(colTools(c, columnMenu));
    const r = rowMenu && shown.find((x) => rowKey(x) === t.closest<HTMLElement>("[data-row-key]")?.dataset.rowKey);
    const list = r && actions ? actions(r) : [];
    return list.length > 0 && items(list);
  };
  const wideMenu = (area: ReactElement) =>
    headerMenu ? <AreaMenu rows="[data-row-key], thead th[data-col]" menu={rowsAt} trigger={area} /> : rowsMenu(area);

  // rowKeys: the core roving over the rows (the shape drawn), Space (or X) picking the row in hand; J and K go to the
  // next row and the one before, as ↓ and ↑ do (stopping at the ends)
  const noBox = useRef<HTMLElement>(null);
  useRoving(rowKeys ? card : noBox, {
    items: sheet ? "li[data-row-key], tr[data-group]" : "[data-row-key]",
    onKey: (e, row) => {
      if (composing(e) || e.target !== row || tree.key(e, row)) return;
      const k = e.key.toLowerCase();
      if (k === "j" || k === "k") {
        const list = [...(card.current?.querySelectorAll<HTMLElement>("[data-row-key]") ?? [])].filter(
          (x) => !x.closest("[inert],[hidden]"),
        );
        const to = list[list.indexOf(row) + (k === "j" ? 1 : -1)];
        e.preventDefault();
        focusBy(to, { preventScroll: false });
        return;
      }
      if ((e.key !== " " && k !== "x") || !selectable) return;
      e.preventDefault();
      const id = row.dataset.rowKey ?? "";
      picks.hold(e.shiftKey);
      picks.one(id, picks.is(id) !== true);
    },
  });
  useIso(() => {
    if (rowKeys) followRows(card.current);
  });
  useEffect(() => {
    const box = card.current;
    if (!rowKeys || !box) return;
    const f = () => followRows(box);
    box.addEventListener("focusin", f);
    return () => box.removeEventListener("focusin", f);
  }, [rowKeys]);

  /* ── the table (600 wide and up) ── */
  // picked: the count, Clear and your bulk keys lie over the column names in the header's own 32, from the end of the
  // pick column to the row's end, so nothing below moves; the names stay in the table under them, so every cell is
  // still read with its column's name
  // the bar's reach: from the pick column's end to the row's end, or the view's where the table is wider than the card:
  // the bar holds with the pinned pick column, so its keys end in view, never past the card's edge
  useIso(() => {
    const table = tableRef.current;
    const pick = table?.querySelector<HTMLElement>("thead .mu-data-table-pick");
    if (!table || !pick || !over) return;
    const view = table.closest("[data-slot=scroll-area-view]") ?? table;
    const reach = () => {
      const t = table.getBoundingClientRect();
      const v = view.getBoundingClientRect();
      const p = pick.getBoundingClientRect();
      const rtl = getComputedStyle(table).direction === "rtl";
      pick.style.setProperty(
        "--mu-data-table-reach",
        `${rtl ? p.left - Math.max(t.left, v.left) : Math.min(t.right, v.right) - p.right}px`,
      );
    };
    reach();
    const ro = new ResizeObserver(reach);
    ro.observe(table);
    ro.observe(view);
    return () => {
      ro.disconnect();
      // the bar goes with the key in hand (Clear, or a bulk key whose menu is still shutting): the box before it takes
      // the focus
      const give = () => {
        const a = document.activeElement;
        if (a?.closest("[role=menu]")) requestAnimationFrame(give);
        else if (a === document.body || pick.lastChild?.contains(a))
          focusBy(pick.querySelector<HTMLElement>("[role=checkbox]"));
      };
      give();
    };
  }, [over, shape]);
  // while the bar lies over the column names, the sort keys and grips under it are kept (nothing in the header comes or
  // goes) but take no keyboard stop: the focus never lands on a key the bar hides
  useIso(() => {
    for (const k of tableRef.current?.querySelectorAll<HTMLElement>(
      "thead [data-slot=sort-header] > button, thead [data-slot=column-grip], thead [data-slot=column-menu]",
    ) ?? [])
      k.tabIndex = over ? -1 : 0;
  }, [over, shape, cols.length, resizeColumns, columnMenu]);
  // a sized table: each header's width as drawn, which its grip starts from until the person sizes it
  useIso(() => {
    const table = tableRef.current;
    if (!resizeColumns || !table) return;
    const read = () => {
      const [next, more] = widthsIn(table);
      setDrawn((d) => (Object.keys(next).every((k) => d[k] === next[k]) ? d : next));
      if (more) setLeast((was) => ({ ...was, ...more }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(table);
    return () => ro.disconnect();
    // other rows or words bring other figures: read again
  }, [resizeColumns, shape, cols.length, top, columns]);
  const grip = (c: DataTableColumn<R>) =>
    resizeColumns ? (
      <ColumnGrip
        column={c.header}
        width={widths[c.id] ?? drawn[c.id] ?? 0}
        onWidthChange={(w) => sizeColumn(c.id, w)}
      />
    ) : undefined;
  // the pinned columns hold at the start, with the grip and checkbox columns before them
  useStuckColumns(tableRef, pins ? pins + lead : 0);
  useStuckColumns(boneRef, pins ? pins + lead : 0);
  // a column's place in the sort's order (-1: not sorted)
  const sortAt = (id: string) => sorting.findIndex((s) => s.column === id);
  const dirOf = (id: string) => sorting[sortAt(id)]?.direction ?? null;
  // a column hidden from its own head: the focus goes on to the head beside it, never to the page
  const beside = useRef<string>(undefined);
  const hide = (id: string) => {
    const at = colIds.indexOf(id);
    beside.current = colIds[at + 1] ?? colIds[at - 1];
    setHidden([...hidden, id]);
  };
  useEffect(() => {
    const id = beside.current;
    if (!id) return;
    beside.current = undefined;
    focusBy(tableRef.current?.querySelector<HTMLElement>(`th[data-col="${CSS.escape(id)}"] button`));
  });
  // a column's menu rows (its ⋯ key, and with headerMenu its right-click): sort, and with `more` pin, hide, show all
  function colTools(c: DataTableColumn<R>, more = true) {
    const on = pinned.includes(c.id);
    return {
      direction: dirOf(c.id),
      onSort:
        c.sortBy || c.sortable ? (d: SortDirection | null) => setSort(d && { column: c.id, direction: d }) : undefined,
      pinned: on,
      onPin: more ? () => setPinned(on ? pinned.filter((p) => p !== c.id) : [...pinned, c.id]) : undefined,
      onHide: more && cols.length > 1 ? () => hide(c.id) : undefined,
      onShowAll: more && seen.length < ordered.length ? () => setHidden([]) : undefined,
      labels: L.column,
    };
  }
  // a header's keys: its filter, its ⋯, its grip
  const tools = (c: DataTableColumn<R>) => (
    <>
      {c.filter && (
        <ColumnFilter
          column={c.header}
          field={fieldOf(c, fields) as FilterField}
          rules={group}
          onRulesChange={setGroup}
          labels={L.filter}
        />
      )}
      {columnMenu && <ColumnMenu column={c.header} numeric={c.numeric} {...colTools(c)} />}
      {grip(c)}
    </>
  );
  // headerMenu: a header key with rows says Shift+F10 opens them
  useIso(() => {
    if (!headerMenu) return;
    for (const k of tableRef.current?.querySelectorAll<HTMLElement>(
      "thead th[data-col] > button:first-child, thead th[data-col][tabindex]",
    ) ?? []) {
      const s = k.getAttribute("aria-keyshortcuts") ?? "";
      if (rowsAt(k) && !s.includes("Shift+F10")) k.setAttribute("aria-keyshortcuts", `${s} Shift+F10`.trim());
    }
  });
  // markPinned: a pinned column's 12 pin after its name (the core PinMark: "Pinned" joins the header's name)
  const named = (c: DataTableColumn<R>) => (
    <>
      {c.header}
      {markPinned && pinned.includes(c.id) && <PinMark header={c.header} labels={L.column} />}
    </>
  );
  const head = (live: boolean) => (
    <TableHead>
      <tr data-picked={(live && over) || undefined}>
        {moveRows && <TableHeader className="mu-data-table-grip">{live && unsort}</TableHeader>}
        {selectable && (
          <TableHeader className="mu-data-table-pick" aria-label={live ? undefined : L.selectAll}>
            {live ? (
              <Checkbox
                aria-label={L.selectAll}
                checked={picks.all}
                indeterminate={picking && !picks.all}
                disabled={!canPick}
                onCheckedChange={picks.page}
              />
            ) : (
              <Bone kind="key" width={16} height={16} />
            )}
            {live && !between?.foot && (
              <span className="mu-data-table-picked" hidden={!picking}>
                <Held on={picking}>
                  <span className="mu-data-table-picked-row">
                    <span className="mu-data-table-count">{count}</span>
                    <span className="mu-data-table-picked-keys">
                      <Key size={28} intent="ghost" onClick={() => picks.page(false)}>
                        {L.clear}
                      </Key>
                      {everyKey}
                      {bulk && <span className="mu-data-table-bulk">{acts}</span>}
                    </span>
                  </span>
                </Held>
              </span>
            )}
          </TableHeader>
        )}
        {cols.map((c) =>
          live && (c.sortBy || c.sortable) ? (
            <SortHeader
              key={c.id}
              {...(moveColumns
                ? { "data-col": c.id, ...(over ? {} : colMove.handle(c.id)) }
                : resizeColumns || headerMenu
                  ? { "data-col": c.id }
                  : {})}
              numeric={c.numeric}
              first={c.first}
              direction={dirOf(c.id)}
              onSort={(direction) => setSort({ column: c.id, direction }, multi && adding.current)}
              // a press by the pointer says its own Shift; a key's press (detail 0) was heard as the key went down
              onClickCapture={
                multi
                  ? (e) => {
                      if (e.detail) adding.current = e.shiftKey || (modSort && modKey(e));
                    }
                  : undefined
              }
              // the order after the first: shown by its place, said only on the first (one aria-sort a table)
              {...(sortAt(c.id) > 0 && { "aria-sort": undefined, "data-sort-at": sortAt(c.id) + 1 })}
              data-marked={c.marked || undefined}
              style={widthOf(c)}
              aside={tools(c)}
            >
              {/* the words and the pin as one: the pin is no sort arrow, so it neither waits for a hover nor turns */}
              <span data-slot="column-words">{named(c)}</span>
              {/* more than one order: each sorted header's place, a small figure past its arrow (for the eye) */}
              {sorting.length > 1 && sortAt(c.id) >= 0 && (
                <span data-slot="sort-at" aria-hidden>
                  {formatNumber(sortAt(c.id) + 1, undefined, loc)}
                </span>
              )}
            </SortHeader>
          ) : (
            <TableHeader
              key={c.id}
              numeric={c.numeric}
              aria-sort={live && by?.column === c.id ? by.direction : undefined}
              data-marked={c.marked || undefined}
              style={widthOf(c)}
              {...(live && moveColumns
                ? { "data-col": c.id, tabIndex: over ? -1 : 0, ...(over ? {} : colMove.handle(c.id)) }
                : live && (resizeColumns || headerMenu)
                  ? { "data-col": c.id }
                  : {})}
            >
              {live && (columnMenu || c.filter) ? <span data-slot="column-words">{named(c)}</span> : named(c)}
              {live && tools(c)}
            </TableHeader>
          ),
        )}
        {actions && <TableHeader className="mu-data-table-act" aria-label={L.actionsHeader} />}
        {between?.opens && <TableHeader data-slot="table-fold" />}
      </tr>
    </TableHead>
  );
  const boneRows = (
    <TableBody>
      {BONES.map((w) => (
        <TableRow key={w}>
          {moveRows && <TableCell className="mu-data-table-grip" />}
          {selectable && (
            <TableCell className="mu-data-table-pick">
              <Bone kind="key" width={16} height={16} />
            </TableCell>
          )}
          {cols.map((c, i) => (
            <TableCell key={c.id} numeric={c.numeric}>
              <Bone
                width={c.numeric ? "40%" : i === 0 ? w : "60%"}
                className={c.numeric ? "mu-data-table-bone-end" : undefined}
              />
            </TableCell>
          ))}
          {actions && <TableCell className="mu-data-table-act" />}
          {between?.opens && <TableCell data-slot="table-fold" />}
        </TableRow>
      ))}
    </TableBody>
  );
  // a column with no width takes the rest; once columns size (a fixed layout) the table's floor keeps a cell's cut for
  // it past the sized ones, so a narrow card scrolls rather than closing that column to nothing
  const loose = cols.filter((c) => !widthOf(c)).length;
  // a column's tally: the totals row under the rows, once there are rows
  const tallied = body.length > 0 && cols.some((c) => c.tally);
  // its columns stand where they will once the rows are here
  const laid =
    resizeColumns && loose < cols.length
      ? {
          minInlineSize: `calc-size(min-content, round(up, size + ${loose} * var(--mu-table-cut, var(--mu-width-sm)), 1px))`,
        }
      : undefined;
  const table = (
    <Table
      {...sheet?.grid}
      ref={tableRef}
      aria-rowcount={windowed ? body.length + (tallied ? 2 : 1) : undefined}
      style={laid}
    >
      {head(true)}
      <TableBody>
        {drawnRows.before}
        {body.length === 0 ? (
          <TableEmpty
            columns={span}
            title={none.title}
            hint={none.hint}
            action={noneKey}
            className="mu-data-table-empty"
          />
        ) : (
          drawnRows.rows.flatMap((r, i) => {
            const id = rowKey(r);
            const box = picks.is(id);
            const on = box === true;
            const its = groupOf?.(id);
            const head = heads?.get(id);
            return [
              head && between?.over(head, span),
              <TableRow
                key={id}
                selected={selectable ? on : id === current || undefined}
                data-selected={(selectable && on) || id === current || undefined}
                {...between?.row(id, r)}
                data-row={moveRows ? id : undefined}
                data-row-key={rowKeys || rowMenu ? id : undefined}
                aria-rowindex={drawnRows.rowIndex(i)}
                {...(sheet && !its ? {} : opens(r))}
                {...pickPress(id)}
              >
                {moveRows && (
                  <TableCell className="mu-data-table-grip">
                    {!by && (
                      <Key
                        size={24}
                        intent="ghost"
                        icon={<Icon icon={GripVertical} size={14} />}
                        label={fill(L.moveRow, { row: nameOf(r) })}
                        {...rowMove.handle(id)}
                      />
                    )}
                  </TableCell>
                )}
                {selectable && (
                  <TableCell className="mu-data-table-pick" onClickCapture={heldShift}>
                    <Checkbox
                      aria-label={fill(L.selectRow, { row: nameOf(r) })}
                      checked={on}
                      indeterminate={box === "some"}
                      onCheckedChange={(v) => picks.one(id, v)}
                    />
                  </TableCell>
                )}
                {cols.map((c, ci) => {
                  const shows = (r: R) => (
                    <>
                      {!ci && tree.mark(r)}
                      {!ci && its ? (
                        its.name
                      ) : c.lead ? (
                        <span className="mu-data-table-led">
                          {c.lead(r)}
                          <span>{c.cell(r)}</span>
                        </span>
                      ) : (
                        c.cell(r)
                      )}
                    </>
                  );
                  return (
                    <TableCell
                      key={c.id}
                      data-col={moveColumns ? c.id : undefined}
                      numeric={c.numeric}
                      data-nowrap={c.nowrap || undefined}
                      data-quiet={c.quiet || undefined}
                      {...(sheet && !its ? sheet.cell(r, c.id, shows) : { children: shows(r) })}
                    />
                  );
                })}
                {actions && <TableCell className="mu-data-table-act">{menu(r)}</TableCell>}
                {between?.opens && (
                  <TableCell data-slot="table-fold">{between.key(id, nameOf(r), tree.words)}</TableCell>
                )}
              </TableRow>,
              between?.under(id, r, span),
            ];
          })
        )}
        {drawnRows.after}
      </TableBody>
      {tallied && (
        <TallyFoot
          // a row with both keys at its end has two cells there: the first stands in as one more column, untallied
          columns={actions && between?.opens ? [...cols, { id: "mu-act" }] : cols}
          rows={top}
          before={lead}
          after={!!(actions || between?.opens)}
          rowIndex={windowed ? body.length + 2 : undefined}
          locale={loc}
          labels={L.tally}
        />
      )}
    </Table>
  );

  /* ── the list (under 600 wide), a step at a time with listRows ── */
  const listRef = useRef<HTMLUListElement>(null);
  const paged = useTableMore(body.length, listRows, listRef, L.more, loc);
  const listed = hidden.length ? columns.filter((c) => !hidden.includes(c.id)) : columns;
  const placed = (at: string) => listed.filter((c, i) => placeOf(c, i, listed) === at);
  const [titleCol] = placed("title");
  const [endCol] = placed("end");
  const detailCols = placed("detail");
  const [underCol] = placed("under");
  // rows in their own order name no column: only what the key does
  const sortWords = by && sortCol ? sortCol.header : L.sortBy;
  const sortName =
    by && sortCol
      ? fill(L.sortKey, {
          column: sortWords,
          direction: by.direction === "descending" ? L.descending : L.ascending,
        })
      : L.sortBy;
  const sortGlyph = <Icon icon={!by ? ArrowUpDown : by.direction === "ascending" ? ArrowUp : ArrowDown} size={14} />;
  const listBones = (
    <ul className="mu-data-table-list">
      {BONES.map((w) => (
        <li key={w} className="mu-data-table-item" data-row-band="">
          {selectable && <Bone kind="key" width={20} height={20} />}
          {titleCol?.lead && <Bone kind="key" width={24} height={24} className="mu-data-table-lead" />}
          <span className="mu-data-table-words">
            <Bone width={w} />
            <Bone kind="line-sm" width="40%" />
          </span>
        </li>
      ))}
    </ul>
  );
  const list = (
    <ul ref={listRef} className="mu-data-table-list" aria-label={label}>
      {body.length === 0 ? (
        <li className="mu-data-table-none">
          <b>{none.title}</b>
          {none.hint != null && <span>{none.hint}</span>}
          {noneKey && <div>{noneKey}</div>}
        </li>
      ) : (
        body.slice(0, paged.upTo).flatMap((r) => {
          const id = rowKey(r);
          const box = picks.is(id);
          const on = box === true;
          const head = heads?.get(id);
          const its = between?.row(id, r);
          const shows = between?.shows(id, r);
          const group = groupOf?.(id);
          const name = group && (group.title ?? group.name);
          // a part with nothing to say (a group's words) takes no dot
          const parts = [
            ["mu-note", group?.note] as const,
            ...detailCols.map((c) => [c.id, c.cell(r)] as const),
          ].filter(([, words]) => words != null && words !== "");
          return [
            head && between?.over(head),
            // biome-ignore lint/a11y/useAriaPropsSupportedByRole: ARIA 1.2 lets a listitem carry aria-level (its depth); the linter's role table lacks it
            <li
              key={id}
              className={cn("mu-data-table-item", its?.className)}
              aria-level={tree.level(r)}
              data-row-band=""
              data-selected={(selectable && on) || id === current || undefined}
              data-row-key={rowKeys || rowMenu ? id : undefined}
              {...opens(r)}
              {...pickPress(id)}
            >
              {selectable && (
                <Checkbox
                  onClickCapture={heldShift}
                  size={20}
                  aria-label={fill(L.selectRow, { row: nameOf(r) })}
                  checked={on}
                  indeterminate={box === "some"}
                  onCheckedChange={(v) => picks.one(id, v)}
                />
              )}
              {tree.mark(r)}
              {!name && titleCol?.lead && <span className="mu-data-table-lead">{titleCol.lead(r)}</span>}
              <span className="mu-data-table-words">
                <span className="mu-data-table-title">{name ?? titleCol?.cell(r)}</span>
                {parts.length > 0 && (
                  <span className="mu-data-table-detail" data-slot="table-detail">
                    {parts.map(([key, words], i) => (
                      <span key={key} className="mu-data-table-part">
                        {i > 0 && (
                          <span aria-hidden="true" className="mu-data-table-dot">
                            {" · "}
                          </span>
                        )}
                        {words}
                      </span>
                    ))}
                  </span>
                )}
                {endCol && <span className="mu-data-table-end">{endCol.cell(r)}</span>}
              </span>
              {actions && menu(r)}
              {between?.opens && between.key(id, nameOf(r), tree.words)}
              {underCol && <div className="mu-data-table-under">{underCol.cell(r)}</div>}
              {shows && <div className="mu-data-table-under">{shows}</div>}
            </li>,
          ];
        })
      )}
    </ul>
  );
  const bar = (selectable || (sortable[0] && rows[0])) && (
    <div className="mu-data-table-bar" data-row-band="">
      {selectable ? (
        <Checkbox
          size={20}
          checked={picks.all}
          indeterminate={picking && !picks.all}
          disabled={!canPick}
          onCheckedChange={picks.page}
        >
          {picking ? count : L.selectAll}
        </Checkbox>
      ) : (
        <span>{plural(total ?? rows.length, L.rows, loc)}</span>
      )}
      {further && everyKey}
      {/* your bulk keys and the sort key as one: where they can't share the count's row they go under it together */}
      <span className="mu-data-table-bar-keys">
        {bulk && !between?.foot && (
          <span className="mu-data-table-bulk" hidden={!picking}>
            {acts}
          </span>
        )}
        {sortable.length > 0 && (
          <Menu
            align="end"
            aria-label={L.sortBy}
            pick
            trigger={
              // while your bulk keys share the bar it keeps its glyph (the order's arrow) and says the rest by its name
              // and its tip, so the count, the bulk keys and the sort all stay
              bulk && over ? (
                <Key size={28} intent="ghost" icon={sortGlyph} label={sortName} className="mu-data-table-sort" />
              ) : (
                <Key size={28} intent="ghost" icon={sortGlyph} aria-label={sortName} className="mu-data-table-sort">
                  {sortWords}
                </Key>
              )
            }
          >
            <MenuGroup label={L.sortBy}>
              <MenuRadioGroup
                value={by?.column ?? ""}
                onValueChange={(v) => {
                  const c = sortable.find((x) => x.id === v);
                  if (c) setSort({ column: c.id, direction: firstOf(c) });
                }}
              >
                {sortable.map((c) => (
                  <MenuRadioItem key={c.id} value={c.id} closeOnClick={false}>
                    {c.header}
                  </MenuRadioItem>
                ))}
              </MenuRadioGroup>
            </MenuGroup>
            <MenuSeparator />
            <MenuGroup label={L.order}>
              <MenuRadioGroup
                value={by?.direction ?? ""}
                onValueChange={(v) => {
                  const c = sortCol ?? sortable[0];
                  if (c) setSort({ column: c.id, direction: v as SortDirection });
                }}
              >
                <MenuRadioItem value="ascending">{L.ascending}</MenuRadioItem>
                <MenuRadioItem value="descending">{L.descending}</MenuRadioItem>
              </MenuRadioGroup>
            </MenuGroup>
          </Menu>
        )}
      </span>
    </div>
  );

  /* the root is the item's own (the core card inside it keeps its core mark), and the item's attributes come after
     what the host passes, so they can't be erased */
  return (
    <div
      // the host's own data-mu-density stands unless `density` is given
      data-mu-density={density}
      {...rest}
      // the block its count is read through: the polite region lives here, never loose on the page
      data-mu-system
      data-mu-announce=""
      data-slot="data-table"
      data-lines={lines}
      data-picks={selectable || undefined}
      data-loading={loading || undefined}
      ref={ref}
      className={cn("mu-data-table", className)}
    >
      {/* the host's onKeyDown is heard here, before Esc clears the picks: everything the table holds is in the card */}
      <Card ref={card} inset="none" onKeyDown={clearKeys} className="mu-data-table-card">
        {onOpen && (
          <span id={opensLine} hidden>
            {L.opens}
          </span>
        )}
        {heading && (
          <CardHeader
            className="mu-data-table-top"
            status={heading.name}
            count={heading.count != null ? formatNumber(heading.count, undefined, loc) : undefined}
            meta={heading.tools}
            level={heading.level}
          />
        )}
        {/* one skeleton for both shapes, so its loaded line is said once */}
        <Skeleton
          ready={!loading}
          label={label}
          labels={{ loaded: L.loaded }}
          shape={
            <>
              <div className="mu-data-table-wide">
                <div className="mu-data-table-bones">
                  <Table ref={boneRef} style={{ ...laid, tableLayout: resizeColumns ? "fixed" : undefined }}>
                    {head(false)}
                    {boneRows}
                  </Table>
                </div>
              </div>
              <div className="mu-data-table-narrow">
                <div className="mu-data-table-bar" data-row-band="">
                  <span className="mu-data-table-bar-bone">
                    {selectable && <Bone kind="key" width={20} height={20} />}
                    <Bone width={72} />
                  </span>
                </div>
                {listBones}
              </div>
            </>
          }
        >
          {shape !== "narrow" &&
            wideMenu(
              <div className="mu-data-table-wide" onContextMenuCapture={aim} onPointerDownCapture={aim}>
                <ScrollArea label={label} fade={false} className="mu-data-table-scroll">
                  {table}
                </ScrollArea>
              </div>,
            )}
          {shape !== "wide" &&
            rowsMenu(
              <div className="mu-data-table-narrow" onContextMenuCapture={aim} onPointerDownCapture={aim}>
                {bar}
                {list}
                {paged.foot}
              </div>,
            )}
          {selectable && <Announcer words={picking ? count : L.none} />}
        </Skeleton>
        {below != null && !between?.foot && <div className="mu-data-table-below">{below}</div>}
      </Card>
      {between?.foot?.({
        count: picking && count,
        keys: acts,
        clear: L.clear,
        onClear: () => picks.page(false),
        end: below,
      })}
    </div>
  );
}

/** A table of records: sort, pick, act on a row; empty and loading. Under 600 wide, a designed list. */
export const DataTable = forwardRef(DataTableInner) as <R>(
  props: DataTableProps<R> & RefAttributes<HTMLDivElement>,
) => ReactElement | null;
