"use client";
// @mu-release 1.0.0

/* ══ Number field ══════════════════════════════════════════
   A figure in the core field's well, written and read in the person's
   locale (thousands marks, the decimal mark, full-width figures typed
   through an input method), with two quiet keys at the well's end,
   fewer and more, 4 apart. The keys are out of the Tab order: in the
   field the arrow keys step by `step`, Shift with an arrow or Page
   Up/Down by `bigStep`, and Home/End go to the least and the most. A
   tap on a key steps once, on release (a press let go elsewhere steps
   nothing); held, the key repeats until it is let go or meets a limit.
   At a limit that key turns off and says why; only the key fades, never
   the well. A typed figure past a limit goes back to the limit when the
   field is left or Enter is pressed, and the line under the field says
   so ("50 is the most, so 75 became 50."). Words that are no figure go
   back to the last figure. `onValueChange` hears every change (a typed
   figure, a step, a figure going back to its limit); `onCommit` hears
   Enter, as the core field's does. Empty is null.
   With a `name` it sends the plain figure ("1250.5"), never the marks.
   `stepper={false}` is the figure alone. It takes the core field's
   frame: label, hint, error, required, read-only, off with a reason. */

import "../tokens.css";
import "../field/Field"; // first, so the two keys' gap and the well's fade (number-field.css) come after the field's
import "./number-field.css";
import {
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { announce } from "../announcer/Announcer";
import { Field, type FieldProps } from "../field/Field";
import { useValue } from "../float";
import { formatNumber, numberFormat, parseNumber } from "../format";
import { Minus, Plus } from "../icon/icons";
import { composing, longPress } from "../input";
import { Key } from "../key/Key";
import { fill, useWords } from "../language";
import { useLocale } from "../locale";

export type NumberFieldLabels = {
  /** The key that takes a step off. */
  fewer?: string;
  /** The key that adds a step. */
  more?: string;
  /** Why the fewer key is off at the least ({min}). */
  least?: string;
  /** Why the more key is off at the most ({max}). */
  most?: string;
  /** Said under the field when a typed figure under the least went back to it ({min}, {typed}). */
  wentLeast?: string;
  /** Said under the field when a typed figure over the most went back to it ({max}, {typed}). */
  wentMost?: string;
  /** Said under the field when typed words that are no figure gave way to the last one ({typed}). */
  notNumber?: string;
};

/** The locale's number format options, as core/format takes them. */
export type NumberFormat = NonNullable<Parameters<typeof formatNumber>[1]>;

const WORDS: Required<NumberFieldLabels> = {
  fewer: "Fewer",
  more: "More",
  least: "{min} is the least.",
  most: "{max} is the most.",
  wentLeast: "{min} is the least, so {typed} became {min}.",
  wentMost: "{max} is the most, so {typed} became {max}.",
  notNumber: "“{typed}” can't be read as a number.",
};

export type NumberFieldProps = Omit<
  FieldProps,
  "value" | "defaultValue" | "onChange" | "onCommit" | "type" | "start" | "valid" | "count" | "validate"
> & {
  /** The figure, when you hold it (with onValueChange); null is empty. */
  value?: number | null;
  /** The figure it starts with, then it keeps its own. */
  defaultValue?: number | null;
  /** Every change: each key typed that reads as a figure, each step, and a typed figure going back to its limit on
   * leaving. A typed figure is handed over as typed, before any limit is applied. */
  onValueChange?: (value: number | null) => void;
  /** Enter: the figure taken, inside the limits (the core field's `onCommit`, with the figure for the words). */
  onCommit?: (value: number | null) => void;
  /** The least and the most it takes. */
  min?: number;
  max?: number;
  /** One step: an arrow key, or a key's tap. */
  step?: number;
  /** A big step: Shift with an arrow, Page Up/Down. Left out, ten steps. */
  bigStep?: number;
  /** How the figure is written (the locale's number format options, its digits: `{ maximumFractionDigits: 2 }`). A unit goes in
   * `end`, not here: the field reads back what it writes. */
  format?: NumberFormat;
  /** `false`: the figure alone, with no keys (the arrow keys still step). */
  stepper?: boolean;
  /** After the figure, before the keys: a unit ("seats", "%"). */
  end?: ReactNode;
  /** Its words. */
  labels?: NumberFieldLabels;
  /** The locale it writes and reads in; left out, the app's. */
  locale?: string;
};

// how often a held key steps, once the hold has begun
const REPEAT = 80;
// a figure's decimals: 0.25 has two, 1e-7 seven
const places = (n: number) => {
  const [m = "", e = 0] = String(n).split("e-");
  return Math.min(20, (m.split(".")[1]?.length ?? 0) + +e);
};
// a sum on the figures' own decimals, so 0.1 and 0.2 make 0.3
const sum = (a: number, b: number) => +(a + b).toFixed(Math.max(places(a), places(b)));

export const NumberField = forwardRef<HTMLInputElement, NumberFieldProps>(function NumberField(
  {
    value,
    defaultValue = null,
    onValueChange,
    onCommit,
    min,
    max,
    step = 1,
    bigStep,
    format,
    stepper = true,
    end,
    labels,
    locale,
    name,
    hint,
    className,
    onKeyDown,
    onBlur,
    onRevert,
    ...rest
  },
  ref,
) {
  const L = useWords("core-number-field", WORDS, labels);
  const at = useLocale(locale);
  const own = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => own.current as HTMLInputElement);
  const [now, set] = useValue<number | null>(value, defaultValue, onValueChange);
  // the words while they are typed; null while the field shows its figure as written by the locale
  const [draft, setDraft] = useState<string | null>(null);
  // what the line under the field says after a figure went back to a limit
  const [said, setSaid] = useState("");
  const [held, setHeld] = useState(0);
  // the last figure handed out, and the last one taken (what Esc puts back)
  const sent = useRef(now);
  const taken = useRef(now);
  // a figure put in from outside while words are typed: the words give way to it
  useEffect(() => {
    if (Object.is(now, sent.current)) return;
    sent.current = now;
    taken.current = now;
    setDraft(null);
  }, [now]);

  const off = !!rest.disabled;
  const locked = off || !!rest.readOnly;
  const write = (n: number | null) => (n == null ? "" : formatNumber(n, format, at));
  // full-width figures and marks (an input method's) read as their plain twins, and a currency's mark as the field
  // writes it is set aside: what it shows always reads back
  const mark = numberFormat(format, at)
    .formatToParts(0)
    .find((p) => p.type === "currency")?.value;
  const read = (text: string) =>
    text.trim() ? parseNumber((mark ? text.replace(mark, "") : text).normalize("NFKC"), at) : null;
  // each limit holds alone: a least with no most, a most with no least
  const fit = (n: number) => Math.min(max ?? Infinity, Math.max(min ?? -Infinity, n));
  const give = (n: number | null) => {
    sent.current = n;
    set(n);
  };
  // the figure the keys step from: the words as typed when they read as one, else the figure held
  const typed = draft == null ? now : read(draft);
  const cur = typed == null || Number.isNaN(typed) ? now : typed;
  const atMin = min != null && cur != null && cur <= min;
  const atMax = max != null && cur != null && cur >= max;

  // the words taken (on leaving, or on Enter, which also tells the host): inside the limits, and said if it moved
  const take = (enter?: boolean) => {
    let next = now;
    let line = "";
    if (draft != null) {
      const n = read(draft);
      if (n == null) next = null;
      else if (Number.isNaN(n)) {
        next = taken.current;
        line = fill(L.notNumber, { typed: draft.trim() });
      } else {
        next = fit(n);
        if (next !== n)
          line = fill(next > n ? L.wentLeast : L.wentMost, {
            min: write(min ?? null),
            max: write(max ?? null),
            typed: write(n),
          });
      }
    } else if (now != null) next = fit(now);
    setDraft(null);
    setSaid(line);
    if (line) announce(own.current, line);
    if (!Object.is(next, now)) give(next);
    taken.current = next;
    if (enter) onCommit?.(next);
  };
  const go = (next: number) => {
    setSaid("");
    setDraft(null);
    taken.current = next;
    if (!Object.is(next, now)) give(next);
  };
  // from nothing: the least when there is one, else one step from zero
  const stepBy = (by: number) => !locked && go(cur == null ? (min ?? fit(by)) : fit(sum(cur, by)));
  const big = bigStep ?? step * 10;
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || composing(e) || locked || e.altKey || e.ctrlKey || e.metaKey) return;
    const by = (
      {
        ArrowUp: e.shiftKey ? big : step,
        ArrowDown: e.shiftKey ? -big : -step,
        PageUp: big,
        PageDown: -big,
      } as Record<string, number>
    )[e.key];
    // Home and End go to a limit there is; with none they stay the caret's
    const to = e.key === "Home" ? min : e.key === "End" ? max : undefined;
    if (!by && to == null) return;
    e.preventDefault();
    if (by) stepBy(by);
    else if (to != null) go(to);
  };

  // a held key: after the long press it steps every REPEAT ms, until it is let go, leaves the key or meets a limit.
  // The two presses are made once, so a press outlives the renders its own steps cause; they read the latest step
  const latest = useRef({ stepBy, step });
  useEffect(() => {
    latest.current = { stepBy, step };
  });
  const [run] = useState(() => {
    const it = { ran: false, t: undefined as ReturnType<typeof setInterval> | undefined };
    const stop = () => {
      clearInterval(it.t);
      it.t = undefined;
      setHeld(0);
    };
    const press = (sign: 1 | -1) => {
      const tick = () => latest.current.stepBy(sign * latest.current.step);
      const hold = longPress(() => {
        it.ran = true;
        setHeld(sign);
        tick();
        it.t = setInterval(tick, REPEAT);
      });
      const end = () => {
        hold.onPointerUp();
        stop();
      };
      return {
        // the caret stays where it is: a key's press never takes the focus from the field
        onPointerDown: (e: PointerEvent<HTMLButtonElement>) => {
          e.preventDefault();
          it.ran = false;
          hold.onPointerDown(e);
        },
        onPointerMove: hold.onPointerMove,
        onPointerUp: end,
        onPointerCancel: end,
        onPointerLeave: end,
        onContextMenu: hold.onContextMenu,
        // a tap steps on release; the click that ends a held run steps no further
        onClick: () => {
          if (!it.ran) tick();
          it.ran = false;
        },
      };
    };
    return { stop, fewer: press(-1), more: press(1) };
  });
  useEffect(() => run.stop, [run]);
  // at a limit the key is off: a repeat ends there
  const spent = (held < 0 && atMin) || (held > 0 && atMax);
  useEffect(() => {
    if (spent) run.stop();
  }, [spent, run]);
  const plain = now == null ? "" : String(now);
  const key = (sign: 1 | -1, label: string, edge: boolean, why: string) => (
    <Key
      size={24}
      intent="ghost"
      tabIndex={-1}
      icon={sign < 0 ? <Minus /> : <Plus />}
      label={label}
      className="mu-number-field-key"
      disabled={off || edge}
      reason={off ? undefined : edge ? why : undefined}
      data-stepping={held === sign || undefined}
      {...(sign < 0 ? run.fewer : run.more)}
    />
  );
  return (
    <>
      <Field
        autoComplete="off"
        inputMode={(min ?? -1) < 0 ? "text" : places(step) || format?.maximumFractionDigits ? "decimal" : "numeric"}
        {...rest}
        ref={own}
        data-mu-system="core"
        role="spinbutton"
        aria-valuenow={now ?? undefined}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuetext={now == null ? undefined : write(now)}
        className={cn("mu-number-field", className)}
        hint={said || hint}
        value={draft ?? write(now)}
        onChange={(e) => {
          const text = e.target.value;
          setDraft(text);
          setSaid("");
          const n = read(text);
          if (n == null || !Number.isNaN(n)) give(n);
        }}
        onKeyDown={keys}
        onBlur={(e: FocusEvent<HTMLInputElement>) => {
          onBlur?.(e);
          take();
        }}
        onCommit={() => take(true)}
        // Esc puts the last taken figure back while words are typed; with nothing typed it is the page's own, unless
        // the host takes it (`onRevert`)
        onRevert={
          draft != null || onRevert
            ? () => {
                setDraft(null);
                setSaid("");
                if (!Object.is(taken.current, now)) give(taken.current);
                onRevert?.();
              }
            : undefined
        }
        end={
          end != null || (stepper && !rest.readOnly) ? (
            <>
              {end != null && <span className="mu-number-field-end">{end}</span>}
              {stepper && !rest.readOnly && key(-1, L.fewer, atMin, fill(L.least, { min: write(min ?? null) }))}
              {stepper && !rest.readOnly && key(1, L.more, atMax, fill(L.most, { max: write(max ?? null) }))}
            </>
          ) : undefined
        }
      />
      {name != null && !off && <input type="hidden" name={name} value={plain} />}
    </>
  );
});
