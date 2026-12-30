"use client";
// @mu-release 1.0.0

/* ══ Menu ══════════════════════════════════════════════════
   The actions for a thing, opened from a key (⋯, a row's menu, a
   header's): the float, 200 to 288 wide, its rows 32 tall (44 to a
   finger) at a concentric corner of 8 (14 - 6). A row is a 16 glyph in
   ink-2 and words 14/20 at 500; its end holds a keycap (`shortcut`), a
   check, a submenu's chevron or, on an off row, its reason in ink-3.
   Under the pointer or the keyboard a row takes a 6% wash (10% pressed);
   each row fades its own, nothing travels between rows. Danger is
   cherry words with a 9% cherry wash. A group's label is 28 (12/16 in
   ink-3); a hairline sits between sets.

   It opens from its trigger in the float's motion and its rows rise 6,
   --mu-stagger apart (on open only); a close during the open reverses
   from where it is. A submenu opens on hover after 100ms or on →, its
   first row level with its parent's; to a finger on a phone it drills
   in place over its parent, with a row to go back. Esc closes and focus
   goes back to the trigger. */

import "../tokens.css";
// the float's sheet first, so the menu's own rules (a drilled parent's card stepping aside) come after it
import "../float";
import "./menu.css";
import { Menu as Base } from "@base-ui/react/menu";
import {
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useId,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import { carry, clearOf, giveBack, PLACE, settle, useOpen, usePhone } from "../float";
import { composing, dragShut, FOOT, focusBy, type KeyLike } from "../input";
import { Keycap } from "../keycap/Keycap";

const glyph = (d: string, cls?: string) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className={cls}>
    <path d={d} />
  </svg>
);
/** The check at the end of a chosen row, in ink (a menu's, a select's, a combobox's). */
export const CHECK = glyph("M3.5 8.5l3 3 6-7", "mu-menu-check");
const CHEVRON = glyph("M6 4l4 4-4 4");
const BACK = glyph("M10 4L6 8l4 4");

/** Numbers a list's rows (--mu-i), so they rise one after another as its float opens; from the ninth on they rise
 * together, so a long list never trickles in. */
export function stagger(el: HTMLElement | null) {
  el?.querySelectorAll<HTMLElement>(".mu-menu-item").forEach((r, i) => {
    r.style.setProperty("--mu-i", `${Math.min(i, 8)}`);
  });
}

/** PageUp and PageDown in a list's float: a view's worth of rows, stopping at the ends (no wrap). Home and End are
 * the list's own. */
export function pageKeys(e: KeyLike & { key: string; currentTarget: HTMLElement; preventDefault: () => void }) {
  if (composing(e)) return;
  const by = { PageDown: 1, PageUp: -1 }[e.key];
  const rows = [...e.currentTarget.querySelectorAll<HTMLElement>(".mu-menu-item:not([data-disabled])")];
  const [first] = rows;
  if (!by || !first) return;
  e.preventDefault();
  const at = rows.findIndex((r) => r.hasAttribute("data-highlighted"));
  const step = Math.max(1, Math.floor(e.currentTarget.clientHeight / first.offsetHeight) - 1);
  const to = Math.max(0, Math.min(rows.length - 1, Math.max(0, at) + by * step));
  // the list scrolls to it: a page key may land past the edge of the view
  focusBy(rows[to], { preventScroll: false });
}

/** A popup's keys while an input method composes belong to it: no row moves, picks or closes (capture, so the
 * row's own handler never sees them). */
export const hush = (e: KeyLike & { stopPropagation: () => void }) => {
  if (composing(e)) e.stopPropagation();
};

/** One ref for a float's popup: the forwarded one, the trigger's level carried over, and the rows numbered. */
export function popupRef<T extends HTMLElement>(ref: ForwardedRef<T>, from: RefObject<Element | null>) {
  return (el: T | null) => {
    carry(from.current, el);
    stagger(el);
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };
}

// a submenu stays this long after the pointer leaves its row, on top of the path kept open toward it
const SUB_CLOSE = 200;

