"use client";
// @mu-release 1.0.0

/* ══ List ══════════════════════════════════════════════════
   Rows a person moves through by keys: one tab stop (the current row,
   else the one focused last, else the first), ↑ ↓ to the row before or
   after, Home and End to the ends, PageUp and PageDown a view's worth
   (stopping at the ends), and typing a row's first letters jumps to it
   (case and accents folded, again after 750ms, never mid-IME). A row is a button, or a link with `href`; it is 36 with
   a 24 avatar and 32 with a 16 icon (`size={32}`), 62 with a second line under its words (`line`), 44 to a finger, 32
   and 28 under data-density="compact", radius 8 so it sits concentric at
   a card's 8 inset. Current is a 6% wash (never a colour), hover 3%, and
   keyboard focus an inset ring; each wash fades on its own and nothing
   travels between rows. With `select="many"` it is a listbox: a box in
   front of each row, picked rows on a 3% wash. An off row is at 0.45
   and says why at its end (its description too). ListEmpty says what to do, with one key.

   useRoving gives the same keys to any container (a toolbar, an
   accordion's heads): one stop (or, with `each`, every item its own),
   the arrows of its orientation (turned in a right-to-left page), Home,
   End, wrapping if asked. `orientation: "wrapped"` (List's `wrapped`)
   is for tiles that run along a line and wrap: ← → along, ↑ ↓ to the
   tile above or below by its measured place, Home and End to the ends
   of the tile's own line.

   With `field` (a command bar's search) the field drives the list and
   keeps the focus: ↑ ↓ move the active row from the field, Home and End
   to the ends, Enter presses it; the field names it (a combobox, with
   aria-activedescendant), it wears the menu's 6% wash, it scrolls into
   view, and typing puts the first row back under the keys. The field
   may be a textarea (a mention picker under @), and with `tabTakes`
   Tab presses the active row too. A row's `after` stands after its
   press, as `grip` stands before it (a ⋯ key for the row's menu). */

import "../tokens.css";
import "./list.css";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  type RefObject,
  useCallback,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import { CheckboxBox } from "../checkbox/Checkbox";
import { composing, focusBy } from "../input";
import type { Step } from "../key/Key";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export type RovingOptions = {
  /** What the keys move between, inside the container. */
  items?: string;
  /** "wrapped": tiles along a line that wraps; ↑ ↓ go to the tile above or below, where it is drawn. */
  orientation?: "vertical" | "horizontal" | "wrapped";
  /** At an end the next key goes round to the other end. */
  wrap?: boolean;
  /** Typing a row's first letters moves to it. */
  typeahead?: boolean;
  /** Every item keeps its own Tab stop (an accordion's heads); the keys still move between them. */
  each?: boolean;
  /** A key on an item, heard before the keys move: preventDefault keeps it from moving or typing ahead (a row's own
   *  E to archive, Delete). */
  onKey?: (e: KeyboardEvent, item: HTMLElement) => void;
  /** `onKey` also hears a key held with ⌘, Ctrl or Alt (⌘A, ⌘C), which the keys that move never take. */
  held?: boolean;
};

/** One tab stop for a container: its arrows, Home and End move the focus; the last focused keeps the stop.
 *  It listens on the container itself, so the container keeps its own handlers. */
