"use client";
// @mu-release 1.0.0

/* ══ Table tree ════════════════════════════════════════════
   Installed once, at components/mu/system/core/table-tree.tsx. Rows that
   hold rows: the list laid flat in reading order, a row's own rows under
   it while it is open, a fold key (a chevron at 24, aria-expanded saying
   whether it is open) before the first cell's words, each depth set in
   by 20, and a row past the top saying its level in a word only a reader
   hears. A plain table's row takes no
   aria-level or aria-expanded (those are a treegrid's). → opens the row
   in hand, ← closes it, or goes to the row it sits in (turned in a
   right-to-left page). No look of its own past the key: the table draws
   the row.

   const tree = useTableTree(rows, (r) => r.id, (r) => r.parts);
   tree.rows.map((r) => <tr><td>{tree.mark(r)}{r.name}</td></tr>) */

import "./tokens.css";
import { type KeyboardEvent, useMemo } from "react";
import { useValue } from "./float";
import { Icon } from "./icon/Icon";
import { ChevronDown, ChevronRight } from "./icon/icons";
import { focusBy } from "./input";
import { Key } from "./key/Key";
import { useWords } from "./language";
import { Unseen } from "./unseen";

/** What the fold key says ({row} the row's name), and the word a reader hears before a row past the top ({level} its
 *  depth, from 1). Pass your own through `labels`. */
export const TABLE_TREE_LABELS = { open: "Open {row}", close: "Close {row}", level: "Level {level}" };

export type TableTreeLabels = { [K in keyof typeof TABLE_TREE_LABELS]?: string };

const NONE: readonly string[] = [];

/** The rows laid flat (a row's own rows under it while it is open; left out, `subRows`, the rows as they are), the
 *  fold key and the inset for its first cell (`mark`), and `key`, for the rows' own key handler: → opens, ← closes or
 *  goes to the row above in the tree, true where it took the key. Laid flat again only when the rows, `subRows`,
 *  `rowKey` or the open rows change. */
export function useTableTree<R>(
  rows: readonly R[],
  rowKey: (row: R) => string,
  subRows?: (row: R) => readonly R[] | undefined,
  open?: readonly string[],
  defaultOpen: readonly string[] = NONE,
  onOpenChange?: (open: string[]) => void,
  nameOf: (row: R) => string = rowKey,
  labels?: TableTreeLabels,
) {
  const [now, setNow] = useValue<readonly string[]>(open, defaultOpen, onOpenChange as (o: readonly string[]) => void);
  const on = useMemo(() => new Set(now), [now]);
  const { flat, at } = useMemo(() => {
    const at = new Map<string, { level: number; up?: string; kids: boolean }>();
    const flat: R[] = [];
    const lay = (list: readonly R[], level: number, up?: string) => {
      for (const r of list) {
        const id = rowKey(r);
        const kids = subRows?.(r) ?? NONE;
        at.set(id, { level, up, kids: kids.length > 0 });
        flat.push(r);
        if (kids.length && on.has(id)) lay(kids as readonly R[], level + 1, id);
      }
    };
    if (subRows) lay(rows, 1);
    return { flat, at };
  }, [rows, rowKey, subRows, on]);
  const fold = (id: string, to: boolean) => setNow(to ? [...now, id] : now.filter((x) => x !== id));
  const L = useWords("core-table-tree", TABLE_TREE_LABELS, labels);
  return {
    /** The fold key's words, for a key of the table's own (core/table-lines). */
    words: L,
    rows: subRows ? flat : rows,
    /** A row's depth from 1 (a list item's aria-level); undefined with no subRows. */
    level: (r: R) => at.get(rowKey(r))?.level,
    /** Opens a row that is shut, or shuts one that is open, for a press of the table's own. */
    turn: (r: R) => {
      const id = rowKey(r);
      fold(id, !on.has(id));
    },
    mark: (r: R) => {
      const id = rowKey(r);
      const t = at.get(id);
      if (!t) return null;
      const shut = !on.has(id);
      return (
        <span
          data-slot="table-tree"
          data-mu-system="core"
          style={{ marginInlineStart: `calc(var(--mu-table-step, var(--mu-space-5)) * ${t.level - 1})` }}
        >
          {t.level > 1 && <Unseen>{L.level.replace("{level}", `${t.level}`)}</Unseen>}
          {t.kids && (
            <Key
              size={24}
              intent="ghost"
              icon={<Icon icon={shut ? ChevronRight : ChevronDown} size={14} />}
              label={(shut ? L.open : L.close).replace("{row}", nameOf(r))}
              aria-expanded={!shut}
              onClick={() => fold(id, shut)}
            />
          )}
        </span>
      );
    },
    key: (e: KeyboardEvent | globalThis.KeyboardEvent, row: HTMLElement) => {
      const id = row.dataset.rowKey ?? "";
      const t = at.get(id);
      const way = ({ ArrowRight: 1, ArrowLeft: -1 } as Record<string, number>)[e.key] ?? 0;
      if (!t || !way) return false;
      const shut = !on.has(id);
      const opens = way > 0 !== (getComputedStyle(row).direction === "rtl");
      // only a key that folds, opens or climbs is taken; any other arrow still scrolls the list
      if (t.kids && opens === shut) fold(id, opens);
      else if (!opens && t.up)
        focusBy(row.parentElement?.querySelector<HTMLElement>(`[data-row-key="${CSS.escape(t.up)}"]`) ?? undefined, {
          preventScroll: false,
        });
      else return false;
      e.preventDefault();
      return true;
    },
  };
}