export type MenuProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  /** What opens it: one element that takes a ref (a Key). */
  trigger: ReactElement;
  /** The rows: MenuItem, MenuCheckboxItem, MenuRadioGroup, MenuGroup, MenuSub, MenuSeparator. */
  children: ReactNode;
  /** Open, when you hold it (with onOpenChange). */
  open?: boolean;
  /** Open on first render, then it opens and closes on its own. */
  defaultOpen?: boolean;
  /** Called with the next open state: the trigger, a pick, Escape or a click outside. */
  onOpenChange?: (open: boolean) => void;
  /** Below the trigger (the default) or above it; or beside it, at its end or start (a rail's key, whose menu opens
   *  into the page). It flips when there is no room. */
  side?: "top" | "bottom" | "inline-end" | "inline-start";
  /** Which edge of the trigger it lines up with. */
  align?: "start" | "center" | "end";
  /** True (the default): the page behind it is held while it is open (no scroll, a press outside only shuts it).
   *  False for a menu bar's menus, so a press on the next name opens that menu at once. */
  modal?: boolean;
  /** It picks a value (an agent, an order, a view): on a phone it opens as a sheet from the foot, as a select's list
   *  does, under this name (`true` where its own groups say it). Left out, it is a list of actions, a small menu
   *  everywhere. */
  pick?: string | true;
};

