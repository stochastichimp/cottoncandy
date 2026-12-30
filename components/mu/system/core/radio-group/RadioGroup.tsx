"use client";
// @mu-release 1.0.0

/* ══ RadioGroup ════════════════════════════════════════════
   One choice from a few. As a list: a 16 dot (20 to a finger) in the
   field's well, ink when chosen with a 6 dot of --mu-on-solid, its words
   10 to the right with a hint under them, as the checkbox lays them; the
   row is the radio (a press on its words or its hint picks it), 24 tall
   to a pointer and 44 to a finger, stopped at half the gap between rows.
   The group's own hint and error sit under the options, as a field's do
   (the error turns the dots' edges cherry and the group invalid). As
   cards (`variant="cards"`): a tile at the well's 12 corner, 12 in, the
   dot at the end of the title line and the hint under it (an option's
   `lead` puts its glyph on a 40 tile before a 16/22 title); the chosen
   tile has a 1px ink edge, hover a 30% one, and the tiles stack in a
   narrow group. In a panel (`variant="panel"`): a menu's rows in a float
   of your own (32, 44 to a finger, the same wash under a pointer), the
   words, the hint on the same line, every hint starting where the
   longest words end, and a tick at the chosen row's end, its ink on the
   row's inset. The arrows move and choose, round from the last to the
   first, and pass over an option that is off; an off option is at 0.45
   and its reason is its hint. The dot grows in from .6 over 120ms, and a
   tile's edge changes on --mu-morph; nothing travels between options.
   As swatches (`variant="swatches"`): a 20 chip of each option's
   `color`, its label its name (and, with `tips`, said in the core tooltip
   on a rest or a key's focus), the chosen one ringed in ink round a card
   gap that fades in; `columns` lays them in a grid that many across,
   where ArrowUp and ArrowDown move a column (and choose). With `onRemove`,
   Delete or Backspace on an option asks to take it away (a person's kept
   colours), and focus moves on to its neighbour.
   On Base UI RadioGroup: `value` / `defaultValue` / `onValueChange`. */

import "../tokens.css";
import "./radio-group.css";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup as Base } from "@base-ui/react/radio-group";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  type RefObject,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { FieldError, FieldHint, RequiredMark } from "../field/Field";
import { composing, focusBy, pinInput } from "../input";
import { Tooltip } from "../tooltip/Tooltip";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
/* an input method's keys belong to its composition: Base UI's own key handlers never see them */
const quiet = (e: KeyboardEvent) => {
  if (composing(e)) e.stopPropagation();
};
/* Home and End: the first and the last option the arrows reach (they pass over one that is off), chosen as an
   arrow chooses */
const ends = (e: KeyboardEvent<HTMLElement>) => {
  if (composing(e) || (e.key !== "Home" && e.key !== "End")) return;
  if (!(e.target as HTMLElement).matches("[role=radio]")) return;
  const on = e.currentTarget.querySelectorAll<HTMLElement>('[role=radio]:not([aria-disabled="true"])');
  const to = on[e.key === "Home" ? 0 : on.length - 1];
  if (!to) return;
  e.preventDefault();
  focusBy(to, { preventScroll: false });
  to.click();
};

/* the menu's tick, for a row's end */
const TICK = (
  <svg viewBox="0 0 16 16" aria-hidden="true">
    <path d="M3.5 8.5l3 3 6-7" />
  </svg>
);

export type RadioOption<V extends string = string> = {
  value: V;
  /** The option's words. */
  label: ReactNode;
  /** A quieter line under them. */
  hint?: ReactNode;
  /** Cards only: a glyph (a 20 icon) on a 40 tile at the card's start, the title beside it at 16/22 (a big two-line
   *  option, as a first run asks). */
  lead?: ReactNode;
  /** Can't be chosen now: give a `reason`, said in the hint's place. */
  disabled?: boolean;
  reason?: string;
  /** Swatches only: the colour its chip is painted. */
  color?: string;
  /** A class of its own on the option (a host's hook). */
  className?: string;
};

export type RadioGroupProps<V extends string = string> = Omit<
  ComponentPropsWithoutRef<"div">,
  "defaultValue" | "onChange" | "dir"
