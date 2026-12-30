"use client";
// @mu-release 1.0.0

/* ══ Checkbox ══════════════════════════════════════════════
   A 16 box (20 to a finger, or size={20}) in the field's well and edge
   (48% ink, 3:1), its corner the host's radius less 6 (--mu-r-check, 4
   at 10px). Checked and mixed fill with ink, the solid key's colour,
   never a meaning colour, with a 12 tick (or a dash) at stroke 2. The
   tick draws over 120ms only on a change, never on mount; the box
   presses to .94. Hover steps the edge up; invalid turns it cherry with
   an error line. Its words sit 10 to its right on the box's first line,
   a hint under them; off, it stays focusable (presses do nothing and
   its value leaves the form), and a `reason` is the hint. Read-only
   (`readOnly`), it is at full ink and flat, a press changes nothing, and
   its value stays in the form. The target is 24, 44 to a finger; with
   words, the whole row is (box, words, hint and error, one label, its
   name the words alone), 24 tall to a pointer and 44 to a finger.
   On Base UI Checkbox: `checked` / `defaultChecked` / `onCheckedChange`.
   CheckboxBox is the look alone, for a row that is picked as a whole. */

import "../tokens.css";
import "./checkbox.css";
import { Checkbox as Base } from "@base-ui/react/checkbox";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode, useId, useRef } from "react";
import { cn } from "@/lib/utils";
import { RequiredMark } from "../field/Field";
import { pinInput } from "../input";

const TICK = <path d="M3 7.2l2.6 2.6L11 4.4" pathLength={1} />;
const DASH = <path d="M3.5 7h7" pathLength={1} />;

/** The box, the part's drawn size and not a control's height (so not a `Step`): 16, or 20 (a finger's row). */
export type CheckboxSize = 16 | 20;

/** The box alone (no behaviour): a row picked as a whole draws it. */
export function CheckboxBox({ checked, mixed, size }: { checked: boolean; mixed?: boolean; size?: CheckboxSize }) {
  return (
    <span
      aria-hidden="true"
      className="mu-check-box"
      data-size={size}
      data-checked={checked || undefined}
      data-mixed={mixed || undefined}
    >
      <svg viewBox="0 0 14 14" aria-hidden="true">
        {mixed ? DASH : TICK}
      </svg>
    </span>
  );
}

export type CheckboxProps = Omit<ComponentPropsWithoutRef<"button">, "children" | "defaultChecked" | "onChange"> & {
  /** Its words, on the box's first line. */
  children?: ReactNode;
  /** Ticked (controlled, with onCheckedChange). */
  checked?: boolean;
  /** Ticked at first (uncontrolled). */
  defaultChecked?: boolean;
  /** Every change, as it happens. */
  onCheckedChange?: (checked: boolean) => void;
  /** Some of what it stands for are ticked: a dash. */
  indeterminate?: boolean;
  /** The box: 16, or 20 (a finger's row). */
  size?: CheckboxSize;
  /** A quieter line under the words. */
  hint?: ReactNode;
  /** What is wrong (a box that must be ticked): a cherry edge and a line. */
  error?: ReactNode;
  /** Why it can't be changed now (with `disabled`): it stays focusable and says so in the hint's place. */
  reason?: string;
  /** Read, not changed (`data-readonly`): full ink, no toggle; its value stays in the form. */
  readOnly?: boolean;
  /** The form field's name. */
  name?: string;
  required?: boolean;
};

export const Checkbox = forwardRef<HTMLButtonElement, CheckboxProps>(function Checkbox(
  {
    children,
    checked,
    defaultChecked,
    onCheckedChange,
    indeterminate,
    size = 16,
    hint,
    error,
    reason,
    disabled,
    readOnly,
    name,
    id,
    className,
    ...rest
  },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  // off, it stays focusable (aria-disabled): presses do nothing, the focus stays, and its value leaves the form
  const held = !!disabled;
  const note = disabled && reason ? reason : hint;
  // the tick draws only on a change after mount: the change marks the box, the mount never does
  const box = useRef<HTMLButtonElement | null>(null);
  const mark = () => {
    const b = box.current;
    if (!b) return;
    b.removeAttribute("data-ticked");
    void b.offsetWidth;
    b.setAttribute("data-ticked", "");
  };
  const root = (
    <Base.Root
      data-slot="checkbox"
      {...(rest as object)}
      inputRef={pinInput((rest as { inputRef?: Parameters<typeof pinInput>[0] }).inputRef)}
      ref={(e: HTMLButtonElement | null) => {
        box.current = e;
        if (typeof ref === "function") ref(e);
        else if (ref) ref.current = e;
      }}
      id={fid}
      data-mu-system="core"
      data-size={size}
      nativeButton
      render={<button type="button" />}
      checked={checked}
      defaultChecked={defaultChecked}
      indeterminate={indeterminate}
      // read-only or held, a press, Enter and Space change nothing (Base UI writes data-readonly and aria-readonly)
      readOnly={held || !!readOnly}
      aria-disabled={held || undefined}
      name={held ? undefined : name}
      aria-invalid={error ? true : undefined}
      // the row is its label, so its name is the words alone (never the hint or the error, its description)
      aria-labelledby={rest["aria-labelledby"] ?? (children != null && !rest["aria-label"] ? `${fid}-l` : undefined)}
      aria-describedby={cn(note != null && `${fid}-hint`, error && `${fid}-error`) || undefined}
      onCheckedChange={(on) => {
        mark();
        onCheckedChange?.(on);
      }}
      className={cn("mu-check", "mu-hit", "mu-press", children == null && className)}
    >
      <Base.Indicator
        keepMounted
        render={(p, s) => (
          <span {...p}>
            <CheckboxBox checked={s.checked} mixed={s.indeterminate} size={size} />
          </span>
        )}
      />
    </Base.Root>
  );
  if (children == null && note == null && !error) return root;
  // with words the whole row is the box's label: a press on the words, the hint or the error ticks it
  const Row = children != null ? "label" : "div";
  return (
    <Row
      data-mu-system="core"
      className={cn("mu-check-row", children != null && "mu-hit", className)}
      data-disabled={disabled || undefined}
      htmlFor={children != null ? fid : undefined}
    >
      {root}
      {children != null && (
        <span id={`${fid}-l`} className="mu-check-words">
          {children}
          {/* required: the eye's mark (a screen reader hears "required" from the box itself) */}
          {rest.required && <RequiredMark />}
        </span>
      )}
      {note != null && (
        <span id={`${fid}-hint`} data-slot="checkbox-hint" className="mu-check-hint">
          {note}
        </span>
      )}
      {error ? (
        <span id={`${fid}-error`} className="mu-check-error" aria-live="polite">
          {error}
        </span>
      ) : null}
    </Row>
  );
});
