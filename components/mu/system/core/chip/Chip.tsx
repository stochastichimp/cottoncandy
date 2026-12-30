"use client";
// @mu-release 1.0.0

/* ══ Chip ══════════════════════════════════════════════════
   A small 24px label on an ink plate: a kind, a scope, a source, a count.
   Colour is never its fill: a tone colours only its dot or its glyph (an
   identity or a state on the mark), so a row of chips stays quiet. With
   `onClick` or a pressed state it is a button (a filter, a pick): pressed,
   it takes the "on" wash, a hairline and a tick in a slot that opens, so
   it reads without colour (with `tick={false}`, the wash and hairline
   alone, its width kept: a row of filters that must not move); a `quiet` pick (a chart's legend key) keeps
   its plate when on and, off, greys out and is struck through. With
   `onRemove` it carries a × named for what it removes, and folds away
   before it tells you. A filter's chip says `label` and `value` ("Status
   Failed"), and with `onOpen` its words press to reopen what set it. A
   tone's meaning is said in words with `toneLabel`. Its words cut at the
   end and show in full on hover; to a finger they wrap. */

import "../tokens.css";
import "./chip.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type PointerEvent,
  type ReactNode,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { fill, type SomeOf, useWords } from "../language";
import { durationOf } from "../motion";
import { UNSEEN } from "../unseen";

/** What the × says on its own: `remove` when the chip's words are not text, `removeThis` with `{name}`, its words. */
export type ChipLabels = { remove: string; removeThis: string };
export const CHIP_LABELS: ChipLabels = { remove: "Remove", removeThis: 'Remove "{name}"' };

export type ChipTone = "ok" | "fail" | "ask" | "work" | "info" | "pink" | "ink";
/** a pick (pressed, or not) can't be removed or reopened; a removable or reopening chip is no button itself */
type ChipKind =
  | { onRemove?: never; removeLabel?: never; onOpen?: never }
  | {
      onRemove?: () => void;
      removeLabel?: string;
      onOpen?: () => void;
      pressed?: never;
      defaultPressed?: never;
      onPressedChange?: never;
      onClick?: never;
    };
export type ChipProps = Omit<ComponentPropsWithoutRef<"button">, "children"> & {
  children?: ReactNode;
  /** The colour of its dot or glyph. */
  tone?: ChipTone;
  /** A 12-unit glyph before the words; left out, a dot when it has a tone. */
  icon?: ReactNode;
  /** A pick's state (aria-pressed): the "on" wash, a hairline and a tick. */
  pressed?: boolean;
  /** A pick that keeps its own state, starting here. */
  defaultPressed?: boolean;
  /** Told the new state on each press. */
  onPressedChange?: (pressed: boolean) => void;
  /** A quiet pick (a legend's key): on, it keeps its plate (no wash, no tick); off, its words grey out and are struck
      through and its mark dims. Still a button with aria-pressed and its focus ring. */
  quiet?: boolean;
  /** A pick's tick in its opening slot; `false` leaves it out, so a press never changes the chip's width (a row of
      filters whose neighbours must not move): the "on" wash and its hairline say it alone. */
  tick?: boolean;
  /** A number after the words, quiet and tabular. */
  count?: ReactNode;
  /** Makes it removable: a × at its end. */
  onRemove?: () => void;
  /** It goes at once, for one that something else takes the place of; left out, it folds away first. */
  removeNow?: boolean;
  /** The ×'s name; left out, Remove "<the words>". */
  removeLabel?: string;
  /** A filter's field ("Status"), quiet before its `value`. */
  label?: ReactNode;
  /** A filter's picked value ("Failed"), in ink after its `label`. */
  value?: ReactNode;
  /** Its words press to reopen what set it (a filter chip reopens its menu). */
  onOpen?: () => void;
  /** What the tone means, said and never drawn ("failed"): the dot alone is colour. */
  toneLabel?: string;
  /** Its own words (`CHIP_LABELS`); `removeLabel` wins over them. */
  labels?: SomeOf<ChipLabels>;
} & ChipKind;

const TONE: Partial<Record<ChipTone, string>> = {
  ok: "mint",
  fail: "cherry",
  ask: "amber",
  work: "lilac",
  info: "sky",
  pink: "pink",
};
const TICK = (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d="M2.5 6.5l2.5 2.5 4.5-5.5" />
  </svg>
);
const X = (
  <svg viewBox="0 0 12 12" aria-hidden="true">
    <path d="M3.5 3.5l5 5m0-5l-5 5" />
  </svg>
);
// words that are not plain text: the full words on hover, when they are cut
const peek = (e: PointerEvent<HTMLElement>) => {
  const w = e.currentTarget.querySelector(".mu-chip-words");
  if (w && !e.currentTarget.getAttribute("aria-label"))
    e.currentTarget.title = w.scrollWidth > w.clientWidth ? (w.textContent ?? "") : "";
};
const plain = (x: ReactNode): x is string | number => typeof x === "string" || typeof x === "number";