> & {
  /** The choices, in order. */
  options: RadioOption<V>[];
  /** The chosen value (controlled, with onValueChange). */
  value?: V;
  /** The value chosen at first (uncontrolled); none without one. */
  defaultValue?: V;
  /** Every choice, as it is made. */
  onValueChange?: (value: V) => void;
  /** Names the group for a screen reader where nothing visible does. */
  label?: string;
  /** The visible question over the group: the group is a fieldset named by it. */
  legend?: ReactNode;
  /** A quieter line under the options: what the choice is for. */
  hint?: ReactNode;
  /** What is wrong (a required group left empty): the dots' edges turn cherry and the line says it. */
  error?: ReactNode;
  /** list: a dot then the words; cards: a tile each; panel: a menu's rows, the hint beside the words and a tick at the
   *  end; swatches: a chip of each option's `color`, named by its label. */
  variant?: "list" | "cards" | "panel" | "swatches";
  /** Swatches: a grid this many across, where ArrowUp and ArrowDown move a column (and choose). */
  columns?: number;
  /** Swatches: each option's label in the core tooltip, on a rest or a key's focus. */
  tips?: boolean;
  /** Delete or Backspace on an option asks to take it away (a person's kept colours); focus moves to its neighbour. */
  onRemove?: (value: V) => void;
  /** The dot's box, the part's drawn size and not a control's height (so not a `Step`): 16, or 20 (a finger's row). */
  size?: 16 | 20;
  /** The form field's name. */
  name?: string;
  disabled?: boolean;
  required?: boolean;
};