export const Menu = forwardRef<HTMLDivElement, MenuProps>(function Menu(
  {
    trigger,
    children,
    open: held,
    defaultOpen,
    onOpenChange,
    pick,
    side = "bottom",
    align = "start",
    modal = true,
    className,
    ...rest
  },
  ref,
) {
  // the opener, kept through the close: the trigger's merged ref is new each render, so React clears it in the very
  // commit that runs finalFocus; a row deleted from this menu leaves it here, disconnected, for giveBack's fallback
  const from = useRef<Element | null>(null);
  const [open, setOpen] = useOpen(held, defaultOpen, onOpenChange);
  const sheet = usePhone() && !!pick;
  return (
    <Base.Root
      open={open}
      modal={modal}
      onOpenChange={setOpen}
      onOpenChangeComplete={(o) => !o && settle(from.current)}
    >
      <Base.Trigger
        ref={(el: Element | null) => {
          if (el) from.current = el;
        }}
        render={trigger}
        data-mu-layer-trigger=""
      />
      <Base.Portal>
        {sheet && <Base.Backdrop data-mu-layer="menu" data-mu-system="core" className="mu-scrim" />}
        <Base.Positioner
          {...PLACE}
          sideOffset={({ anchor }) => clearOf(from.current, anchor.height)}
          side={side}
          align={align}
          {...(sheet && FOOT)}
          data-mu-system="core"
          className="mu-float-pos"
        >
          <Base.Popup
            data-slot="menu"
            data-mu-layer="menu"
            onKeyDown={pageKeys}
            onKeyDownCapture={hush}
            {...rest}
            ref={popupRef(ref, from)}
            finalFocus={giveBack(from)}
            data-mu-system="core"
            data-sheet={sheet || undefined}
            className={cn("mu-float mu-menu", className)}
          >
            {sheet && <div className="mu-menu-grab" onPointerDown={dragShut(() => setOpen(false))} />}
            {sheet && <div className="mu-menu-title">{pick}</div>}
            {children}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
});

type RowFace = {
  /** A 16 glyph before the words. */
  icon?: ReactNode;
  children: ReactNode;
};

// an off row's reason: a line of its own under the words, which wraps and stays readable while the row fades, so the
// words keep their room (beside them at the end, a reason squeezed a name to "Mo…")
const reasonOf = (id: string, why: ReactNode) =>
  why && (
    <span id={id} className="mu-menu-reason">
      {why}
    </span>
  );

export type MenuItemProps = Omit<ComponentPropsWithoutRef<typeof Base.Item>, "children" | "className"> &
  RowFace & {
    /** What sits at the row's end before its keycap or tick, in ink-3: a count ("12"), a page's size, a drawn control.
     *  The row lays it out, 16 clear of the words, so nothing hand-built has to. */
    end?: ReactNode;
    /** The key that does the same ("⌘R", "F2"), in a keycap at the end. */
    shortcut?: string;
    /** The one destructive step: cherry words and glyph, a cherry wash. */
    danger?: boolean;
    /** Why an off row can't run now ("Owner only"), on a line under its words in ink-3, read with it. */
    reason?: string;
    /** A second line under the words, in ink-3 ("Reads, changes nothing"), read with the row. */
    description?: ReactNode;
    /** The current value in a picker of actions (a status, a model): its words in ink at 500 and a tick at its end
     *  (aria-current). For a choice that is the menu's whole job, the radio items say it instead. */
    selected?: boolean;
    className?: string;
  };

/** A row: its glyph, its words, then its end (a figure), a keycap or tick; an off row's reason under its words. */
export const MenuItem = forwardRef<HTMLDivElement, MenuItemProps>(function MenuItem(
  { icon, end, shortcut, danger, reason, description, selected, children, className, ...rest },
  ref,
) {
  const id = useId();
  const why = (rest.disabled && reason) || description;
  return (
    <Base.Item
      data-slot="menu-item"
      // a place you are on may name its kind ("page"), in `rest`; selected alone says true
      aria-current={selected || undefined}
      {...rest}
      ref={ref}
      data-danger={danger || undefined}
      data-selected={selected || undefined}
      aria-describedby={why ? id : rest["aria-describedby"]}
      className={cn("mu-menu-item", className)}
    >
      {icon}
      <span className="mu-menu-words">{children}</span>
      {(end != null || shortcut || selected) && (
        <span className="mu-menu-end">
          {end}
          {shortcut && <Keycap>{shortcut}</Keycap>}
          {selected && CHECK}
        </span>
      )}
      {reasonOf(id, why)}
    </Base.Item>
  );
});

export type MenuCheckboxItemProps = Omit<ComponentPropsWithoutRef<typeof Base.CheckboxItem>, "children" | "className"> &
  RowFace & {
    /** Why an off row can't be turned now, on a line under its words in ink-3, read with it. */
    reason?: string;
    className?: string;
  };

/** A row that is on or off ("Show steps"): a check at its end when on; an off row's reason under its words. */
export const MenuCheckboxItem = forwardRef<HTMLDivElement, MenuCheckboxItemProps>(function MenuCheckboxItem(
  { icon, reason, children, className, ...rest },
  ref,
) {
  const id = useId();
  const why = rest.disabled && reason;
  return (
    <Base.CheckboxItem
      data-slot="menu-checkbox-item"
      {...rest}
      ref={ref}
      aria-describedby={why ? id : rest["aria-describedby"]}
      className={cn("mu-menu-item", className)}
    >
      {icon}
      <span className="mu-menu-words">{children}</span>
      <Base.CheckboxItemIndicator className="mu-menu-end">{CHECK}</Base.CheckboxItemIndicator>
      {reasonOf(id, why)}
    </Base.CheckboxItem>
  );
});

export type MenuRadioGroupProps = ComponentPropsWithoutRef<typeof Base.RadioGroup>;
/** One choice among a few: holds `value`, `defaultValue` and `onValueChange` for its MenuRadioItems. */
export const MenuRadioGroup = forwardRef<HTMLDivElement, MenuRadioGroupProps>(function MenuRadioGroup(props, ref) {
  return <Base.RadioGroup data-slot="menu-radio-group" {...props} ref={ref} />;
});

export type MenuRadioItemProps = Omit<ComponentPropsWithoutRef<typeof Base.RadioItem>, "children" | "className"> &
  RowFace & {
    /** Why an off choice can't be picked now ("Needs Pro"), on a line under its words in ink-3, read with it. */
    reason?: string;
    className?: string;
  };

/** A row of a pick-one group: a check at its end when chosen; an off row's reason under its words. */
export const MenuRadioItem = forwardRef<HTMLDivElement, MenuRadioItemProps>(function MenuRadioItem(
  { icon, reason, children, className, ...rest },
  ref,
) {
  const id = useId();
  const why = rest.disabled && reason;
  return (
    <Base.RadioItem
      data-slot="menu-radio-item"
      {...rest}
      ref={ref}
      aria-describedby={why ? id : rest["aria-describedby"]}
      className={cn("mu-menu-item", className)}
    >
      {icon}
      <span className="mu-menu-words">{children}</span>
      <Base.RadioItemIndicator className="mu-menu-end">{CHECK}</Base.RadioItemIndicator>
      {reasonOf(id, why)}
    </Base.RadioItem>
  );
});

export type MenuGroupProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  /** The group's name, a quiet line above its rows. */
  label: string;
  children: ReactNode;
};

