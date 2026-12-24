"use client";
// @mu-release 1.0.0

/* ══ Search field ════════════════════════════════════════════
   Find on this page, or open a search: a field with a search glyph, the
   key that reaches it while it is empty (when the app gives it one), and
   a clear key once something is typed. Its root is a search landmark.

   Calm, one look: the core field's well at 32 (28 in a toolbar, 36 at
   the top of a page; 44 to a finger), its 16 glyph in ink-3 at the start,
   and at its end, at the field's even inset of 4, either the keycap that
   names its shortcut or a 24 ghost clear key: one slot, so the words
   never move when one swaps for the other. After it, the host's own `end`
   (a filter key, a find's "2 of 9" and its keys). Its focus is the field's own
   edge stepping up, never a ring.

   Keys: a page-wide shortcut is off unless the app asks for one
   (`shortcut="k"`): then ⌘K on an Apple device, Ctrl K elsewhere, puts you
   in it from anywhere, with what you typed selected, and its keycap names
   the platform's key (drawn only once it is known, never in a server
   render). Esc clears the words first, then leaves the field; Enter calls
   `onSearch`. The clear key is out of the Tab order (the field keeps
   focus when you press it), as the core combobox's is; a disabled or
   read-only field has none, and Esc leaves its words alone.

   Expanding: for a crowded top bar or a phone's header, a 32 ghost key
   with the glyph opens into the field in place. The field lies over the
   key and what sits before it, anchored at the key's end, so nothing in
   the bar moves; it is revealed from the key's edge outward (a clip, on
   the travel curve, in --mu-morph; at once under reduced motion), and
   the field takes focus. Esc with nothing typed, the close key, or
   leaving it empty folds it back, and focus returns to the key. Its
   width is --mu-search-field-open: the core's 320, or the bar's room
   before the key's end if that is less, so it never runs off the bar or a
   phone; where it would leave the bar under 8em beside it, it covers the
   whole bar. */

