"use client";
// @mu-release 1.0.0

/* ══ A row carried to another place ══════════════════════════
   For a list of rows in groups: each group is `data-carry-to` with its id, holding a ul of `data-carry` rows, on a
   positioned list.
   A mouse or a pen takes a row and carries it: a line says where it would land. A finger's hold stays the row's menu,
   whose Move to does the same by a press, as it does for the keys. The rows that make room glide to their new places. */

import { useEffect, useLayoutEffect, useRef } from "react";
import { announce } from "../core/announcer/Announcer";
import { glideIn, rectsIn } from "../core/lanes";
import { durationOf, useLatest } from "../core/motion";
import { REORDER, useCarry } from "../core/reorder";

/** Where a row goes: a group, and the row it stands before (null: last). */
export type CarryTo = (row: string, group: string, before: string | null) => void;
const ROWS = "[data-carry-to] > ul > [data-carry]";
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export function useRowCarry(
  /** The list, once it is drawn. */
  el: HTMLElement | null,
  on: boolean,
  drop: CarryTo,
  said: (row: string, group: string) => string,
) {
  const hand = useCarry();
  const press = useLatest(hand.press);
  const live = useLatest({ drop, said });
  const from = useRef<Map<string, DOMRect> | null>(null);
  // the rows as they stand once the move is drawn: each glides there from where it was
  useIso(() => {
    if (!el || !from.current) return;
    const css = getComputedStyle(el);
    glideIn(el, ROWS, "data-carry", from.current, durationOf(el, "--mu-enter"), css.getPropertyValue("--mu-ease-out"));
    from.current = null;
  });
  useEffect(() => {
    if (!on || !el) return;
    const down = (e: PointerEvent) => {
      const row = (e.target as Element).closest<HTMLElement>(ROWS);
      if (!row || e.pointerType === "touch" || (e.target as Element).closest(".mu-key, .mu-entity-row-threads")) return;
      const chat = row.dataset.carry ?? "";
      let start = 0;
      let at: { folder: HTMLElement; before?: HTMLElement } | null = null;
      const scroller = el.closest<HTMLElement>('[data-slot="scroll-area-view"]');
      const rolled = () => scroller?.scrollTop ?? 0;
      const line = document.createElement("i");
      line.className = "mu-entity-row-drop";
      press.current(e, {
        lift: (p) => {
          start = p.y + rolled();
          row.classList.add("mu-entity-row-held");
          return { scroller, axis: "y" };
        },
        ride: (p) => {
          row.style.translate = `0 ${p.y + rolled() - start}px`;
          // taken a fingertip past what shows of the list it lands nowhere: let go there, it goes back
          const box = (scroller ?? el).getBoundingClientRect();
          const past = (v: number, lo: number, hi: number) => v < lo - REORDER.edge || v > hi + REORDER.edge;
          if (past(p.x, box.left, box.right) || past(p.y, box.top, box.bottom)) {
            at = null;
            return line.remove();
          }
          const folders = [...el.querySelectorAll<HTMLElement>("[data-carry-to]")];
          const folder = folders.find((f) => p.y < f.getBoundingClientRect().bottom) ?? folders.at(-1);
          if (!folder) return;
          const rows = [...folder.querySelectorAll<HTMLElement>(":scope > ul:not([hidden]) > [data-carry]")].filter(
            (r) => r !== row,
          );
          const mid = (r: HTMLElement) => {
            const b = r.getBoundingClientRect();
            return b.top + b.height / 2;
          };
          const before = rows.find((r) => p.y < mid(r));
          at = { folder, before };
          const beside = before ?? rows.at(-1) ?? folder.firstElementChild;
          if (!beside) return;
          const b = beside.getBoundingClientRect();
          el.append(line);
          line.style.top = `${(before ? b.top : b.bottom) - el.getBoundingClientRect().top}px`;
        },
        drop: (cancelled) => {
          const to = at;
          if (!cancelled && to) from.current = rectsIn(el, ROWS, "data-carry");
          line.remove();
          row.classList.remove("mu-entity-row-held");
          row.style.translate = "";
          const folder = to?.folder.dataset.carryTo;
          if (cancelled || !to || !folder) return;
          live.current.drop(chat, folder, to.before?.dataset.carry ?? null);
          announce(el, live.current.said(chat, folder));
        },
      });
    };
    // the row is a link: the page's own drag of its address stays out of the way
    const still = (e: Event) => (e.target as Element).closest(ROWS) && e.preventDefault();
    el.addEventListener("pointerdown", down);
    el.addEventListener("dragstart", still);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("dragstart", still);
    };
  }, [on, el, live, press]);
}
