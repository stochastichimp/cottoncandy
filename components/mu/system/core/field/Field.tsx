"use client";
// @mu-release 1.0.0

/* ══ Field ═════════════════════════════════════════════════
   One line of text in a well, on the key's ladder (24, 28, 32, 36, 40;
   44 to a finger at every step, and a key beside it in a row takes that
   44 step, level with it and in its words; 44 is the finger's own step), a 1px edge at 3:1
   on the well, 14px words (16 to a finger, so a phone never zooms); at
   24 and 28 it takes the key's corner and words. It never shows a ring:
   its caret and its edge stepping up are its focus; invalid turns the
   edge red. With a label, a hint or an error it brings them, tied by id,
   and the error's line is reserved so nothing moves when it says
   something. With `start` or `end` it is a group: a glyph before the
   words, and a key or keycap after them at an even inset of 4, its
   corner concentric with the well's. Disabled with a `reason`, it stays
   focusable and read-only, says why where the hint goes, and is never
   sent with its form (nor is Enter in it a send). Required, its label
   carries a mark a screen reader skips (it hears "required" from the
   control). With `validate`, the check shows first when the field is
   left or its form sent, then on each key until the value is valid, and
   says each rejection once (what the browser itself refuses, a required
   or an email field, in the browser's words); a disabled field shows
   none, and a refused send puts the caret in the first wrong field.
   Valid, a tick draws at its end and its edge turns mint. With `count`,
   the label's line ends in how much is written ("8 of 40"). A press on
   the well anywhere puts the caret in it; on a phone, a field focused
   under the keyboard is scrolled clear of it. FieldSet holds fields that
   answer one question together. The parts (FieldLabel, FieldHint,
   FieldError, FieldSet) are yours to place as well, and Textarea wears
   the same frame (useFieldFrame). */