function RadioGroupInner<V extends string>(
  {
    options,
    value,
    defaultValue,
    onValueChange,
    "aria-label": said,
    "aria-labelledby": by,
    label = said,
    legend,
    hint,
    error,
    variant = "list",
    columns,
    tips,
    onRemove,
    size = 16,
    name,
    disabled,
    required,
    className,
    ...rest
  }: RadioGroupProps<V>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const uid = useId();
  const panel = variant === "panel";
  const cards = variant === "cards" || panel;
  const chips = variant === "swatches";
  // the options' keys: each value, and its count where a list names one twice
  const seen = new Map<string, number>();
  const keyOf = (v: string) => {
    const n = (seen.get(v) ?? 0) + 1;
    seen.set(v, n);
    return n > 1 ? `${v} ${n}` : v;
  };
  /* swatches' own keys, heard before Base UI's: in a grid, ArrowUp and ArrowDown move a column and choose there (an
     option off, or none, stops it); with onRemove, Delete and Backspace ask to take the option away, and focus goes on
     to its neighbour */
  const own = (e: KeyboardEvent<HTMLElement>) => {
    quiet(e);
    if (composing(e) || !chips) return;
    const all = [...e.currentTarget.querySelectorAll<HTMLElement>("[role=radio]")];
    const i = all.indexOf(e.target as HTMLElement);
    if (i < 0) return;
    if (columns && (e.key === "ArrowUp" || e.key === "ArrowDown")) {
      e.preventDefault();
      e.stopPropagation();
      const to = all[i + (e.key === "ArrowUp" ? -columns : columns)];
      if (!to || to.getAttribute("aria-disabled") === "true") return;
      focusBy(to);
      to.click();
    } else if (onRemove && (e.key === "Delete" || e.key === "Backspace")) {
      const o = options[i];
      if (!o || o.disabled || disabled) return;
      e.preventDefault();
      e.stopPropagation();
      focusBy(all[i + 1] ?? all[i - 1]);
      onRemove(o.value);
    }
  };
  const box = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => box.current as HTMLDivElement);
  // under dir="rtl" the arrows mirror: Base UI takes the side from its DirectionProvider, so it is told the page's
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr");
  useIso(() => setDir(box.current && getComputedStyle(box.current).direction === "rtl" ? "rtl" : "ltr"));
  const root = {
    "data-slot": "radio-group",
    ...rest,
    "data-mu-system": "core",
    "data-variant": variant,
    "data-columns": chips && columns ? columns : undefined,
    "data-invalid": error ? true : undefined,
    className: cn("mu-radio-group", className),
  };
  const body = (
    <DirectionProvider direction={dir}>
      <Base
        data-slot="radio-options"
        className="mu-radio-options"
        value={value}
        defaultValue={defaultValue}
        onValueChange={(v: unknown) => onValueChange?.(v as V)}
        name={disabled ? undefined : name}
        readOnly={disabled}
        aria-disabled={disabled || undefined}
        required={required}
        aria-label={legend != null ? undefined : label}
        aria-labelledby={legend != null ? `${uid}-q` : by}
        aria-describedby={cn(hint != null && `${uid}-hint`, error && `${uid}-error`) || undefined}
        aria-invalid={error ? true : undefined}
        onKeyDownCapture={own}
        onKeyDown={ends}
        style={chips && columns ? ({ "--mu-radio-cols": columns } as CSSProperties) : undefined}
      >
        {options.map((o, i) => {
          const id = `${uid}-${i}`;
          const note = o.disabled && o.reason ? o.reason : o.hint;
          const off = o.disabled || disabled;
          const dot = <Radio.Indicator keepMounted aria-hidden="true" className="mu-radio-dot" />;
          const key = keyOf(o.value);
          // a chip of its colour, named by its label (a line kept out of sight) and described by its hint
          if (chips) {
            const chip = (
              <Radio.Root
                key={key}
                value={o.value}
                readOnly={off}
                aria-disabled={off || undefined}
                data-disabled={off || undefined}
                nativeButton
                render={<button type="button" />}
                inputRef={pinInput()}
                className={cn("mu-radio-swatch mu-hit", o.className)}
                style={o.color ? ({ "--mu-radio-swatch": o.color } as CSSProperties) : undefined}
                aria-labelledby={`${id}-l`}
                aria-describedby={note != null ? `${id}-h` : undefined}
              >
                <span id={`${id}-l`} hidden>
                  {o.label}
                </span>
                {note != null && (
                  <span id={`${id}-h`} hidden>
                    {note}
                  </span>
                )}
              </Radio.Root>
            );
            return tips ? (
              <Tooltip key={key} content={o.label}>
                {chip}
              </Tooltip>
            ) : (
              chip
            );
          }
          if (cards)
            return (
              <Radio.Root
                key={key}
                value={o.value}
                readOnly={off}
                aria-disabled={off || undefined}
                data-disabled={off || undefined}
                nativeButton
                render={<button type="button" />}
                inputRef={pinInput()}
                className={panel ? cn("mu-radio-line mu-hit", o.className) : cn("mu-radio-tile", o.className)}
                data-lead={o.lead != null || undefined}
                data-first-stop={(panel && o.value === value) || undefined}
                aria-labelledby={`${id}-l`}
                aria-describedby={note != null ? `${id}-h` : undefined}
              >
                {o.lead != null && !panel && (
                  <span aria-hidden="true" data-slot="radio-lead" className="mu-radio-lead">
                    {o.lead}
                  </span>
                )}
                <span id={`${id}-l`} data-slot="radio-label" className="mu-radio-label">
                  {o.label}
                </span>
                {panel ? (
                  <Radio.Indicator aria-hidden="true" className="mu-radio-tick">
                    {TICK}
                  </Radio.Indicator>
                ) : (
                  <span aria-hidden="true" data-slot="radio-box" className="mu-radio-box" data-size={size}>
                    {dot}
                  </span>
                )}
                {note != null && (
                  <span id={`${id}-h`} data-slot="radio-hint" className="mu-radio-hint">
                    {note}
                  </span>
                )}
              </Radio.Root>
            );
          // a row is the label (a press on its words or its hint picks it); the dot is the radio, named by its words
          return (
            <label
              key={key}
              htmlFor={id}
              data-slot="radio-row"
              className={cn("mu-radio-row mu-hit", o.className)}
              data-disabled={off || undefined}
            >
              <Radio.Root
                id={id}
                value={o.value}
                readOnly={off}
                aria-disabled={off || undefined}
                data-disabled={off || undefined}
                nativeButton
                render={<button type="button" />}
                inputRef={pinInput()}
                data-slot="radio-box"
                className="mu-radio mu-radio-box mu-hit"
                data-size={size}
                aria-labelledby={`${id}-l`}
                aria-describedby={note != null ? `${id}-h` : undefined}
              >
                {dot}
              </Radio.Root>
              <span id={`${id}-l`} data-slot="radio-label" className="mu-radio-label">
                {o.label}
              </span>
              {note != null && (
                <span id={`${id}-h`} data-slot="radio-hint" className="mu-radio-hint">
                  {note}
                </span>
              )}
            </label>
          );
        })}
      </Base>
      {hint != null && <FieldHint id={`${uid}-hint`}>{hint}</FieldHint>}
      {error !== undefined && <FieldError id={`${uid}-error`}>{error}</FieldError>}
    </DirectionProvider>
  );
  // a visible question makes the group a fieldset named by it
  return legend != null ? (
    <fieldset {...(root as ComponentPropsWithoutRef<"fieldset">)} ref={box as RefObject<HTMLFieldSetElement | null>}>
      <legend id={`${uid}-q`} className="mu-radio-legend">
        {legend}
        {/* required: the eye's mark (a screen reader hears "required" from the group) */}
        {required && <RequiredMark />}
      </legend>
      {body}
    </fieldset>
  ) : (
    <div {...root} ref={box}>
      {body}
    </div>
  );
}

/* generic over its values, so forwardRef's result is typed back to the generic signature */
export const RadioGroup = forwardRef(RadioGroupInner) as <V extends string = string>(
  props: RadioGroupProps<V> & RefAttributes<HTMLDivElement>,
) => ReactElement | null;