export function useRoving(ref: RefObject<HTMLElement | null>, o: RovingOptions = {}) {
  const opts = useRef(o);
  useIso(() => {
    opts.current = o;
  });
  const all = useCallback(
    () =>
      [...(ref.current?.querySelectorAll<HTMLElement>(opts.current.items ?? "[data-rove]") ?? [])].filter(
        (e) => !e.closest("[inert],[hidden]") && !(e as HTMLButtonElement).disabled,
      ),
    [ref],
  );
  // exactly one holds the stop: the one focused last, else the current one, else the first
  useIso(() => {
    if (opts.current.each) return;
    const list = all();
    const held =
      list.find((e) => e.dataset.roveHeld != null) ??
      list.find((e) =>
        e.matches("[aria-current]:not([aria-current=false]),[aria-selected=true],[aria-checked=true]"),
      ) ??
      list[0];
    for (const e of list) e.tabIndex = e === held ? 0 : -1;
  });
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const typed = { text: "", at: 0 };
    const focus = (e: FocusEvent) => {
      if (opts.current.each) return;
      const list = all();
      if (!list.includes(e.target as HTMLElement)) return;
      for (const x of list) {
        x.tabIndex = x === e.target ? 0 : -1;
        x.toggleAttribute("data-rove-held", x === e.target);
      }
    };
    const key = (e: KeyboardEvent) => {
      // an IME composing owns the keys (composing reads isComposing, and keyCode 229 where a browser says only that)
      if (e.defaultPrevented || composing(e)) return;
      const o = opts.current;
      const mod = e.altKey || e.ctrlKey || e.metaKey;
      if (mod && !o.held) return;
      const list = all();
      const at = list.indexOf(e.target as HTMLElement);
      if (at < 0) return;
      o.onKey?.(e, list[at] as HTMLElement);
      if (mod || e.defaultPrevented) return;
      const n = list.length;
      const tiles = o.orientation === "wrapped";
      const across = tiles || o.orientation === "horizontal";
      const rtl = across && getComputedStyle(box).direction === "rtl";
      const by =
        ({ ArrowDown: 1, ArrowUp: -1 } as Record<string, number>)[across ? "" : e.key] ??
        ({ ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1 } as Record<string, number>)[across ? e.key : ""];
      let to = e.key === "Home" ? 0 : e.key === "End" ? n - 1 : -1;
      if (tiles) {
        // tiles: where each is drawn says which share a line, and which sits above or below
        const drawn = list.map((x) => x.getBoundingClientRect());
        const me = drawn[at] as DOMRect;
        const off = (r: DOMRect) => (r.top - me.top) / me.height;
        const line = (r: DOMRect) => Math.abs(off(r)) < 0.5;
        const down = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
        if (to >= 0) to = to ? drawn.findLastIndex(line) : drawn.findIndex(line);
        // the nearest line that way, then the tile whose middle is nearest this one's
        let near = 1 / 0;
        drawn.forEach((r, i) => {
          const far = off(r) * down * 1e4 + Math.abs(r.left + r.right - me.left - me.right);
          if (off(r) * down >= 0.5 && far < near) {
            near = far;
            to = i;
          }
        });
      }
      // a view's worth: as many rows as the scroller (or the window) shows, stopping at the ends
      const page = ({ PageDown: 1, PageUp: -1 } as Record<string, number>)[across ? "" : e.key];
      if (page) {
        let port: HTMLElement | null = box;
        while (port && !(port.scrollHeight > port.clientHeight && /auto|scroll/.test(getComputedStyle(port).overflowY)))
          port = port.parentElement;
        const tall = list[at]?.getBoundingClientRect().height || 1;
        const fit = Math.max(1, Math.floor((port?.clientHeight ?? innerHeight) / tall) - 1);
        to = Math.max(0, Math.min(n - 1, at + page * fit));
      } else if (by) to = o.wrap ? (at + by + n) % n : Math.max(0, Math.min(n - 1, at + by));
      else if (o.typeahead && e.key.length === 1 && e.key !== " ") {
        // the letters typed within 750ms, case and accents folded, matched from the row after this one round to it
        const fold = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase();
        typed.text = (e.timeStamp - typed.at < 750 ? typed.text : "") + fold(e.key);
        typed.at = e.timeStamp;
        const words = (x: HTMLElement) => fold((x.querySelector("[data-words]") ?? x).textContent?.trim() ?? "");
        const from = typed.text.length > 1 ? at : at + 1;
        for (let i = 0; i < n && to < 0; i++) {
          const x = list[(from + i) % n];
          if (x && words(x).startsWith(typed.text)) to = (from + i) % n;
        }
      }
      if (to < 0) return;
      e.preventDefault();
      // its ring shows (the last input was a key), and a row out of the scroller's view comes into it
      focusBy(list[to], { preventScroll: false });
    };
    box.addEventListener("focusin", focus);
    box.addEventListener("keydown", key);
    return () => {
      box.removeEventListener("focusin", focus);
      box.removeEventListener("keydown", key);
    };
  }, [ref, all]);
}

