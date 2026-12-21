"use client";

/* ══ Filter chips ═══════════════════════════════════════════
   Filters bud off a '+ Filter' pill as chips and the result count rolls
   to match; when space runs short they merge into one pill.

   Two layers that lay out as one row. Below, a goo layer (an SVG filter:
   blur, alpha threshold, the shapes on top) holds one plain shape per
   chip and one for the pill, so a chip leaving or joining the pill
   merges like a liquid. Above, the real buttons, with the words; the
   filter never touches text. After each change the shapes are moved to
   where the buttons now sit (measure, then animate from the last place),
   so the row is laid out by CSS and the goo only follows it.

   Geometry: chips and pill are 36 tall (--mu-control-sm; the toolbar
   size, with a 44px hit by ::after), radius 18, 14 apart (past the goo's
   reach at blur 7, so at rest every chip is its own clean pill). A new chip
   starts as an H-wide bead at the pill's right end (it overlaps the pill
   by its own radius, so it reads as attached) and opens to its width on
   spring.glide; a removed chip shrinks back to that bead and is gone.
   The blur is 7, the prototype's 8 scaled to 36 from 40.

   Fit: the row is measured, never guessed. The chips stay laid out (only
   hidden) when merged, so the row's natural width is always the room they
   need, and the pill keeps both labels in one cell, so it never changes
   width. One ResizeObserver watches the room and the row.

   The count rolls per digit: each digit is a 0–9 column moved by
   --fc-d over --mu-morph, and the words around it stay put. */

import "../foundation.css";
import "./filter-chips.css";
import { animate } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { spring, useStill } from "../motion";
import { useSound } from "../sounds";

export type Filter = { id: string; label: string; value: string };
export type FilterChipsLabels = {
  add?: string;
  results?: string;
  counting?: string;
  merged?: string;
  remove?: string;
  clear?: string;
};

export type FilterChipsProps = Omit<ComponentProps<"div">, "children" | "onChange"> & {
  /** The filters on, in order (controlled). */
  filters?: Filter[];
  /** The filters on at first, when it keeps its own. */
  defaultFilters?: Filter[];
  /** Every change a person makes: a chip removed, or all cleared. */
  onFiltersChange?: (filters: Filter[]) => void;
  /** "+ Filter" was pressed: open your picker by the pill it hands you. */
  onAdd?: (pill: HTMLButtonElement) => void;
  /** How many results match; null while counting, left out to hide the line. */
  count?: number | null;
  /** Posts the filters as JSON in a form. */
  name?: string;
  /** Its words: add, results ("{count} results"), counting, merged ("{n} filters"), remove ("Remove {filter}"), clear. */
  labels?: FilterChipsLabels;
  /** Number format for the count, e.g. "en-US". */
  locale?: string;
  /** Plays a soft key when a chip is removed: true, or a volume 0–1. Off by default. */
  sound?: boolean | number;
};

const FC_PAD = 32; // the room's 16px each side
const fill = (s: string, k: string, v: string | number) => s.replace(`{${k}}`, String(v));