import "../tokens.css";
import "../key/Key"; // first, so an end key's inset (in field.css) comes after the key's own rules
import "./field.css";
import {
  type ComponentPropsWithoutRef,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { formatNumber } from "../format";
import { clearOfKeyboard, composing, focusBy, type KeyLike } from "../input";
import type { Step } from "../key/Key";
import { fill, useWords } from "../language";
import { useLocale } from "../locale";

/** The frame a text control wears (Field, Textarea): its name, a line under it, a check, a held reason, a count. */
export type FieldFrame = {
  label?: ReactNode;
  hint?: ReactNode;
  /** What is wrong, in words; its line is kept (pass "" while all is well). */
  error?: ReactNode;
  /** A check of the value: what is wrong, in words, or nothing. It shows when the field is left or its form sent,
   * then live until the value is valid; its line is kept from the start, and the form won't send while it fails.
   * What the browser refuses that it lets through (required, an email, a pattern) is said in the browser's words. */
  validate?: (value: string) => string | undefined;
  /** Why it can't be changed now (with `disabled`): it stays focusable and read-only, and says so. */
  reason?: string;
  /** How much is written, at the end of the label's line: `true` reads "8 of 40" (of `maxLength`, or "8" with
   * none), or your own words from the length and the limit. Left out while disabled. */
  count?: boolean | ((length: number, max?: number) => ReactNode);
};

export type FieldProps = Omit<ComponentPropsWithoutRef<"input">, "size"> &
  FieldFrame & {
    /** On the key's ladder: 24, 28, 32, 36, 40; or 44, the finger's step. */
    size?: Step | 44;
    /** A glyph before the words (a search glass). */
    start?: ReactNode;
    /** A key or a keycap after the words, at an even inset. */
    end?: ReactNode;
    /** Its well alone, with no edge until it is pointed at or typed in: the one field of a quiet card. */
    quiet?: boolean;
    /** The value was checked and is fine: a tick draws at the end and the edge turns mint (say so in the hint too).
     * Pass false while it is not, so the well keeps its shape. */
    valid?: boolean;
    /** Enter, with the words written (not while an input method composes, nor while held): a field that takes its
     * value when a person says so (a colour's hex). */
    onCommit?: (value: string) => void;
    /** Escape: put the words back. Given only while there is something to put back, so an Escape with nothing to undo
     * still closes the popover round it. */
    onRevert?: () => void;
  };

/** The required mark after a label's words: an ink star a space away, for the eye only (the control says "required"
 * itself). The one mark every core label uses: Field, Select, RadioGroup, OtpField and Checkbox. */
export const RequiredMark = () => (
  <span data-required aria-hidden="true" className="mu-field-req">
    {" *"}
  </span>
);

/** The field's name, above it; `required` adds its mark (the control says "required" itself). */
export const FieldLabel = ({
  required,
  children,
  ...p
}: ComponentPropsWithoutRef<"label"> & { required?: boolean }) => (
  // biome-ignore lint/a11y/noLabelWithoutControl: a part: its htmlFor (or the control it wraps) comes from the caller
  <label data-slot="field-label" {...p} className={cn("mu-field-label", p.className)}>
    {children}
    {required && <RequiredMark />}
  </label>
);
/** A line under the field: what to write, or why it can't be changed. */
export const FieldHint = (p: ComponentPropsWithoutRef<"p">) => (
  <p data-slot="field-hint" {...p} className={cn("mu-field-hint", p.className)} />
);
/** What is wrong, with its mark; its line is kept while it says nothing, and it is read out when it speaks. */
export const FieldError = ({ children, ...p }: ComponentPropsWithoutRef<"p">) => (
  <p data-slot="field-error" aria-live="polite" {...p} className={cn("mu-field-error", p.className)}>
    {children ? (
      <>
        <svg viewBox="0 0 12 12" aria-hidden="true">
          <circle cx="6" cy="6" r="4.5" />
          <path d="M4.5 4.5l3 3m0-3l-3 3" />
        </svg>
        {children}
      </>
    ) : null}
  </p>
);

export type FieldSetProps = Omit<ComponentPropsWithoutRef<"fieldset">, "children"> & {
  /** What the fields answer together ("Billing address"). */
  legend: ReactNode;
  /** One line under them all. */
  hint?: ReactNode;
  /** What is wrong with them together, with its mark, read with the set; its line is kept. */
  error?: ReactNode;
  children: ReactNode;
};

/** Fields that answer one question together (an address, a card's number, expiry and code): a legend, the fields side
 * by side (one under another on a phone), one hint or error for them all; disabled, every field in it is. */
export const FieldSet = ({ legend, hint, error, children, className, ...rest }: FieldSetProps) => {
  const id = useId();
  return (
    <fieldset
      data-slot="field-set"
      data-mu-system="core"
      aria-describedby={cn(hint != null && `${id}-hint`, error && `${id}-error`) || undefined}
      aria-invalid={error ? true : undefined}
      {...rest}
      className={cn("mu-fieldset", className)}
    >
      <legend className="mu-field-label">{legend}</legend>
      <div className="mu-fieldset-fields">{children}</div>
      {hint != null && <FieldHint id={`${id}-hint`}>{hint}</FieldHint>}
      {error !== undefined && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </fieldset>
  );
};

type Control = HTMLInputElement | HTMLTextAreaElement;
type ControlProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "size" | "onChange" | "onBlur" | "onInvalid" | "onKeyDown" | "onFocus"
> & {
  // the handlers, as either control takes them
  onChange?: (e: { target: Control; currentTarget: Control }) => void;
  onBlur?: (e: never) => void;
  onInvalid?: (e: never) => void;
  onKeyDown?: (e: never) => void;
  onFocus?: (e: never) => void;
};

/** Its words, for a language pack ("core-field"). */
export const FIELD_LABELS = { count: "{n} of {max}" };

const tell = <T,>(ref: ForwardedRef<T>, el: T | null) => {
  if (typeof ref === "function") return ref(el);
  if (ref) ref.current = el;
};

/** The frame of a text control, shared by Field and Textarea: `props` go on the control (its id, name, held state,
 * aria and handlers) with `put` as its ref and `own` holding it, `wrap` puts the label line, the hint and the error
 * round it, `error` is what it says now. */
export function useFieldFrame<T extends Control>(all: FieldFrame & ControlProps, ref: ForwardedRef<T>) {
  const { id, label, hint, error: given, validate, reason, count, ...rest } = all;
  const auto = useId();
  const fid = id ?? auto;
  const { disabled } = rest;
  const held = !!(disabled && reason);
  const note = held ? reason : hint;
  const own = useRef<T>(null);
  // yours is told as the control comes and goes, not at each render: one that puts the caret in a field as it opens
  // would take it back from the field after it, at every letter
  const put = useCallback(
    (el: T | null) => {
      own.current = el;
      return tell(ref, el);
    },
    [ref],
  );
  // the check: quiet until the field is left or its form sent, then live; one stable message, so it is said once.
  // What the check lets through and the browser refuses (required, an email, a pattern) is said in the browser's
  // words: the control's own validationMessage, the check's words when it has some
  const [touched, setTouched] = useState(false);
  const [said, setSaid] = useState("");
  const check = (show: boolean) => {
    const t = own.current;
    if (!t || !validate) return;
    t.setCustomValidity((!disabled && validate(t.value)) || "");
    if (show) setSaid(t.validationMessage);
  };
  const leave = () => {
    setTouched(true);
    check(true);
  };
  useEffect(() => check(touched));
  // how much is written, for the count
  const [typed, setTyped] = useState(rest.defaultValue ?? "");
  const { length } = String(rest.value ?? typed);
  const max = rest.maxLength;
  const loc = useLocale();
  const W = useWords("core-field", FIELD_LABELS);
  const counted =
    count && !disabled
      ? count === true
        ? max
          ? fill(W.count, { n: formatNumber(length, undefined, loc), max: formatNumber(max, undefined, loc) })
          : formatNumber(length, undefined, loc)
        : count(length, max)
      : undefined;
  const error = given !== undefined ? given : validate ? said : undefined;
  // the frame comes with a label, a hint, an error or a count. A field given a hint or an error that is empty for now
  // has the frame's box from the start, laid out as nothing, so the control is never remounted (and never loses the
  // caret) as its line comes and goes; a held reason alone is a line after the control
  const framed = label != null || hint != null || error !== undefined || counted != null;
  const boxed = framed || "hint" in all || "error" in all;
  const props = {
    ...rest,
    id: fid,
    /* held, it is never sent: no name */
    name: held ? undefined : rest.name,
    disabled: !held && disabled,
    readOnly: held || rest.readOnly,
    "aria-disabled": held || rest["aria-disabled"] || undefined,
    "aria-invalid": rest["aria-invalid"] ?? (error ? true : undefined),
    "aria-describedby":
      cn(
        rest["aria-describedby"],
        counted != null && `${fid}-count`,
        note != null && `${fid}-hint`,
        error && `${fid}-error`,
      ) || undefined,
    onChange: (e: { target: Control; currentTarget: Control }) => {
      rest.onChange?.(e);
      setTyped(e.target.value);
      check(touched);
    },
    onBlur: (e: never) => {
      rest.onBlur?.(e);
      if (validate) leave();
    },
    onInvalid: (e: { preventDefault: () => void; currentTarget: Control }) => {
      rest.onInvalid?.(e as never);
      if (!validate) return;
      e.preventDefault(); // its own words, not the browser's bubble
      leave();
      // cancelled, the browser no longer moves focus: the first wrong field in the form takes it itself
      const t = e.currentTarget;
      if (t.form?.querySelector(":is(input, select, textarea):invalid") === t) focusBy(t, { preventScroll: false });
    },
    onKeyDown: (e: KeyLike & { key: string; preventDefault: () => void }) => {
      rest.onKeyDown?.(e as never);
      // held, Enter sends nothing
      if (held && !composing(e) && e.key === "Enter") e.preventDefault();
    },
    onFocus: (e: { currentTarget: Control }) => {
      rest.onFocus?.(e as never);
      clearOfKeyboard(e.currentTarget);
    },
  };
  const name = label != null && (
    <FieldLabel htmlFor={fid} required={rest.required || `${rest["aria-required"]}` === "true"}>
      {label}
    </FieldLabel>
  );
  const line = note != null && <FieldHint id={`${fid}-hint`}>{note}</FieldHint>;
  const wrap = (control: ReactElement, className?: string) =>
    boxed ? (
      <div data-mu-system="core" className={framed ? cn("mu-field-group", className) : "mu-field-bare"}>
        {counted != null ? (
          <div className="mu-field-top">
            {name}
            <span id={`${fid}-count`} className="mu-field-count" data-invalid={error ? "" : undefined}>
              {counted}
            </span>
          </div>
        ) : (
          name
        )}
        {control}
        {line}
        {error !== undefined && <FieldError id={`${fid}-error`}>{error}</FieldError>}
      </div>
    ) : (
      <>
        {control}
        {line}
      </>
    );
  return { props, wrap, framed, error, own, put };
}

const TICK = (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" pathLength={1} />
  </svg>
);

export const Field = forwardRef<HTMLInputElement, FieldProps>(function Field(
  { size = 32, start, end, quiet, valid, onCommit, onRevert, className, ...rest },
  ref,
) {
  // Enter commits and Escape reverts, after the caller's own keys, never while composing
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    rest.onKeyDown?.(e);
    if (e.defaultPrevented || composing(e)) return;
    if (e.key === "Enter" && onCommit && !(rest.disabled && rest.reason)) onCommit(e.currentTarget.value);
    if (e.key === "Escape" && onRevert) {
      e.preventDefault();
      e.stopPropagation();
      onRevert();
    }
  };
  const { props, wrap, framed, error, own, put } = useFieldFrame<HTMLInputElement>(
    { ...rest, onKeyDown } as FieldFrame & ControlProps,
    ref,
  );
  // with `valid` given at all the well is a group, so it keeps its shape (and focus) as the tick comes and goes
  const box = start != null || end != null || valid !== undefined;
  const input = (
    <input
      data-slot="field"
      {...(props as ComponentPropsWithoutRef<"input">)}
      ref={put}
      data-mu-system="core"
      data-size={size}
      data-quiet={quiet || undefined}
      className={cn("mu-field", !framed && !box && className)}
    />
  );
  return wrap(
    box ? (
      <div
        data-mu-system="core"
        data-slot="field-group"
        data-size={size}
        data-quiet={quiet || undefined}
        data-valid={(valid && !error) || undefined}
        className={cn("mu-fbox", !framed && className)}
        // a press anywhere on the well (its glyph, the gap, the padding) puts the caret in the field; a key keeps its own
        onPointerDown={(e) => {
          if ((e.target as Element).closest("input, button, a")) return;
          e.preventDefault();
          focusBy(own.current);
        }}
      >
        {start != null && (
          <span className="mu-fbox-start" aria-hidden="true">
            {start}
          </span>
        )}
        {input}
        {valid && !error && (
          <span className="mu-field-ok" aria-hidden="true">
            {TICK}
          </span>
        )}
        {end}
      </div>
    ) : (
      input
    ),
    className,
  );
});