export type ListProps = Omit<ComponentPropsWithoutRef<"div">, "role"> & {
  /** What the list is, for a screen reader ("Agents"). */
  label?: string;
  /** "many": a listbox where rows are picked, a box in front of each. */
  select?: "one" | "many";
  /** Round from the last row to the first. */
  wrap?: boolean;
  /** Its rows are tiles along a line that wraps: ← → move along, ↑ ↓ to the tile above or below, Home and End to
   *  the line's ends. The tiles' own look and sizes are yours. */
  wrapped?: boolean;
  /** Typing a row's first letters moves to it (true); false where the rows take letters of their own. */
  typeahead?: boolean;
  /** A key on a row, heard before the list moves: call preventDefault to keep it (E to archive, Delete to remove). */
  onRowKey?: (e: KeyboardEvent, row: HTMLElement) => void;
  /** `onRowKey` also hears a key held with ⌘, Ctrl or Alt (⌘A to pick every row, ⌘C to copy). */
  held?: boolean;
  /** The field that drives it (a command bar's search), which keeps the focus: ↑ ↓ Home End move the active row from
   *  the field, Enter presses it, the field names it (aria-activedescendant) and it scrolls into view. One choice. */
  field?: RefObject<HTMLInputElement | HTMLTextAreaElement | null>;
  /** With `field`: Tab presses the active row too, as Enter does (a mention picker); Shift+Tab still leaves. */
  tabTakes?: boolean;
};

// under a field that drives the list: each row is an option the field points at, never a stop of its own
const Driven = createContext(false);

export const List = forwardRef<HTMLDivElement, ListProps>(function List(
  { label, select = "one", wrap, wrapped, typeahead = true, onRowKey, held, field, tabTakes, className, ...rest },
  ref,
) {
  const el = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLDivElement);
  useRoving(el, { wrap, typeahead, onKey: onRowKey, held, orientation: wrapped ? "wrapped" : undefined });
  const many = select === "many";
  const lid = useId();
  const id = rest.id ?? (field ? lid : undefined);
  useDriven(el, many ? undefined : field, id, wrap, tabTakes);
  const own = {
    "data-slot": "list",
    ...rest,
    "data-mu-system": "core",
    "aria-label": label,
    "data-select": select,
    "data-wrapped": wrapped || undefined,
    "aria-orientation": wrapped && many ? ("horizontal" as const) : undefined,
    id,
    className: cn("mu-list", className),
  };
  // a listbox where rows are picked; a list of rows that act otherwise; under a field, the options it points at
  return many ? (
    <div {...own} ref={el} role="listbox" aria-multiselectable="true" tabIndex={-1} />
  ) : (
    <Driven.Provider value={!!field}>
      <ul
        {...(own as ComponentPropsWithoutRef<"ul">)}
        role={field ? "listbox" : undefined}
        ref={el as RefObject<HTMLUListElement | null>}
      />
    </Driven.Provider>
  );
});

/* the field drives the list: the active row is a place in the rows (typing puts it back at the first, as the rows
   change under the keys), drawn by data-active and aria-selected, named by the field's aria-activedescendant */
type Drive = { at: number; shown?: string };
function paint(box: HTMLElement | null, f: HTMLElement | null | undefined, d: Drive) {
  const rows = [...(box?.querySelectorAll<HTMLElement>("[data-rove]") ?? [])];
  if (!f) return rows;
  d.at = Math.max(0, Math.min(d.at, rows.length - 1));
  const now = rows[d.at];
  for (const r of rows) {
    r.tabIndex = -1;
    r.toggleAttribute("data-active", r === now);
    r.setAttribute("aria-selected", String(r === now));
  }
  if (now?.id) f.setAttribute("aria-activedescendant", now.id);
  else f.removeAttribute("aria-activedescendant");
  // the row Enter would press is always the one in view, once the field is in use
  if (now && now.id !== d.shown && document.activeElement === f) now.scrollIntoView?.({ block: "nearest" });
  d.shown = now?.id;
  return rows;
}