export function FilterChips({
  filters,
  defaultFilters,
  onFiltersChange,
  onAdd,
  count,
  name,
  labels,
  locale,
  sound,
  className,
  ref,
  ...rest
}: FilterChipsProps) {
  const still = useStill();
  const sfx = useSound(sound);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const row = useRef<HTMLDivElement>(null);
  const goo = useRef<HTMLDivElement>(null);
  const pill = useRef<HTMLButtonElement>(null);
  const chips = useRef(new Map<string, HTMLElement>());
  const blobs = useRef(new Map<string, HTMLElement>());
  const was = useRef(new Map<string, [number, number]>());
  const born = useRef(false);
  const id = useId().replace(/[^\w-]/g, "");
  const [mine, setMine] = useState(defaultFilters ?? []);
  const list = filters ?? mine;
  const [tight, setTight] = useState(false);
  const [menu, setMenu] = useState(false);
  const [, setFonts] = useState(0); // a font that lands late re-measures the buttons
  const L = {
    add: "Filter",
    results: "{count} results",
    counting: "Counting…",
    merged: "{n} filters",
    remove: "Remove {filter}",
    clear: "Clear all",
    ...labels,
  };
  const merged = tight && list.length > 0;
  if (menu && !merged) setMenu(false); // unmerged: its list is gone, and stays shut until pressed again
  const open = merged && menu;

  const change = (next: Filter[]) => {
    sfx("key");
    if (!filters) setMine(next);
    onFiltersChange?.(next);
  };

  /* widths are words: measure again when a font lands */
  useEffect(() => {
    const f = document.fonts;
    if (!f) return;
    const go = () => setFonts((n) => n + 1);
    f.ready.then(go);
    f.addEventListener("loadingdone", go);
    return () => f.removeEventListener("loadingdone", go);
  }, []);

  /* fit: merge when the row needs more room than there is */
  useEffect(() => {
    const r = root.current;
    const w = row.current;
    if (!r || !w) return;
    const ro = new ResizeObserver(() => setTight(w.offsetWidth + FC_PAD > r.clientWidth));
    ro.observe(r);
    ro.observe(w);
    return () => ro.disconnect();
  }, []);

  /* the goo follows the buttons: from where each shape was to where it is */
  useLayoutEffect(() => {
    const p = pill.current;
    const g = goo.current;
    if (!p || !g) return;
    /* a button's width follows its words: round each up, so every edge sits on a whole pixel
       (its laid-out width, which the list's opening scale doesn't touch) */
    const all = [...(root.current?.querySelectorAll("button") ?? [])];
    for (const el of all) el.style.minWidth = "";
    const ws = all.map((el) => Math.ceil(Number.parseFloat(getComputedStyle(el).width)));
    all.forEach((el, i) => {
      el.style.minWidth = `${ws[i]}px`;
    });
    const H = p.offsetHeight;
    (g.lastElementChild as HTMLElement).style.width = `${p.offsetWidth}px`;
    const bead: [number, number] = [p.offsetWidth - H, H];
    const how = still ? { duration: 0 } : spring.glide;
    /* mu-ok: the goo shapes take real widths (a scaled pill would lose its round ends) */
    const move = (el: Element, from: [number, number] | undefined, to: [number, number]) =>
      animate(el, { x: [from?.[0] ?? to[0], to[0]], width: [from?.[1] ?? to[1], to[1]] }, from ? how : { duration: 0 });
    const now = new Map<string, [number, number]>();
    for (const f of list) {
      const c = chips.current.get(f.id);
      const b = blobs.current.get(f.id);
      if (!c || !b) continue;
      const to: [number, number] = merged ? bead : [c.offsetLeft, c.offsetWidth];
      const from = was.current.get(f.id) ?? (born.current ? bead : undefined);
      now.set(f.id, to);
      if (b.style.width && from?.[0] === to[0] && from[1] === to[1]) continue;
      move(b, from, to);
      if (!merged && !still && from && from !== bead && from[0] !== to[0])
        animate(c, { x: [from[0] - to[0], 0] }, spring.glide);
    }
    for (const [k, from] of was.current)
      if (!now.has(k) && !still) {
        const ghost = g.insertBefore(document.createElement("i"), g.lastElementChild);
        move(ghost, from, bead).then(() => ghost.remove());
      }
    was.current = now;
    born.current = true;
  });

  /* the merged pill's list closes on Escape and on a press outside */
  useEffect(() => {
    if (!open) return;
    const out = (e: Event) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !root.current?.contains(e.target as Node)) {
        setMenu(false);
        if (e instanceof KeyboardEvent) pill.current?.focus();
      }
    };
    document.addEventListener("keydown", out);
    document.addEventListener("pointerdown", out);
    return () => {
      document.removeEventListener("keydown", out);
      document.removeEventListener("pointerdown", out);
    };
  }, [open]);

  const chip = (f: Filter, live: boolean) => (
    <button
      key={f.id}
      type="button"
      className="fc-chip"
      aria-label={fill(L.remove, "filter", `${f.label}: ${f.value}`)}
      ref={
        live
          ? (el) => {
              if (el) chips.current.set(f.id, el);
              else chips.current.delete(f.id);
            }
          : undefined
      }
      onClick={(e) => {
        if (e.currentTarget === document.activeElement) pill.current?.focus(); // keyboard: focus stays in the row
        change(list.filter((x) => x.id !== f.id));
      }}
    >
      {f.label}: {f.value}
      <svg viewBox="0 0 24 24" aria-hidden>
        <path d="M7 7l10 10M17 7 7 17" />
      </svg>
    </button>
  );

  const n = count == null ? "" : new Intl.NumberFormat(locale).format(count);
  const [pre, post] = L.results.split("{count}");
  return (
    <div
      {...rest}
      ref={root}
      data-mu
      data-slot="filter-chips"
      data-merged={merged ? "" : undefined}
      data-active={list.length}
      className={cn("filter-chips", className)}
      style={{ ...rest.style, "--fc-goo": `url(#fc${id})` } as CSSProperties}
    >
      <svg width="0" height="0" aria-hidden className="fc-defs">
        <filter id={`fc${id}`} x="-10%" y="-40%" width="120%" height="180%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="7" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -9" result="g" />
          <feComposite in="SourceGraphic" in2="g" operator="atop" />
        </filter>
      </svg>
      <div ref={row} className="fc-bar">
        <div ref={goo} className="fc-goo" aria-hidden>
          {list.map((f) => (
            <i
              key={f.id}
              ref={(el) => {
                if (el) blobs.current.set(f.id, el);
                else blobs.current.delete(f.id);
              }}
            />
          ))}
          <i className="fc-pill-body" />
        </div>
        <button
          ref={pill}
          type="button"
          className="fc-pill"
          aria-haspopup={merged ? "true" : undefined}
          aria-expanded={merged ? open : undefined}
          aria-controls={merged ? `fm${id}` : undefined}
          onClick={(e) => (merged ? setMenu(!open) : onAdd?.(e.currentTarget))}
        >
          <span aria-hidden={merged}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M12 6v12M6 12h12" />
            </svg>
            {L.add}
          </span>
          <span aria-hidden={!merged}>
            {fill(L.merged, "n", list.length)}
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="m7 10 5 5 5-5" />
            </svg>
          </span>
        </button>
        <div className="fc-chips" inert={merged}>
          {list.map((f) => chip(f, true))}
        </div>
      </div>
      {open && (
        <div id={`fm${id}`} className="fc-menu">
          {list.map((f) => chip(f, false))}
          <div className="fc-menu-foot">
            <button type="button" onClick={() => onAdd?.(pill.current as HTMLButtonElement)}>
              + {L.add}
            </button>
            <button type="button" onClick={() => change([])}>
              {L.clear}
            </button>
          </div>
        </div>
      )}
      {count !== undefined && (
        <p className="fc-count">
          <span className="sr-only" role="status">
            {count === null ? L.counting : fill(L.results, "count", n)}
          </span>
          <span aria-hidden>
            {count === null ? (
              L.counting
            ) : (
              <>
                {pre}
                <span className="fc-roll">
                  {[...n]
                    .map((ch, k) => ({ ch, place: n.length - k })) // a digit's place is its key, so it rolls
                    .map(({ ch, place }) =>
                      /\d/.test(ch) ? (
                        <span
                          key={place}
                          /* one digit of ten shows on purpose: the column rolls */
                          data-optical="cut"
                          className="fc-digit"
                          style={{ "--fc-d": ch } as CSSProperties}
                        >
                          <span>{"0\n1\n2\n3\n4\n5\n6\n7\n8\n9"}</span>
                        </span>
                      ) : (
                        <span key={place}>{ch}</span>
                      ),
                    )}
                </span>
                {post}
              </>
            )}
          </span>
        </p>
      )}
      {name && <input type="hidden" name={name} value={JSON.stringify(list)} />}
    </div>
  );
}
