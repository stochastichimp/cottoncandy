"use client";
// @mu-release 1.0.0

/* ══ Table lines ═══════════════════════════════════════════
   Installed once, at components/mu/system/core/table-lines.tsx. What a
   table puts between its rows and under them: the line of 34 that names a
   group (its name in ink, a quiet note, today's on a sky band), the key at
   a row's end that opens the row in place and the panel under it, a wash
   on a row that just came in, and the foot, where the count of the picked
   rows and their keys stand under the card, holding to the window's foot.
   A page makes them and hands them to its table, so a table without them
   carries none of this.

   const lines = useTableLines({ groups, panel: (r) => <Bill of={r} /> });
   <DataTable between={lines} … /> */

import "./tokens.css";
import "./table-lines.css";
import { type HTMLAttributes, type ReactNode, useCallback } from "react";
import { cn } from "@/lib/utils";
import { useValue } from "./float";
import { Icon } from "./icon/Icon";
import { ChevronDown, ChevronRight } from "./icon/icons";
import { composing } from "./input";
import { Key } from "./key/Key";
import { Keys } from "./keys";
import { TableCell } from "./table-parts/TableParts";

/** The rows under one line of a table. */
export type TableGroup<R> = {
  id: string;
  /** What they are ("Needs a word today"). */
  name: ReactNode;
  /** Quiet words after it: how many, or their order. */
  note?: ReactNode;
  /** `info`: today's work, on a sky band. */
  tone?: "info";
  /** Whether a row is one of them; the first group that takes a row has it. */
  has: (row: R) => boolean;
};

const NONE: readonly string[] = [];

// what a press on a row leaves to its own controls
const OWN = "button, a, input, label, [role=checkbox], [role=menuitem], [data-slot=row-details]";

export type TableLinesOptions<R> = {
  /** The rows under lines of their own, in this order; the table's sort orders the rows of each. A group with no rows
   * has no line, and rows no group takes come last. Keep the list steady, or the rows are laid again on every render. */
  groups?: readonly TableGroup<R>[];
  /** A row opens in place: what stands under it, across the table. A press on the row or the key at its end opens and
   * closes it, and Enter where the row takes focus; where the table has `onOpen`, the key alone. */
  panel?: (row: R, id: string) => ReactNode;
  /** The rows open in place, by key (controlled); left out, it keeps them. */
  open?: readonly string[];
  defaultOpen?: readonly string[];
  onOpenChange?: (open: string[]) => void;
  /** Rows that just came in, by key: a quiet wash that is gone in two seconds. */
  fresh?: readonly string[];
  /** Which part of the page a row is in, whatever its order: what `useSettle` hops by (`data-place`), so a row that
   * leaves one group for another doesn't cross the table. */
  place?: (row: R) => string;
  /** The count, Clear and the table's `bulk` keys stand on a line under the card, not over the column names; it holds
   * to the window's foot while some are picked, with the table's `below` at its end. */
  foot?: boolean;
};

type Foot = { count: ReactNode; keys: ReactNode; clear: string; onClear: () => void; end: ReactNode };

/** What a table is handed and draws with: made by `useTableLines`, never by hand. */
export type TableLines<R> = {
  lay: (rows: readonly R[], rowKey: (row: R) => string) => TableLaid<R>;
  /** A group's line: a row across `columns`, or with none given an item of a list. */
  over: (group: TableGroup<R>, columns?: number) => ReactNode;
  opens: boolean;
  row: (id: string, row: R) => { className?: string; "data-shows"?: true; "data-place"?: string };
  press: (id: string) => Pick<HTMLAttributes<HTMLElement>, "onClick" | "onKeyDown"> & { "data-opens": "" };
  key: (id: string, name: string, words: { open: string; close: string }) => ReactNode;
  under: (id: string, row: R, columns: number) => ReactNode;
  shows: (id: string, row: R) => ReactNode;
  foot?: (f: Foot) => ReactNode;
};
/** What a table draws its cells with where they are typed into: the core table cells make it. */
export type TableSheet<R> = {
  grid: HTMLAttributes<HTMLTableElement>;
  /** A cell's props. `draw` is what it shows of a row, handed the row as typed. */
  cell: (row: R, column: string, draw: (row: R) => ReactNode) => object;
};
/** The rows by group, and by a group's first row, its group. */
export type TableLaid<R> = { rows: readonly R[]; lines?: ReadonlyMap<string, TableGroup<R>> };