function useDriven(
  box: RefObject<HTMLElement | null>,
  field: RefObject<HTMLInputElement | HTMLTextAreaElement | null> | undefined,
  id: string | undefined,
  wrap?: boolean,
  tab?: boolean,
) {
  const drive = useRef<Drive>({ at: 0 });
  useIso(() => {
    paint(box.current, field?.current, drive.current);
  });
  useEffect(() => {
    const f: HTMLElement | null | undefined = field?.current;
    if (!f) return;
    const d = drive.current;
    const was = ["role", "aria-autocomplete", "aria-expanded"].map((a) => [a, f.getAttribute(a)] as const);
    f.setAttribute("role", "combobox");
    f.setAttribute("aria-autocomplete", "list");
    f.setAttribute("aria-expanded", "true");
    if (id) f.setAttribute("aria-controls", id);
    const typed = () => {
      d.at = 0;
      paint(box.current, f, d);
    };
    const key = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented || composing(e)) return;
      const rows = paint(box.current, f, d);
      const n = rows.length;
      if (!n) return;
      if (e.key === "Enter" || (tab && e.key === "Tab" && !e.shiftKey)) rows[d.at]?.click();
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        const by = e.key === "ArrowDown" ? 1 : -1;
        d.at = wrap ? (d.at + by + n) % n : Math.max(0, Math.min(n - 1, d.at + by));
      } else if (e.key === "Home" || e.key === "End") d.at = e.key === "Home" ? 0 : n - 1;
      else return;
      e.preventDefault();
      paint(box.current, f, d);
    };
    f.addEventListener("input", typed);
    f.addEventListener("keydown", key);
    return () => {
      f.removeEventListener("input", typed);
      f.removeEventListener("keydown", key);
      for (const [a, v] of was) {
        if (v == null) f.removeAttribute(a);
        else f.setAttribute(a, v);
      }
      f.removeAttribute("aria-controls");
      f.removeAttribute("aria-activedescendant");
    };
  }, [box, field, id, wrap, tab]);
}

/** The steps of the ladder a row is drawn at. */
export const LIST_SIZES = [32, 36] as const satisfies readonly Step[];

export type ListItemProps = Omit<ComponentPropsWithoutRef<"button">, "children"> & {
  /** The row's words. */
  children: ReactNode;
  /** What leads: a 24 avatar (size 36) or a 16 icon (size 32). */
  lead?: ReactNode;
  /** A quieter word after them (13, meta). */
  sub?: ReactNode;
  /** A second line under the words (13, ink-3): the row takes the ladder's 62 (52 compact), its lead on a 36 row's
   *  inset (a command bar's hit with its line); long words and line wrap whole and the row grows. The row is named by its words (and its end); the line is
   *  its description. */
  line?: ReactNode;
  /** What closes the row: a time, a count, a chevron (13, tabular). */
  end?: ReactNode;
  /** Its height on the ladder: 36 (an avatar) or 32 (an icon); 32 and 28 under data-density="compact". A pick row
      is 36 at either: its box sits at the row's radius from every edge, on the straight edge, where its corner is
      concentric. */
  size?: (typeof LIST_SIZES)[number];
  /** The row the person is on: a 6% wash. */
  current?: boolean;
  /** In a list with select="many": picked. */
  selected?: boolean;
  /** Why it can't be used now (with `disabled`): said at the row's end. */
  reason?: string;
  /** A link in the row's look. */
  href?: string;
  /** What stands before the row, outside its press (the core ListGrip a person moves it by). */
  grip?: ReactNode;
  /** What stands after the row, outside its press (a ⋯ key for the row's own menu). */
  after?: ReactNode;
};

