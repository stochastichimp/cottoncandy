"use client";
// @mu-release 1.0.0

/* ══ Select ════════════════════════════════════════════════
   One choice from a short list (a model, a voice, a region). Its
   trigger is the field's well on the key's ladder (24, 28, 32, 36, 40;
   32 and up are 44 to a finger), so a field, a select and a key of one
   size stand level. The words sit 12 in (8 at 24, 10 at 28); a chevron
   16 sits 8 from the end (14 at 24 and 28). For a header or a toolbar,
   `look="key"` is a raised key of 28 with a chevron 14. With
   `fit="items"` the trigger is as wide as its widest item, so selects in
   a column of rows line up and a pick never moves one.

   Its list is the menu's float and rows, at least the trigger's width,
   opening from the trigger as a popover does (never laid over the
   chosen row), with the check at the end. Type-ahead moves the wash.
   On a phone, to a finger, the list is a bottom sheet over a scrim: a
   grabber, the list's name and rows of 44; drag it down past a third
   to close it.

   States: a placeholder in ink-3; the edge steps up on hover and when
   open (the chevron turns over); a ring for keyboard focus (the trigger
   is a button); off with its reason on the line under it (it stays
   focusable); invalid with an error line kept for it; busy, a spinner
   in the chevron's place. */

import "../tokens.css";
import "../key/Key";
import { Select as Base } from "@base-ui/react/select";
import {
  type ComponentPropsWithoutRef,
  Fragment,
  forwardRef,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  useId,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import { FieldError, FieldHint, FieldLabel } from "../field/Field";
import { carry, PLACE, settle, useOpen, usePhone } from "../float";
import { pinInput } from "../input";
import { Key, type Step } from "../key/Key";
import { useWords } from "../language";
import { CHECK, hush, pageKeys } from "../menu/Menu";
// last, so its rules come after the field's and the menu's (its padding-inline-end over the field's padding)
import "./select.css";

const CHEVRON = (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="mu-select-chevron">
    <path d="M4.5 6.5l3.5 3.5 3.5-3.5" />
  </svg>
);
// a phone's sheet hangs from the window's foot, full width: the window's last row, so the positioner never takes the
// anchor for one off the screen (which hides the sheet), and the sheet drawn over that row (offset -1) meets the foot
const FOOT = {
  getBoundingClientRect: () => new DOMRect(0, window.innerHeight - 1, window.innerWidth, 1),
};

/** One choice (the default): a value or null. */
type One = {
  multiple?: false;
  /** The chosen value, when you hold it (with onValueChange). */
  value?: string | null;
  /** The value it starts with, then it holds its own. */
  defaultValue?: string | null;
  /** Called with the value just chosen. */
  onValueChange?: (value: string | null) => void;
};
/** Several choices: the list stays open, each pick toggles its check, the trigger reads them in order. */
type Many = {
  multiple: true;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
};

export type SelectProps = Omit<ComponentPropsWithoutRef<"button">, "value" | "defaultValue" | "children"> & {
  /** The options: SelectItem, SelectGroup, SelectSeparator. */
  children: ReactNode;
  /** Open, when you hold it (with onOpenChange). */
  open?: boolean;
  /** Open on first render. */
  defaultOpen?: boolean;
  /** Called with the next open state. */
  onOpenChange?: (open: boolean) => void;
  /** What each value reads as on the trigger ({ "gemini-pro": "Gemini Pro" }); without it the trigger shows the value. */
  items?: Record<string, ReactNode>;
  /** What it says while nothing is chosen, in ink-3. */
  placeholder?: ReactNode;
  /** On the key's ladder: 24, 28, 32 (the default), 36, 40; or 44, the finger's step. */
  size?: Step | 44;
  /** `field` (forms, the default) or `key` (a header or a toolbar: a raised key of 28). */
  look?: "field" | "key";
  /** `items`: the field trigger is as wide as its widest item (and the placeholder), on a whole pixel, never the
   *  row's: selects of one list in a column of rows share one width, and a pick never moves it. Left out, it takes
   *  the width it is given (the row's, by default). */
  fit?: "items";
  /** A glyph before the words on a key-look trigger. */
  icon?: ReactNode;
  /** Its name, above it (and the sheet's title on a phone). */
  label?: ReactNode;
  /** A line under it. */
  hint?: ReactNode;
  /** What is wrong, in words; its line is kept (pass "" while all is well). */
  error?: ReactNode;
  /** Why it can't be changed now (with `disabled`): it stays focusable, and says so on its line. */
  reason?: string;
  /** Its options are on their way: a spinner in the chevron's place, and `busyLabel` in the placeholder's. */
  busy?: boolean;
  /** What it says while busy. */
  busyLabel?: string;
  /** The form field's name, for a form post. */
  name?: string;
  required?: boolean;
  /** Its value can't be changed: the list opens to be read, a pick changes nothing, it is sent with its form (also
   * `data-readonly` on the trigger). */
  readOnly?: boolean;
} & (One | Many);

/** Its words, for a language pack ("core-select"). */
export const SELECT_LABELS = { loading: "Loading" };

export const Select = forwardRef<HTMLButtonElement, SelectProps>(function Select(
  {
    children,
    multiple,
    value,
    defaultValue,
    onValueChange,
    open,
    defaultOpen,
    onOpenChange,
    items,
    placeholder,
    size = 32,
    look = "field",
    fit,
    icon,
    label,
    hint,
    error,
    reason,
    busy,
    busyLabel: said,
    name,
    required,
    readOnly,
    disabled,
    id,
    className,
    ...rest
  },
  ref,
) {
  const auto = useId();
  const busyLabel = useWords("core-select", SELECT_LABELS, { loading: said }).loading;
  const fid = id ?? auto;
  const from = useRef<HTMLButtonElement | null>(null);
  const [shown, setShown] = useOpen(open, defaultOpen, onOpenChange);
  const sheet = usePhone() && look === "field";
  const held = !!(disabled && reason);
  // read-only (the prop, or data-readonly on the trigger): its list opens to be read, its value never changes, and it
  // is sent
  const fixed = held || busy || readOnly || "data-readonly" in rest;
  const note = held ? reason : hint;
  // a trigger that can't open its list now (off, held or busy) isn't tagged as an opener
  const opens = held || busy || disabled ? undefined : "";
  const hold = (el: HTMLButtonElement | null) => {
    from.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };
  // its rows rise one after another up to the ninth, and every row after it with the ninth, so a long list never
  // trickles in
  const shown$ = (el: HTMLDivElement | null) => {
    carry(from.current, el);
    el?.querySelectorAll<HTMLElement>(".mu-menu-item").forEach((r, i) => {
      r.style.setProperty("--mu-i", String(Math.min(i, 8)));
    });
  };
  // a phone's sheet: drag the grabber down past a third of the sheet's height to close it
  const drag = (e: ReactPointerEvent<HTMLDivElement>) => {
    const pop = e.currentTarget.closest<HTMLElement>(".mu-float");
    if (!pop) return;
    const y0 = e.clientY;
    const band = e.currentTarget;
    band.setPointerCapture(e.pointerId);
    const move = (m: PointerEvent) => pop.style.setProperty("--mu-drag", `${Math.max(0, m.clientY - y0)}px`);
    // a lift, or a press the browser takes back (a scroll, a system gesture): the listeners go, the sheet goes back
    const up = (u: PointerEvent) => {
      band.removeEventListener("pointermove", move);
      band.removeEventListener("pointerup", up);
      band.removeEventListener("pointercancel", up);
      pop.style.removeProperty("--mu-drag");
      if (u.type === "pointerup" && u.clientY - y0 > pop.offsetHeight / 3) setShown(false);
    };
    band.addEventListener("pointermove", move);
    band.addEventListener("pointerup", up);
    band.addEventListener("pointercancel", up);
  };
  const words = busy ? (
    <span className="mu-select-value" data-placeholder="">
      {busyLabel}
    </span>
  ) : (
    <Base.Value className="mu-select-value" placeholder={placeholder}>
      {/* several: their names in order, a comma apart */}
      {multiple
        ? (v: string[]) =>
            v.length
              ? v.map((x, i) => (
                  <Fragment key={x}>
                    {i ? ", " : ""}
                    {items?.[x] ?? x}
                  </Fragment>
                ))
              : placeholder
        : undefined}
    </Base.Value>
  );
  const end = busy ? <span className="mu-key-spin mu-select-spin" aria-hidden="true" /> : CHEVRON;
  // fit="items": the words over every item's words (and the placeholder's), unseen and unread, in one cell as wide as
  // the widest, so the trigger is that wide whatever is picked
  const sized = fit === "items" && look === "field";
  const shownWords = sized ? (
    <span className="mu-select-fit">
      {words}
      {(
        [...Object.entries(items ?? {}), ["\0placeholder", placeholder], ["\0busy", busy ? busyLabel : null]] as [
          string,
          ReactNode,
        ][]
      ).map(
        ([k, w]) =>
          w != null && (
            <span key={k} className="mu-select-ghost" aria-hidden="true">
              {w}
            </span>
          ),
      )}
    </span>
  ) : (
    words
  );
  const described = cn(rest["aria-describedby"], note != null && `${fid}-hint`, error && `${fid}-error`) || undefined;
  const trigger =
    look === "key" ? (
      <Base.Trigger
        data-slot="select"
        data-mu-layer-trigger={opens}
        {...rest}
        ref={hold}
        id={fid}
        aria-describedby={described}
        aria-disabled={held || busy || undefined}
        aria-busy={busy || undefined}
        render={
          <Key size={28} icon={icon} iconEnd={end} className={cn("mu-select-key", className)}>
            {words}
          </Key>
        }
      />
    ) : (
      <Base.Trigger
        data-slot="select"
        data-mu-layer-trigger={opens}
        {...rest}
        ref={hold}
        id={fid}
        data-mu-system="core"
        data-size={size}
        aria-describedby={described}
        aria-disabled={held || busy || undefined}
        aria-invalid={rest["aria-invalid"] ?? (error ? true : undefined)}
        aria-busy={busy || undefined}
        data-fit={sized ? "items" : undefined}
        className={cn("mu-field mu-select", label == null && note == null && error === undefined && className)}
      >
        {shownWords}
        {end}
      </Base.Trigger>
    );
  const root = (
    <Base.Root
      multiple={multiple}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(v) => (onValueChange as ((v: unknown) => void) | undefined)?.(v)}
      open={shown}
      // held (off with a reason, or busy) it stays focusable and never opens, and is never sent with the form;
      onOpenChange={(o) => (o && (held || busy) ? undefined : setShown(o))}
      onOpenChangeComplete={(o) => !o && settle(from.current)}
      items={items}
      name={held || busy ? undefined : name}
      required={required}
      disabled={!held && disabled}
      readOnly={fixed}
      // its hidden form input keeps to the start edge, so right to left it never holds the page past it
      inputRef={pinInput()}
    >
      {label != null && <Base.Label render={<FieldLabel htmlFor={fid} required={required} />}>{label}</Base.Label>}
      {trigger}
      <Base.Portal>
        {sheet && <Base.Backdrop data-mu-system="core" data-mu-layer="select" className="mu-scrim" />}
        <Base.Positioner
          {...PLACE}
          alignItemWithTrigger={false}
          data-mu-system="core"
          className="mu-float-pos"
          {...(look === "key" ? { align: "start" as const } : {})}
          {...(sheet ? { anchor: FOOT, side: "top", align: "start", sideOffset: -1, collisionPadding: 0 } : {})}
        >
          <Base.Popup
            ref={shown$}
            data-mu-system="core"
            data-mu-layer="select"
            onKeyDown={pageKeys}
            onKeyDownCapture={hush}
            data-sheet={sheet || undefined}
            data-look={look === "key" ? "key" : undefined}
            className="mu-float mu-menu mu-select-list"
          >
            {sheet && (
              <>
                <div className="mu-select-grab" aria-hidden="true" onPointerDown={drag} />
                {label != null && <div className="mu-select-title">{label}</div>}
              </>
            )}
            <Base.List className="mu-select-rows">{children}</Base.List>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
  if (label == null && note == null && error === undefined) return root;
  return (
    <div data-mu-system="core" className={cn("mu-field-group", className)}>
      {root}
      {note != null && <FieldHint id={`${fid}-hint`}>{note}</FieldHint>}
      {error !== undefined && <FieldError id={`${fid}-error`}>{error}</FieldError>}
    </div>
  );
});

export type SelectItemProps = Omit<ComponentPropsWithoutRef<typeof Base.Item>, "children" | "className"> & {
  /** A 16 glyph before the words. */
  icon?: ReactNode;
  children: ReactNode;
  /** Why an off option can't be chosen here ("Off here"), on a line of its own under the words in ink-3, readable
      while the option fades. */
  reason?: string;
  /** A second line under the words, in ink-3 ("Fast and cheap"), read with the option. */
  description?: ReactNode;
  /** A figure at the end, before the check, in ink-3 ("200K", "$3"). */
  end?: ReactNode;
  className?: string;
};

/** An option: its glyph, its words, a figure and the check at its end when chosen; a second line, or off with its
 * reason. */
export const SelectItem = forwardRef<HTMLDivElement, SelectItemProps>(function SelectItem(
  { icon, children, reason, description, end, className, ...rest },
  ref,
) {
  const id = useId();
  // the line under the words: an off option's reason, else its description (the menu's second line)
  const why = (rest.disabled && reason) || description;
  return (
    <Base.Item
      data-slot="select-item"
      {...rest}
      ref={ref}
      aria-describedby={why ? id : undefined}
      className={cn("mu-menu-item", className)}
    >
      {icon}
      <Base.ItemText className="mu-menu-words">{children}</Base.ItemText>
      {end != null && <span className="mu-menu-end">{end}</span>}
      {/* with a figure, the check's slot is kept, so the figures stand in one column */}
      <Base.ItemIndicator keepMounted={end != null} className="mu-menu-end">
        {CHECK}
      </Base.ItemIndicator>
      {/* the menu's second line under the words: readable while an off row fades */}
      {why ? (
        <span id={id} className="mu-menu-reason">
          {why}
        </span>
      ) : null}
    </Base.Item>
  );
});

export type SelectGroupProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  /** The group's name, a quiet line above its options. */
  label: string;
  children: ReactNode;
};

/** A set of options under a quiet label. */
export const SelectGroup = forwardRef<HTMLDivElement, SelectGroupProps>(function SelectGroup(
  { label, children, ...rest },
  ref,
) {
  return (
    <Base.Group data-slot="select-group" {...rest} ref={ref}>
      <Base.GroupLabel className="mu-menu-label">{label}</Base.GroupLabel>
      {children}
    </Base.Group>
  );
});

export type SelectSeparatorProps = ComponentPropsWithoutRef<"div">;
/** The hairline between sets. */
export const SelectSeparator = forwardRef<HTMLDivElement, SelectSeparatorProps>(function SelectSeparator(
  { className, ...rest },
  ref,
) {
  return <Base.Separator data-slot="select-separator" {...rest} ref={ref} className={cn("mu-menu-sep", className)} />;
});