/** A table's groups, its rows that open in place, its fresh rows and its foot, for the table's `between`. */
export function useTableLines<R>({
  groups,
  panel,
  open,
  defaultOpen = NONE,
  onOpenChange,
  fresh,
  place,
  foot,
}: TableLinesOptions<R>): TableLines<R> {
  const [now, setNow] = useValue(open, defaultOpen, onOpenChange as (o: readonly string[]) => void);
  const on = (id: string) => !!panel && now.includes(id);
  const turn = (id: string) => setNow(on(id) ? now.filter((x) => x !== id) : [...now, id]);
  const lay = useCallback<TableLines<R>["lay"]>(
    (rows, rowKey) => {
      if (!groups) return { rows };
      const lines = new Map<string, TableGroup<R>>();
      const left = new Set(rows);
      const laid = groups.flatMap((g) => {
        const own = [...left].filter(g.has);
        for (const r of own) left.delete(r);
        if (own[0]) lines.set(rowKey(own[0]), g);
        return own;
      });
      return { rows: [...laid, ...left], lines };
    },
    [groups],
  );
  return {
    lay,
    over: (group, columns) => <GroupLine key={`group-${group.id}`} group={group} columns={columns} />,
    opens: !!panel,
    row: (id, row) => ({
      className: cn(foot && "mu-table-clear", fresh?.includes(id) && "mu-table-fresh") || undefined,
      "data-shows": on(id) || undefined,
      "data-place": place?.(row),
    }),
    // for the row itself, a wider place to press: the key is the keyboard's
    press: (id) => ({
      "data-opens": "",
      onClick: (e) => {
        const t = e.target as Element;
        if (e.currentTarget.contains(t) && !t.closest(OWN)) turn(id);
      },
      onKeyDown: (e) => {
        if (composing(e)) return;
        if (e.key === "Enter" && e.target === e.currentTarget) turn(id);
      },
    }),
    key: (id, name, words) => (
      <Key
        size={28}
        intent="ghost"
        icon={<Icon icon={on(id) ? ChevronDown : ChevronRight} size={14} />}
        label={(on(id) ? words.close : words.open).replace("{row}", () => name)}
        aria-expanded={on(id)}
        onClick={() => turn(id)}
      />
    ),
    under: (id, row, columns) =>
      on(id) && (
        <tr key={`panel-${id}`} data-slot="table-panel" className="mu-table-panel">
          <TableCell colSpan={columns}>{panel?.(row, id)}</TableCell>
        </tr>
      ),
    shows: (id, row) => on(id) && panel?.(row, id),
    foot: foot ? (f) => <Foot {...f} /> : undefined,
  };
}

function GroupLine<R>({ group, columns }: { group: TableGroup<R>; columns?: number }) {
  const words = (
    <>
      <b>{group.name}</b>
      {group.note != null && <span>{group.note}</span>}
    </>
  );
  const root = { "data-slot": "table-group", "data-tone": group.tone, className: "mu-table-group" };
  return columns ? (
    <tr {...root}>
      <TableCell colSpan={columns}>{words}</TableCell>
    </tr>
  ) : (
    <li {...root}>{words}</li>
  );
}

function Foot({ count, keys, clear, onClear, end }: Foot) {
  if (!count && end == null) return null;
  return (
    <div data-slot="table-foot" className="mu-table-foot" data-picked={count ? "" : undefined}>
      <Keys at={`${count || ""}`}>
        {count && (
          <>
            <b>{count}</b>
            {keys}
            <Key size={28} intent="ghost" onClick={onClear}>
              {clear}
            </Key>
          </>
        )}
      </Keys>
      {end != null && <div>{end}</div>}
    </div>
  );
}