export const Chip = forwardRef<HTMLElement, ChipProps>(function Chip(props, ref) {
  const {
    tone,
    icon,
    pressed,
    defaultPressed,
    onPressedChange,
    quiet,
    tick = true,
    count,
    onRemove,
    removeNow,
    removeLabel,
    label,
    value,
    onOpen,
    toneLabel,
    labels,
    children,
    className,
    onClick,
    type = "button",
    ...rest
  } = props as ChipProps & { onRemove?: () => void; removeLabel?: string; onOpen?: () => void };
  const L = useWords("core-chip", CHIP_LABELS, labels);
  const [own, setOwn] = useState(defaultPressed);
  const at = useRef<HTMLElement | null>(null);
  useImperativeHandle(ref, () => at.current as HTMLElement);
  const id = useId();
  const going = useRef(false);
  const on = pressed ?? own;
  const pick = on !== undefined || !!onPressedChange;
  const mark = icon ?? (tone ? <i className="mu-chip-dot" /> : null);
  const words =
    value != null ? (
      <>
        <span className="mu-chip-label">{label}</span> <span className="mu-chip-value">{value}</span>
      </>
    ) : (
      (children ?? label)
    );
  // the words as text, when they are text: the ×'s name and the title, which a finger never needs to hover for
  const said =
    value != null
      ? plain(label) && plain(value)
        ? `${label}: ${value}`
        : null
      : plain(children ?? label)
        ? `${children ?? label}`
        : null;
  const titled = rest.title ?? (said !== null && !rest["aria-label"] ? said : undefined);
  const shared = {
    "data-slot": "chip",
    ...rest,
    ref: at,
    title: titled,
    "data-mu-system": "core",
    "data-tone": tone,
    "data-quiet": quiet && pick ? "" : undefined,
    className: cn("mu-chip", className),
    onPointerEnter: (e: PointerEvent<HTMLElement>) => {
      rest.onPointerEnter?.(e as PointerEvent<HTMLButtonElement>);
      if (titled === undefined) peek(e);
    },
  };
  // the chip folds its width away on the travel curve, then tells the host; with no motion, at once
  const remove = () => {
    const el = at.current;
    if (!onRemove || going.current) return;
    const t = durationOf(el, "--mu-row");
    if (removeNow || !el || !t || typeof el.animate !== "function") return onRemove();
    going.current = true;
    el.setAttribute("data-leaving", "");
    const gap = parseFloat(getComputedStyle(el.parentElement ?? el).columnGap) || 0;
    const fold = el.animate(
      [
        { width: `${el.offsetWidth}px`, opacity: 1 },
        { width: "0px", opacity: 0, paddingInline: "0px", marginInlineEnd: `${-gap}px` },
      ],
      {
        duration: t,
        easing: getComputedStyle(el).getPropertyValue("--mu-ease-travel").trim() || "ease",
      },
    );
    fold.onfinish = () => {
      going.current = false;
      // folded: held out of the row until the host takes it away; a chip the host keeps comes back
      el.style.display = "none";
      onRemove();
      requestAnimationFrame(() => {
        if (!el.isConnected) return;
        el.style.display = "";
        el.removeAttribute("data-leaving");
      });
    };
  };
  const body = (
    <>
      {pick && !quiet && tick && (
        <span data-slot="chip-tick" className="mu-chip-tick">
          <span>{TICK}</span>
        </span>
      )}
      {mark && (
        <span
          className="mu-chip-mark"
          style={tone && TONE[tone] ? ({ "--mu-chip-tone": `var(--mu-${TONE[tone]})` } as CSSProperties) : undefined}
        >
          {mark}
        </span>
      )}
      {words != null && (
        <span id={`${id}w`} className="mu-chip-words">
          {words}
        </span>
      )}
      {toneLabel && <span className={UNSEEN}>, {toneLabel}</span>}
      {count != null && <span className="mu-chip-count">{count}</span>}
    </>
  );
  if (onRemove || onOpen)
    return (
      <span {...(shared as ComponentPropsWithoutRef<"span">)}>
        {onOpen ? (
          <button type="button" className="mu-chip-open" onClick={onOpen}>
            {body}
          </button>
        ) : (
          body
        )}
        {onRemove && (
          <button
            type="button"
            className="mu-chip-x mu-hit"
            // words that are not text are named from the chip itself: "Remove" and its words
            aria-label={
              removeLabel ?? (said !== null ? fill(L.removeThis, { name: said }) : words == null ? L.remove : undefined)
            }
            aria-labelledby={removeLabel || said !== null || words == null ? undefined : `${id}x ${id}w`}
            onClick={remove}
          >
            {!removeLabel && said === null && words != null && (
              <span id={`${id}x`} hidden>
                {L.remove}
              </span>
            )}
            {X}
          </button>
        )}
      </span>
    );
  return onClick || pick ? (
    <button
      {...(shared as ComponentPropsWithoutRef<"button">)}
      type={type}
      aria-pressed={on}
      onClick={(e) => {
        // aria-disabled holds it: a press, Enter and Space do nothing
        if (`${rest["aria-disabled"]}` === "true") return e.preventDefault();
        onClick?.(e);
        if (!pick) return;
        setOwn(!on);
        onPressedChange?.(!on);
      }}
    >
      {body}
    </button>
  ) : (
    <span {...(shared as ComponentPropsWithoutRef<"span">)}>{body}</span>
  );
});