export const ListItem = forwardRef<HTMLButtonElement, ListItemProps>(function ListItem(
  {
    children,
    lead,
    sub,
    line,
    end,
    size = 36,
    current,
    selected,
    disabled,
    reason,
    href,
    grip,
    after,
    id,
    className,
    onClick,
    ...rest
  },
  ref,
) {
  const driven = useContext(Driven);
  const pick = selected !== undefined;
  const now = current || rest["aria-current"] || undefined;
  const why = disabled && reason ? reason : undefined;
  // the reason at the row's end is the eye's; a screen reader hears it as the row's description (aria-describedby to a
  // hidden line, which Safari reads too), never inside the row's name
  const rid = useId();
  const two = line != null;
  const Tag = (href != null ? "a" : "button") as "button";
  const row = (
    <Tag
      data-slot="list-item"
      {...rest}
      {...(href != null ? { href: disabled ? undefined : href } : { type: "button" as const })}
      ref={ref}
      // under a field that drives the list, the option it points at by id
      id={id ?? (driven ? `${rid}o` : undefined)}
      data-rove=""
      data-size={size}
      data-line={line != null || undefined}
      data-pick={pick || undefined}
      role={pick || driven ? "option" : href != null && disabled ? "link" : rest.role}
      aria-selected={pick ? selected : undefined}
      aria-current={now}
      data-current={(now && now !== "false") || undefined}
      aria-disabled={disabled || undefined}
      // with a line, the row is named by its words (and its end) and the line is its description, a sentence that
      // may wrap, as a title over its description is
      aria-labelledby={rest["aria-labelledby"] ?? (two ? cn(`${rid}w`, !why && end != null && `${rid}e`) : undefined)}
      aria-describedby={cn(rest["aria-describedby"], two && `${rid}l`, why && rid) || undefined}
      className={cn("mu-list-item", className)}
      onClick={(e) => (disabled ? e.preventDefault() : onClick?.(e))}
    >
      {pick && <CheckboxBox checked={!!selected} />}
      {lead}
      {two ? (
        <span className="mu-list-two">
          <span className="mu-list-words" data-words="" id={`${rid}w`}>
            {children}
          </span>
          <span className="mu-list-line" id={`${rid}l`}>
            {line}
          </span>
        </span>
      ) : (
        <span className="mu-list-words" data-words="">
          {children}
        </span>
      )}
      {sub != null && <span className="mu-list-sub">{sub}</span>}
      {(why ?? end) != null && (
        <span className="mu-list-end" id={two && !why ? `${rid}e` : undefined}>
          {why ? (
            <span className="mu-list-sub" aria-hidden="true">
              {why}
            </span>
          ) : typeof end === "string" || typeof end === "number" ? (
            // plain words take the sub's cut and baseline, so a long one ends in an ellipsis
            <span className="mu-list-sub">{end}</span>
          ) : (
            end
          )}
        </span>
      )}
      {why && (
        <span id={rid} hidden>
          {why}
        </span>
      )}
    </Tag>
  );
  return pick ? (
    row
  ) : (
    <li className="mu-list-li" role={driven ? "none" : undefined} data-after={after != null || undefined}>
      {grip}
      {row}
      {after}
    </li>
  );
});

export type ListEmptyProps = ComponentPropsWithoutRef<"div"> & {
  title: ReactNode;
  hint?: ReactNode;
  /** The one key that fixes it. */
  action?: ReactNode;
};

/** What an empty list says: what to do, with one key. */
export const ListEmpty = forwardRef<HTMLDivElement, ListEmptyProps>(function ListEmpty(
  { title, hint, action, className, ...rest },
  ref,
) {
  return (
    <div data-slot="list-empty" {...rest} ref={ref} data-mu-system="core" className={cn("mu-list-empty", className)}>
      <div className="mu-list-empty-title">{title}</div>
      {hint != null && <div className="mu-list-empty-hint">{hint}</div>}
      {action != null && <div className="mu-list-empty-key">{action}</div>}
    </div>
  );
});
