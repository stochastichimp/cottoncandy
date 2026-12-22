"use client";
// @mu-release 1.0.0

/* ══ Table more ════════════════════════════════════════════
   Installed once, at components/mu/system/core/table-more.tsx. A long
   list drawn a step at a time: the first rows, then under them where it
   stands ("100 of 480 shown") and a key for the next step ("Show 100
   more"), a raised key at 40 on a phone (32 off one). Pressed, the next
   rows are drawn, where it stands is said ("200 of 480 shown", politely)
   and focus goes to the first of them, so a person reading down the list
   carries on where the key was. No look of its own past the
   key: the list it closes draws the row (the data table's own CSS).

   const more = useTableMore(rows.length, 100, listRef);
   <ul ref={listRef}>{rows.slice(0, more.upTo).map(…)}</ul>
   {more.foot} */

import "./tokens.css";
import { type RefObject, useEffect, useRef, useState } from "react";
import { announce } from "./announcer/Announcer";
import { usePhone } from "./float";
import { formatNumber } from "./format";
import { focusBy } from "./input";
import { Key } from "./key/Key";

/** What it says ({n} rows, of {total}). Pass your own through `labels`. */
export const TABLE_MORE_LABELS = { more: "Show {n} more", shown: "{n} of {total} shown" } as const;

export type TableMoreLabels = { [K in keyof typeof TABLE_MORE_LABELS]?: string };

const FOCUSABLE = "a[href], button:not(:disabled), input:not(:disabled), [tabindex]";

/** How many of `total` rows to draw, a `step` at a time (left out: every row), and the foot under them: where it
 *  stands and the key for the next step, or null once every row is drawn. After a step, focus goes to the first new
 *  row in `list` (the row itself where it takes focus, else its first control, else the row, held for the moment). */
export function useTableMore(
  total: number,
  step: number | undefined,
  list: RefObject<HTMLElement | null>,
  labels?: TableMoreLabels,
  locale?: string,
) {
  // a new row set (a filter, fewer or more rows) starts again from the first step
  const [seen, setSeen] = useState({ upTo: 0, total });
  if (seen.total !== total) setSeen({ upTo: 0, total });
  const land = useRef(-1);
  const phone = usePhone();
  useEffect(() => {
    const at = land.current;
    const row = list.current?.children[at] as HTMLElement | undefined;
    if (!row) return;
    land.current = -1;
    const to = row.hasAttribute("tabindex") ? row : row.querySelector<HTMLElement>(FOCUSABLE);
    if (!to) row.setAttribute("tabindex", "-1");
    focusBy(to ?? row, { preventScroll: false });
  });
  if (!step) return { upTo: total, foot: null };
  // never fewer than a step, so a step set after the first draw still draws its rows
  const n = Math.min(Math.max(seen.upTo, step), total);
  const L = { ...TABLE_MORE_LABELS, ...labels };
  const say = (x: number) => formatNumber(x, undefined, locale);
  const shown = (x: number) => L.shown.replace("{n}", say(x)).replace("{total}", say(total));
  return {
    upTo: n,
    foot: n < total && (
      <div data-slot="table-more" data-mu-system="core">
        <span>{shown(n)}</span>
        <Key
          size={phone ? 40 : 32}
          intent="raised"
          onClick={() => {
            land.current = n;
            setSeen({ upTo: n + step, total });
            announce(list.current, shown(Math.min(n + step, total)));
          }}
        >
          {L.more.replace("{n}", say(Math.min(step, total - n)))}
        </Key>
      </div>
    ),
  };
}
