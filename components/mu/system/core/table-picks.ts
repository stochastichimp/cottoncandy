"use client";
// @mu-release 1.0.0

/* ══ cottoncandy core: a table's picked rows ═══════════════
   Installed once, at components/mu/system/core/table-picks.ts. What is
   picked in a table and what it stands for: one row, the run from the
   last box pressed (Shift), a group's records with one tick, folded away
   or not, every record in the table, or every one that matches past it.
   That last is what the person pressed, never a count, and it ends when
   a pick is cleared or the rows were asked for in another way. Ids that
   are not in the table stay in `selected` and are never acted on. No
   look: the table draws the boxes, the count and the keys. */

import { type RefObject, useRef, useState } from "react";
import { useAction } from "./action";
import { useValue } from "./float";

export type TablePicksOptions = {
  /** The rows' ids as they stand, top to bottom: what a run goes over. */
  ids: readonly string[];
  /** Every record's id in the table, folded away or not; left out, `ids`. */
  all?: readonly string[];
  /** The records a row stands for (a group's ids); nothing for a record. */
  under?: (id: string) => readonly string[] | undefined;
  selected?: readonly string[];
  defaultSelected: readonly string[];
  onSelectedChange?: (ids: string[]) => void;
  /** Every record that matches, when the table holds one page of them. */
  total?: number;
  /** Picks them all; the table is told once your answer is in. */
  onSelectEvery?: () => unknown;
  /** What the rows were asked for: another one ends "every". */
  asked?: unknown;
  /** The table's box: a refusal is said from it. */
  root: RefObject<HTMLElement | null>;
};

/** A table's picks: what is picked, what it stands for, and the ways to change it. */
export function useTablePicks({
  ids,
  all = ids,
  under,
  selected,
  defaultSelected,
  onSelectedChange,
  total = 0,
  onSelectEvery,
  asked,
  root,
}: TablePicksOptions) {
  const [picked, setPicked] = useValue<readonly string[]>(
    selected,
    defaultSelected,
    onSelectedChange as (ids: readonly string[]) => void,
  );
  const on = new Set(picked);
  const isHere = new Set(all);
  const here = picked.filter((id) => isHere.has(id));
  const some = here.length > 0;
  const whole = some && here.length === all.length;
  const more = total > all.length;
  // "Select all {total}" was pressed for what these rows were asked for: the rows past this page are picked too, until
  // that changes. Never judged by a count: ids kept from an older filter would make it up
  const [everyOf, setEveryOf] = useState<string>();
  const now = onSelectEvery && JSON.stringify([asked ?? all, total]);
  if (everyOf && everyOf !== now) setEveryOf(undefined);
  const every = !!everyOf && whole && more;
  const pickedIds = every ? [...picked] : here;
  const set = (some: readonly string[], to: boolean) => {
    const those = new Set(some);
    if (!to) setEveryOf(undefined);
    setPicked(to ? [...new Set([...picked, ...some])] : picked.filter((id) => !those.has(id)));
  };
  const act = useAction(onSelectEvery, { root });
  // Shift with a press picks (or clears) the run from the last box pressed to this one, as a mail list does
  const from = useRef<string | null>(null);
  const shift = useRef(false);
  return {
    /** The picked ids an action may have: those in the table, or all you hold once every one that matches is picked. */
    ids: pickedIds,
    /** How many that is. */
    count: every ? total : here.length,
    some,
    all: whole,
    /** There are more that match than the table holds. */
    more,
    /** Every one that matches is picked. */
    every,
    /** A row's box: ticked, or for a group with some of its records ticked, "some". */
    is: (id: string): boolean | "some" => {
      const own = under?.(id);
      if (!own) return on.has(id);
      const n = own.filter((x) => on.has(x)).length;
      return n > 0 && (n === own.length || "some");
    },
    /** Told by the press (or the key) that a pick comes from: whether Shift was held. */
    hold: (held: boolean) => {
      shift.current = held;
    },
    /** One row's box: its own id, or its records'; with Shift, the run's. */
    one: (id: string, to: boolean) => {
      const a = from.current ? ids.indexOf(from.current) : -1;
      const b = ids.indexOf(id);
      const run = shift.current && a >= 0 && b >= 0 ? ids.slice(Math.min(a, b), Math.max(a, b) + 1) : [id];
      from.current = id;
      shift.current = false;
      set(under ? run.flatMap((x) => under(x) ?? x) : run, to);
    },
    /** Every record in the table, or none. */
    page: (to: boolean) => set(to ? all : pickedIds, to),
    /** Every one that matches, once the host has answered. */
    reach: async () => {
      // what an older filter left goes first
      setPicked(here);
      if (await act.run()) setEveryOf(now);
    },
  };
}