/** A set of rows under a quiet label. */
export const MenuGroup = forwardRef<HTMLDivElement, MenuGroupProps>(function MenuGroup(
  { label, children, ...rest },
  ref,
) {
  return (
    <Base.Group data-slot="menu-group" {...rest} ref={ref}>
      <Base.GroupLabel className="mu-menu-label">{label}</Base.GroupLabel>
      {children}
    </Base.Group>
  );
});

export type MenuSeparatorProps = ComponentPropsWithoutRef<"div">;
/** The hairline between sets: the significant or destructive set sits last, after one. */
export const MenuSeparator = forwardRef<HTMLDivElement, MenuSeparatorProps>(function MenuSeparator(
  { className, ...rest },
  ref,
) {
  return <Base.Separator data-slot="menu-separator" {...rest} ref={ref} className={cn("mu-menu-sep", className)} />;
});

export type MenuSubProps = Omit<ComponentPropsWithoutRef<"div">, "children"> &
  RowFace & {
    /** Its parent row's words ("Move to"). */
    label: string;
    disabled?: boolean;
  };

/** A menu inside a menu: hover (after 100ms) or → opens it beside its row, ← or Esc closes just it. On a phone it
 * drills in place over its parent, with a row to go back. */
export const MenuSub = forwardRef<HTMLDivElement, MenuSubProps>(function MenuSub(
  { label, icon, children, disabled, className, ...rest },
  ref,
) {
  const from = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useOpen();
  const drill = usePhone();
  const parent = () => from.current?.closest<HTMLElement>(".mu-menu") ?? null;
  // drilled into, the parent steps aside; it comes back however the submenu shuts (its Back row, Esc)
  const turn = (o: boolean) => {
    parent()?.toggleAttribute("data-drilled", o && drill);
    setOpen(o);
  };
  return (
    <Base.SubmenuRoot open={open} onOpenChange={turn}>
      <Base.SubmenuTrigger
        data-slot="menu-sub-trigger"
        ref={from}
        disabled={disabled}
        closeDelay={SUB_CLOSE}
        className="mu-menu-item"
      >
        {icon}
        <span className="mu-menu-words">{label}</span>
        <span className="mu-menu-end">{CHEVRON}</span>
      </Base.SubmenuTrigger>
      <Base.Portal>
        <Base.Positioner
          {...PLACE}
          data-mu-system="core"
          className="mu-float-pos"
          {...(drill
            ? { anchor: parent, side: "bottom", align: "start", sideOffset: ({ anchor }) => -anchor.height }
            : { side: "inline-end", align: "start", sideOffset: 10, alignOffset: -6 })}
        >
          <Base.Popup
            data-slot="menu-sub"
            data-mu-layer="menu"
            {...rest}
            ref={popupRef(ref, from)}
            data-mu-system="core"
            className={cn("mu-float mu-menu", className)}
          >
            {drill && (
              <Base.Item closeOnClick={false} onClick={() => turn(false)} className="mu-menu-item">
                {BACK}
                <span className="mu-menu-words">{label}</span>
              </Base.Item>
            )}
            {children}
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.SubmenuRoot>
  );
});