import "../core/tokens.css";
import "./search-field.css";
import {
  type ComponentProps,
  forwardRef,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import { Field } from "../core/field/Field";
import { usePhone } from "../core/float";
import { Icon } from "../core/icon/Icon";
import { Search, X } from "../core/icon/icons";
import { composing, focusBy, keyTaken } from "../core/input";
import { Key } from "../core/key/Key";
import { Keycap } from "../core/keycap/Keycap";
import { useWords } from "../core/language";

export type SearchFieldLabels = {
  /** The field's name and its placeholder. */
  search: string;
  /** The clear key's name. */
  clear: string;
  /** Expanding: the key that opens it. */
  open: string;
  /** Expanding: the key that folds it. */
  close: string;
  /** The modifier the keycap shows before the shortcut's letter; left out, the platform's (⌘ on an Apple device,
   * else Ctrl). */
  mod?: string;
};
const LABELS: SearchFieldLabels = {
  search: "Search",
  clear: "Clear search",
  open: "Search",
  close: "Close search",
};

/** The steps the field is drawn at: 28 in a toolbar, 32 (the default), 36 at the top of a page. */
export const SEARCH_FIELD_SIZES = [28, 32, 36] as const;

export type SearchFieldProps = Omit<
  ComponentProps<"input">,
  "ref" | "value" | "defaultValue" | "onChange" | "size" | "type" | "children"
> & {
  /** What is typed (controlled, with onValueChange). */
  value?: string;
  /** What is typed at first (uncontrolled). */
  defaultValue?: string;
  /** Every change, as it is typed, and "" when it is cleared. */
  onValueChange?: (value: string) => void;
  /** Enter: search for what is typed. */
  onSearch?: (value: string) => void;
  /** Its height on the ladder: 28, 32 (the default) or 36; 44 to a finger. */
  size?: (typeof SEARCH_FIELD_SIZES)[number];
  /** A page-wide shortcut, off by default: a letter that, with ⌘ on an Apple device (Ctrl elsewhere), puts you in the
      field from anywhere, and shows its keycap. Give one only where your app owns that key (Ctrl K is a browser's own
      search key); false or left out binds none and shows no keycap. */
  shortcut?: string | false;
  /** A key that opens into the field in place, for a crowded bar or a phone's header. */
  expanding?: boolean;
  /** Expanding: open (controlled, with onOpenChange). */
  open?: boolean;
  /** Expanding: open at first. */
  defaultOpen?: boolean;
  /** Expanding: hears it open and fold. */
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<SearchFieldLabels>;
  /** The root is a search landmark, named as the field is; false draws a plain box, for a filter inside a table or a
   * list that is not the page's search. */
  landmark?: boolean;
  /** Yours, at the field's end after its own key: a filter key, or a find's "2 of 9" with its previous and next keys.
   *  Words in 13/18 ink-3; a key in it is the field's less 8 tall with the concentric corner, 4 after the clear key. */
  end?: ReactNode;
  /** Goes to the root (the input takes every other prop and the ref). */
  className?: string;
};

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

// a bar an expanding field measures its room in (a container round it counts too)
const BAR = 'header, [role="banner"], [role="toolbar"], [data-slot="toolbar"], [data-slot="card-header"]';
const barOf = (el: HTMLElement) => {
  let bar = el.parentElement;
  while (
    bar &&
    bar !== document.documentElement &&
    !bar.matches(BAR) &&
    getComputedStyle(bar).containerType === "normal"
  )
    bar = bar.parentElement;
  return bar;
};
// the platform's modifier, read in the browser only: null in a server render and while hydrating, so no keycap is
// drawn that the browser would then contradict
const never = () => () => {};
const apple = () => /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
const platformMod = () => (apple() ? "⌘" : "Ctrl");
const capOf = (mod: string, key: string) => (mod.length > 1 ? `${mod}+${key}` : `${mod}${key}`);

// the shortcut as the platform presses it: ⌘ on an Apple device, Ctrl elsewhere, with the letter, folded to lower case
const isShortcut = (e: globalThis.KeyboardEvent, letter: string) =>
  (apple() ? e.metaKey && !e.ctrlKey : e.ctrlKey && !e.metaKey) &&
  !e.altKey &&
  !e.shiftKey &&
  e.key.toLowerCase() === letter;

export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  {
    value,
    defaultValue = "",
    onValueChange,
    onSearch,
    size = 32,
    shortcut = false,
    expanding = false,
    open: openGiven,
    defaultOpen = false,
    onOpenChange,
    labels: given,
    landmark = true,
    end: hostEnd,
    className,
    placeholder,
    onKeyDown,
    onBlur,
    id,
    ...rest
  },
  ref,
) {
  const L = useWords("search-field", LABELS, given);
  // a phone has no keyboard to press ⌘K on: no keycap there
  const phone = usePhone();
  const known = useSyncExternalStore(never, platformMod, () => null);
  const mod = given?.mod ?? known;
  // a field that can't be changed: no clear key, and Esc leaves its words alone
  const locked = !!rest.disabled || !!rest.readOnly;
  const input = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => input.current as HTMLInputElement);
  const opener = useRef<HTMLButtonElement | HTMLAnchorElement>(null);
  const root = useRef<HTMLElement>(null);
  const slot = useRef<HTMLSpanElement>(null);
  const auto = useId();
  const fid = id ?? auto;

  const [own, setOwn] = useState(defaultValue);
  const words = value ?? own;
  const set = (v: string) => {
    if (value === undefined) setOwn(v);
    onValueChange?.(v);
  };

  const [ownOpen, setOwnOpen] = useState(!expanding || defaultOpen);
  const open = openGiven ?? ownOpen;
  const shown = !expanding || open;
  // folded, the field is neither reached nor read (set through the ref: React 18 neither types nor passes inert)
  useIso(() => {
    if (slot.current) slot.current.inert = !shown;
  }, [shown]);
  // an opening that a person asked for takes focus once the field is drawn; the first render's never does
  const asked = useRef(false);
  const setOpen = (o: boolean) => {
    asked.current = true;
    if (openGiven === undefined) setOwnOpen(o);
    onOpenChange?.(o);
  };
  useEffect(() => {
    if (!asked.current) return;
    asked.current = false;
    focusBy(open ? input.current : opener.current);
  }, [open]);

  // the app's shortcut, if it gave one, from anywhere: into the field (opened, if it folds), what is typed selected
  const letter = shortcut ? shortcut.toLowerCase() : "";
  const latest = useRef({ expanding, open, setOpen });
  useIso(() => {
    latest.current = { expanding, open, setOpen };
  });
  useEffect(() => {
    if (!letter) return;
    const down = (e: globalThis.KeyboardEvent) => {
      // never under a layer that is not its own (a dialog open over the page), nor a key another handler took; from a
      // field it still works (a modified key types nothing)
      if (keyTaken(e, { fields: false, mine: input.current }) || !isShortcut(e, letter)) return;
      e.preventDefault();
      const now = latest.current;
      if (now.expanding && !now.open) now.setOpen(true);
      else {
        focusBy(input.current);
        input.current?.select();
      }
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [letter]);

  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || composing(e)) return;
    if (e.key === "Escape") {
      e.preventDefault();
      // the words first, then the fold: each Esc this field uses stops here, so the dialog or popover round it stays
      // open (Base UI's own Esc does not read defaultPrevented); a bare Esc only leaves the field, and goes on
      if (words && !locked) {
        e.stopPropagation();
        set("");
      } else if (expanding && open) {
        e.stopPropagation();
        setOpen(false);
      } else input.current?.blur();
    } else if (e.key === "Enter") {
      onSearch?.(words);
    }
  };

  const clear = () => {
    if (locked) return;
    set("");
    focusBy(input.current);
  };
  const close = () => {
    set("");
    setOpen(false);
  };
  // expanding: the field's room is the bar it sits in, from the bar's content start to the key's end, so it never runs
  // off the bar or the screen. The bar is the nearest bar or container round the key (a header, a toolbar, a card's
  // head, any query container), else the page: never the key's own cluster of actions, so the field opens as wide as
  // 100cqi let it before. Where the bar would keep less than 8em beside it (a phone's header), the field covers the
  // bar's whole width (data-cover). Measured while it is open, and again as the bar resizes
  useIso(() => {
    const el = root.current;
    if (!expanding || !el) return;
    const bar = barOf(el);
    if (!bar) return;
    const fit = () => {
      const b = bar.getBoundingClientRect();
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(bar);
      const rtl = getComputedStyle(el).direction === "rtl";
      const room = rtl
        ? b.right - Number.parseFloat(cs.paddingRight) - r.left
        : r.right - b.left - Number.parseFloat(cs.paddingLeft);
      el.style.setProperty("--mu-search-field-room", `${Math.max(0, Math.floor(room))}px`);
      delete el.dataset.cover;
      const w = slot.current?.getBoundingClientRect().width ?? room;
      if (room - w < 8 * Number.parseFloat(getComputedStyle(el).fontSize)) el.dataset.cover = "";
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(bar);
    return () => ro.disconnect();
  }, [expanding]);
  // an empty field folds when focus leaves it for somewhere outside; focus stays where it went
  const leave = useRef(() => {});
  useIso(() => {
    leave.current = () => {
      if (!expanding || !open || words) return;
      if (openGiven === undefined) setOwnOpen(false);
      onOpenChange?.(false);
    };
  });
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const out = (e: FocusEvent) => {
      if (!el.contains(e.relatedTarget as Node | null)) leave.current();
    };
    el.addEventListener("focusout", out);
    return () => el.removeEventListener("focusout", out);
  }, []);

  const ownKey =
    words && !locked ? (
      <Key
        size={24}
        intent="ghost"
        icon={<Icon icon={X} size={14} />}
        label={L.clear}
        tabIndex={-1}
        onPointerDown={(e) => e.preventDefault()}
        onClick={clear}
      />
    ) : expanding ? (
      <Key
        size={24}
        intent="ghost"
        icon={<Icon icon={X} size={14} />}
        label={L.close}
        tabIndex={-1}
        onPointerDown={(e) => e.preventDefault()}
        onClick={close}
      />
    ) : letter && mod && !phone ? (
      // a key and its modifier read left to right in every script, so ⌘K never turns to K⌘
      <Keycap aria-hidden="true" dir="ltr">
        {capOf(mod, letter.toUpperCase())}
      </Keycap>
    ) : null;
  // the host's end comes after the field's own key, so its keys never move as the clear key comes and goes
  const end =
    hostEnd != null ? (
      <>
        {ownKey}
        <span className="mu-search-field-end">{hostEnd}</span>
      </>
    ) : (
      ownKey
    );

  // the search landmark's own element (2023 in every engine we ship to), named as the field is; a plain box when it is
  // not the page's search
  const Root = landmark ? "search" : "div";
  return (
    <Root
      ref={root as RefObject<HTMLDivElement>}
      aria-label={landmark ? (rest["aria-label"] ?? L.search) : undefined}
      data-mu-system
      data-slot="search-field"
      data-expanding={expanding || undefined}
      data-open={(expanding && open) || undefined}
      data-size={size}
      className={cn("mu-search-field", className)}
    >
      {expanding && (
        <Key
          ref={opener}
          size={size === 36 ? 36 : 32}
          intent="ghost"
          icon={<Icon icon={Search} />}
          label={L.open}
          aria-expanded={open}
          aria-controls={fid}
          className="mu-search-field-opener"
          onClick={() => setOpen(true)}
        />
      )}
      <span ref={slot} className="mu-search-field-slot">
        <Field
          {...rest}
          ref={input}
          id={fid}
          size={size}
          type="text"
          role="searchbox"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          spellCheck={false}
          aria-label={rest["aria-label"] ?? L.search}
          aria-keyshortcuts={
            letter && known ? `${known === "⌘" ? "Meta" : "Control"}+${letter.toUpperCase()}` : undefined
          }
          placeholder={placeholder ?? L.search}
          value={words}
          onChange={(e) => set(e.target.value)}
          onKeyDown={keys}
          onBlur={onBlur}
          start={<Icon icon={Search} />}
          end={end}
          className="mu-search-field-box"
        />
      </span>
    </Root>
  );
});
