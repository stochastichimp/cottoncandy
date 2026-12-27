"use client";
// @mu-release 1.0.0

/* ══ RadioColumns ══════════════════════════════════════════
   One choice laid out in columns: the times of a week, a day a column. One
   radio group with one Tab stop, and its keys go by where the options
   stand: up and down stay in a column, left and right go to the nearest one
   beside it, Home and End to a column's first and last. An option that is
   off is passed over; nothing goes round from the last to the first. Each
   option is an outlined key at 36 (44 to a finger); the chosen one is the
   picked blue with no outline.

   A column with no options says so in one quiet block (`empty`). With
   `across`, the columns stand one under another and each has that many keys
   a row: a phone's morning and afternoon, or a strip of days.

   On Base UI RadioGroup and Radio. */

import "../tokens.css";
import "./radio-columns.css";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup as Base } from "@base-ui/react/radio-group";
import {
  type ComponentPropsWithoutRef,
  type ComponentPropsWithRef,
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useId,
} from "react";
import { cn } from "@/lib/utils";
import { RequiredMark } from "../field/Field";
import { composing, focusBy, pinInput } from "../input";

export type RadioColumnOption<V extends string = string> = {
  value: V;
  label: ReactNode;
  /** Can't be chosen now; give a `reason`, read out with it. */
  disabled?: boolean;
  reason?: string;
};
export type RadioColumn<V extends string = string> = {
  id: string;
  /** Over it: the day, or a part of one. Its options are named within it. */
  name?: ReactNode;
  options: readonly RadioColumnOption<V>[];
  /** Said in their place when there are none: "Full". */
  empty?: ReactNode;
};
export type RadioColumnsProps<V extends string = string> = Omit<
  ComponentPropsWithoutRef<"div">,
  "children" | "defaultValue" | "onChange" | "dir"
> & {
  columns: readonly RadioColumn<V>[];
  /** This many options a row, the columns one under another: a phone's way. Left out, the columns stand side by side. */
  across?: number;
  value?: V;
  defaultValue?: V;
  onValueChange?: (value: V) => void;
  /** Names the group for a screen reader. */
  label: string;
  /** The visible question over the columns: the group is a fieldset named by it, and `required` draws its mark there. */
  legend?: ReactNode;
  /** The form field's name. */
  name?: string;
  disabled?: boolean;
  required?: boolean;
};

const SIDE = { ArrowLeft: -1, ArrowRight: 1 } as const;
const DOWN = { ArrowUp: -1, ArrowDown: 1 } as const;
const isSide = (key: string): key is keyof typeof SIDE => key in SIDE;
const isDown = (key: string): key is keyof typeof DOWN => key in DOWN;

/** Where a key leads from the option it was pressed on, by where they stand on the page: it reads the same right to left. */
function next(from: HTMLElement, all: readonly HTMLElement[], key: string) {
  const at = from.getBoundingClientRect();
  const mid = (r: DOMRect) => r.top + r.height / 2;
  let to: HTMLElement | undefined;
  let least = Number.POSITIVE_INFINITY;
  for (const el of all) {
    const r = el.getBoundingClientRect();
    let far: number;
    if (isDown(key)) {
      // in the same column: they share some of their width
      const gap = (mid(r) - mid(at)) * DOWN[key];
      if (gap < 1 || r.left >= at.right || r.right <= at.left) continue;
      far = gap;
    } else if (isSide(key)) {
      const gap = SIDE[key] > 0 ? r.left - at.right : at.left - r.right;
      if (gap < -1) continue;
      // the nearest column first, then the nearest in it
      far = Math.round(gap) * 1e4 + Math.abs(mid(r) - mid(at));
    } else return undefined;
    if (far < least) [to, least] = [el, far];
  }
  return to;
}

