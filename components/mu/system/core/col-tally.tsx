"use client";
// @mu-release 1.0.0

/* ══ Column tally ══════════════════════════════════════════
   Installed once, at components/mu/system/core/col-tally.tsx. A table's
   totals, with no look of its own: a foot row under the rows, its first
   column's cell the row's name ("Total", or "Total, 8 routines" where
   that column tallies too), each tallied column's figure in its own
   column, so a figures' column's total ends where its figures do. Two
   tallies only: a sum of the column's figures, a count of the rows that
   hold one. The table it sits in draws it, and holds it at the scroll's
   foot (the data table's own CSS).

   <TallyFoot columns={[{ id: "runs", numeric: true, tally: "sum", sortBy: (r) => r.runs }]} rows={rows} /> */

import "./tokens.css";
import { formatNumber } from "./format";
import { useWords } from "./language";

/** What a column tallies: its figures added, or the rows that hold one counted. */
export type Tally = "sum" | "count";

/** A column, as the tally reads it: `sortBy` gives a row's figure (or value, to count). */
export type TallyColumn<R> = {
  id: string;
  numeric?: boolean;
  tally?: Tally;
  sortBy?: (row: R) => unknown;
  /** The total's words (a currency, a unit); left out, the figure in the locale. */
  tallyText?: (n: number) => string;
};

/** What the foot says ({tally} is the first column's own total). Pass your own through `labels`. */
export const COL_TALLY_LABELS = { total: "Total", totalOf: "Total, {tally}" };

export type ColTallyLabels = { [K in keyof typeof COL_TALLY_LABELS]?: string };

/** A column's total over the rows: "sum" adds its figures (a row with none adds 0; 0 with no sortBy), "count" counts
 *  the rows whose value is set (every row, with no sortBy). */
export function tallyOf<R>(rows: readonly R[], { tally, sortBy }: TallyColumn<R>) {
  let n = 0;
  for (const r of rows) {
    // with no figures to read, a sum adds nothing and a count counts the row
    const v = sortBy ? sortBy(r) : tally !== "sum" && 1;
    n += tally === "sum" ? Number(v) || 0 : v == null || v === "" ? 0 : 1;
  }
  return n;
}

export type TallyFootProps<R> = {
  /** The columns as drawn, in order. With none tallied, the foot draws nothing. */
  columns: readonly TallyColumn<R>[];
  /** The rows the totals run over (the rows shown, past any filter). */
  rows: readonly R[];
  /** Cells before the first column (a grip, a checkbox), and one after the last (a row's actions). */
  before?: number;
  after?: boolean;
  /** The row's place, for a table that draws only some rows (aria-rowcount). */
  rowIndex?: number;
  locale?: string;
  labels?: ColTallyLabels;
};

/** The totals row, a <tfoot> for a core table: the row's name in its first column's cell (a row header), each
 *  tallied column's total under it. With no column tallied it draws nothing. */
export function TallyFoot<R>({
  columns = [],
  rows = [],
  before = 0,
  after,
  rowIndex,
  locale,
  labels,
}: TallyFootProps<R>) {
  const L = useWords("core-col-tally", COL_TALLY_LABELS, labels);
  const [first, ...rest] = columns;
  if (!first || !columns.some((c) => c.tally)) return null;
  const say = (c: TallyColumn<R>) => {
    if (!c.tally) return "";
    const n = tallyOf(rows, c);
    return c.tallyText ? c.tallyText(n) : formatNumber(n, undefined, locale);
  };
  const lead = say(first);
  return (
    <tfoot data-slot="tally-foot" data-mu-system="core">
      <tr aria-rowindex={rowIndex}>
        {/* the empty cells under a grip or a checkbox: a fixed run, so each is its place */}
        {Array.from({ length: before }, (_, i) => (
          <td key={String(i)} />
        ))}
        <th scope="row" data-col={first.id} data-numeric={first.numeric || undefined}>
          {lead ? L.totalOf.replace("{tally}", lead) : L.total}
        </th>
        {rest.map((c) => (
          <td key={c.id} data-col={c.id} data-numeric={c.numeric || undefined}>
            {say(c)}
          </td>
        ))}
        {after && <td />}
      </tr>
    </tfoot>
  );
}