/* heard before Base UI's own keys, which go through the options in one line, round and round */
const steer = (e: KeyboardEvent<HTMLElement>) => {
  if (composing(e)) return e.stopPropagation();
  const from = (e.target as HTMLElement).closest<HTMLElement>("[role=radio]");
  const ends = e.key === "Home" || e.key === "End";
  if (!from || !(ends || isSide(e.key) || isDown(e.key))) return;
  e.preventDefault();
  e.stopPropagation();
  const free = (root: Element) => [...root.querySelectorAll<HTMLElement>('[role=radio]:not([aria-disabled="true"])')];
  const own = free(from.closest(".mu-radio-column") ?? e.currentTarget);
  const to = ends ? own.at(e.key === "Home" ? 0 : -1) : next(from, free(e.currentTarget), e.key);
  if (!to || to === from) return;
  focusBy(to, { preventScroll: false });
  to.click();
};

/* the width shared so that every key stands on whole pixels: each column from one rounded share to the next */
const tracks = (n: number) => {
  const to = (i: number) => `round((100% + var(--mu-radio-columns-gap)) * ${i} / ${n}, 1px)`;
  return Array.from({ length: n }, (_, i) => `calc(${to(i + 1)} - ${to(i)} - var(--mu-radio-columns-gap))`).join(" ");
};

function RadioColumnsInner<V extends string>(
  {
    columns,
    across,
    value,
    defaultValue,
    onValueChange,
    label,
    legend,
    name,
    disabled,
    required,
    className,
    style,
    ...rest
  }: RadioColumnsProps<V>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  const uid = useId();
  const asked = legend != null;
  const root = { "data-slot": "radio-columns", ...rest, ref, "data-mu-system": "core" };
  const group = (
    <Base
      {...(!asked && root)}
      data-across={across}
      className={cn("mu-radio-columns", !asked && className)}
      style={{ ...(!asked && style), "--mu-radio-columns": tracks(across ?? columns.length) } as CSSProperties}
      value={value}
      defaultValue={defaultValue}
      onValueChange={(v: unknown) => onValueChange?.(v as V)}
      name={disabled ? undefined : name}
      readOnly={disabled}
      aria-disabled={disabled || undefined}
      required={required}
      aria-label={asked ? undefined : label}
      aria-labelledby={asked ? `${uid}-q` : undefined}
      onKeyDownCapture={steer}
    >
      {columns.map((c, i) => {
        const id = `${uid}-${i}`;
        return (
          <div key={c.id} className="mu-radio-column" {...(c.name != null && { role: "group", "aria-labelledby": id })}>
            {c.name != null && (
              <p id={id} className="mu-radio-column-name" data-empty={!c.options.length || undefined}>
                {c.name}
              </p>
            )}
            {c.options.map((o, n) => {
              const off = o.disabled || disabled;
              const why = o.disabled ? o.reason : undefined;
              return (
                <Radio.Root
                  key={o.value}
                  value={o.value}
                  readOnly={off}
                  aria-disabled={off || undefined}
                  data-disabled={off || undefined}
                  nativeButton
                  render={<button type="button" />}
                  inputRef={pinInput()}
                  className="mu-radio-key mu-hit"
                  aria-describedby={why ? `${id}-${n}` : undefined}
                >
                  {o.label}
                  {why && (
                    <span id={`${id}-${n}`} hidden>
                      {why}
                    </span>
                  )}
                </Radio.Root>
              );
            })}
            {!c.options.length && c.empty != null && <p className="mu-radio-column-none">{c.empty}</p>}
          </div>
        );
      })}
    </Base>
  );
  if (!asked) return group;
  return (
    <fieldset
      {...(root as ComponentPropsWithRef<"fieldset">)}
      className={cn("mu-radio-columns-asked", className)}
      style={style}
    >
      <legend id={`${uid}-q`}>
        {legend}
        {/* required: the eye's mark (a screen reader hears "required" from the group) */}
        {required && <RequiredMark />}
      </legend>
      {group}
    </fieldset>
  );
}

/* generic over its values, so forwardRef's result is typed back to the generic signature */
export const RadioColumns = forwardRef(RadioColumnsInner) as <V extends string = string>(
  props: RadioColumnsProps<V> & RefAttributes<HTMLDivElement>,
) => ReactElement | null;
