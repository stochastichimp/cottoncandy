"use client";
// @mu-release 1.0.0

/* ══ Slider ════════════════════════════════════════════════
   A number on a line: a 4 track of ink at 14% with an ink fill, and a
   16 raised thumb (the key's paint, rim and drop) in a 24 band, 44 to a
   finger. Its label 13 at 500 on the left, the value 13 tabular in ink-2
   on the right. Ticks are 1 × 6 with 12 labels under them; `range` has
   two thumbs. Hover steps the thumb's rim up; a drag lifts it to 1.12
   with the value in a tip above it, and the thumb follows the hand
   exactly, between steps too; let go, it lands on the nearest step on
   spring.glide (the value it reports is always a step). A press on the
   track glides the thumb there, and a drag that follows takes it over
   in flight. The arrows move a step, Shift+arrow ten, Home and End to
   the ends, and a key's move glides on spring.glide (no overshoot);
   a keyboard's focus shows the value in the tip too. It always has a
   name: `label`, or an `aria-label` the thumb takes. A `hint` sits
   under it (an off slider's `reason` in its place).
   Under reduced motion it tracks the hand and snaps where it lands.
   The thumb and its tip move by translate and the fill by clip-path,
   each from its own variable: nothing lays out as it moves. Off, it is at 0.45 and says why under it.
   Read-only (`readOnly`), it is at full ink with the thumb flat, a key or
   a press moves nothing, and its value stays in the form.
   On Base UI Slider: `value` / `defaultValue` / `onValueChange` for one
   thumb, `range` / `defaultRange` / `onRangeChange` for two, and
   `onCommit` when a drag or a key lets go. */

import "../tokens.css";
import "./slider.css";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Slider as Base } from "@base-ui/react/slider";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { useValue } from "../float";
import { composing, focusBy, pinInput } from "../input";
import { useWords } from "../language";
import { durationOf } from "../motion";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
/* an input method's keys belong to its composition: Base UI's own key handlers never see them */
const quiet = (e: KeyboardEvent) => {
  if (composing(e)) e.stopPropagation();
};

/** A slider always has a name: its visible `label`, or else an `aria-label` (or `aria-labelledby`) its thumb takes. */
type SliderName =
  | { label: ReactNode }
  | { label?: undefined; "aria-label": string }
  | { label?: undefined; "aria-labelledby": string };

export type SliderProps = Omit<ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange" | "dir"> & {
  /** One thumb's value (controlled, with onValueChange). */
  value?: number;
  /** One thumb's first value (uncontrolled); min without one. */
  defaultValue?: number;
  /** Every move, as it happens. */
  onValueChange?: (value: number) => void;
  /** Two thumbs' values (controlled, with onRangeChange). */
  range?: [number, number];
  /** Two thumbs' first values (uncontrolled). */
  defaultRange?: [number, number];
  /** Every move of either thumb. */
  onRangeChange?: (range: [number, number]) => void;
  /** When a drag or a key lets go: the value to act on. */
  onCommit?: (value: number | [number, number]) => void;
  min?: number;
  max?: number;
  /** One arrow's move; Shift+arrow moves ten of them. */
  step?: number;
  /** A smaller step while the hand holds it; let go, it lands on a whole `step`. */
  fine?: number;
  /** The words on the left, 13 at 500; left out, an `aria-label` names it. */
  label?: ReactNode;
  /** A quieter line under it (an off slider's `reason` takes its place). */
  hint?: ReactNode;
  /** A range's words: its thumbs' names (`from` "From", `to` "To") and what stands between its two values (" – "). */
  labels?: { from?: string; to?: string; between?: string };
  /** How the value reads, on the right and in the drag's tip ("0.7", "$8"). */
  format?: (value: number) => string;
  /** Ticks at these values, with their labels under them. */
  marks?: { value: number; label?: ReactNode }[];
  /** Why it can't move now (with `disabled`): said under it. */
  reason?: string;
  disabled?: boolean;
  /** Read, not changed (`data-readonly`): full ink, a key or a press moves nothing; its value stays in the form. */
  readOnly?: boolean;
  /** The form field's name. */
  name?: string;
} & SliderName;

/** Its words, for a language pack ("core-slider"). */
export const SLIDER_LABELS = { from: "From", to: "To", between: " – " };

export const Slider = forwardRef<HTMLDivElement, SliderProps>(function Slider(
  {
    value,
    defaultValue,
    onValueChange,
    range,
    defaultRange,
    onRangeChange,
    onCommit,
    min = 0,
    max = 100,
    step = 1,
    fine = step,
    label,
    hint,
    labels,
    format = String,
    marks,
    reason,
    disabled,
    readOnly,
    name,
    className,
    style,
    ...rest
  },
  ref,
) {
  const id = useId();
  const two = range !== undefined || defaultRange !== undefined;
  // its values: held by the host (range, or value) or by itself, through the core's useValue; each change is said in
  // its own words (onRangeChange or onValueChange)
  const [held, hold] = useValue<number[]>(
    two ? range : value === undefined ? undefined : [value],
    two ? (defaultRange ?? [min, max]) : [defaultValue ?? min],
  );
  const now = two ? held : [held[0] ?? min];
  const at = (v: number) => `${((Math.min(max, Math.max(min, v)) - min) / (max - min || 1)) * 100}%`;
  const from = two ? (now[0] ?? min) : min;
  const to = now[now.length - 1] ?? min;
  const L = useWords("core-slider", SLIDER_LABELS, labels);
  const words = two ? `${format(from)}${L.between}${format(to)}` : format(to);
  const frac = (v: number) => (Math.min(max, Math.max(min, v)) - min) / (max - min || 1);
  // the nearest step, as Base UI rounds a key's move (and never a float's tail: 0.7000000001)
  const snap = (v: number, by = step) =>
    Math.min(max, Math.max(min, +(min + Math.round((v - min) / by) * by).toFixed(10)));
  const why = disabled && reason ? reason : undefined;
  // the line under it: an off slider's reason, or its hint
  const note = why ?? hint;
  // with no label shown, the name the caller gave is the thumb's (Base UI names a thumb from the visible label only)
  const named = label == null ? (rest as { "aria-label"?: string })["aria-label"] : undefined;
  const by = label == null ? rest["aria-labelledby"] : `${id}-l`;
  // off or read-only, a key or a press moves nothing (Base UI's slider has no read-only of its own)
  const still = disabled || readOnly;
  const box = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => box.current as HTMLDivElement);
  // under dir="rtl" the arrows mirror: Base UI takes the side from its DirectionProvider, so it is told the page's
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr");
  useIso(() => setDir(box.current && getComputedStyle(box.current).direction === "rtl" ? "rtl" : "ltr"));
  // one value moved by the hand, as a key's move is reported
  const put = (i: number, v: number) => {
    const list = [...now];
    list[i] = v;
    hold(list);
    if (two) onRangeChange?.([list[0] ?? min, list[1] ?? max]);
    else onValueChange?.(list[0] ?? min);
    return list;
  };
  /* the hand: the thumb under it follows it exactly (its own --mu-sl-hand, a fraction, and the fill's edge on the
     fill), the value it reports is the nearest step, and on letting go both glide to that step. A press on the track
     glides the thumb to the spot; a drag that follows keeps the glide until the thumb reaches the hand, then holds it
     there (no jump). A finger may be scrolling the page: nothing moves until it goes sideways or lifts where it fell,
     and a press the page takes for its scroll puts back what it moved. Off or read-only, a press does nothing. */
  const press = (e: PointerEvent<HTMLDivElement>) => {
    if (still) {
      e.stopPropagation();
      return;
    }
    if (e.button || !e.isPrimary || !box.current) return;
    e.stopPropagation();
    e.preventDefault();
    const root = box.current;
    const track = root.querySelector<HTMLElement>(".mu-sl-track");
    const fill = root.querySelector<HTMLElement>(".mu-sl-fill");
    const thumbs = [...root.querySelectorAll<HTMLElement>(".mu-sl-thumb")];
    if (!track || !fill || !thumbs.length) return;
    const r = track.getBoundingClientRect();
    const rtl = dir === "rtl";
    const along = (x: number) => Math.min(1, Math.max(0, (rtl ? r.right - x : x - r.left) / (r.width || 1)));
    const p0 = along(e.clientX);
    const grabbed = thumbs.findIndex((t) => t.contains(e.target as Node));
    const i =
      grabbed >= 0
        ? grabbed
        : two
          ? Math.abs(p0 - frac(now[0] ?? min)) < Math.abs(p0 - frac(now[1] ?? max)) ||
            (p0 < frac(now[0] ?? min) && now[0] === now[1])
            ? 0
            : 1
          : 0;
    const th = thumbs[i];
    if (!th) return;
    // a press on the thumb keeps where the hand took it, so it never jumps to the hand's middle
    const off = grabbed >= 0 ? p0 - frac(now[i] ?? min) : 0;
    const lo = two && i === 1 ? frac(now[0] ?? min) : 0;
    const hi = two && i === 0 ? frac(now[1] ?? max) : 1;
    const edge = two && i === 0 ? "--mu-sl-hand-from" : "--mu-sl-hand-to";
    const glide = durationOf(root, "--mu-glide", 600);
    const t0 = performance.now();
    const was = now[i] ?? min;
    let chasing = grabbed < 0 && glide > 0;
    let list = now;
    let last = was;
    let begun = false;
    const hold = () => {
      root.setAttribute("data-held", "");
      th.setAttribute("data-held", "");
    };
    const place = (x: number) => {
      const q = Math.min(hi, Math.max(lo, along(x) - off));
      th.style.setProperty("--mu-sl-hand", String(q));
      fill.style.setProperty(edge, `${q * 100}%`);
      const v = snap(min + q * (max - min), fine);
      if (v !== last) {
        last = v;
        list = put(i, v);
      }
    };
    const begin = () => {
      begun = true;
      focusBy(th.querySelector("input"));
      if (!chasing) hold();
    };
    if (e.pointerType !== "touch") {
      begin();
      place(e.clientX);
    }
    const move = (m: globalThis.PointerEvent) => {
      if (m.pointerId !== e.pointerId) return;
      if (!begun) {
        const across = Math.abs(m.clientX - e.clientX);
        if (across < 4 || across <= Math.abs(m.clientY - e.clientY)) return;
        begin();
      }
      if (chasing) {
        // in flight: hand over to the hand once the thumb has reached it (or its glide is long done)
        const b = th.getBoundingClientRect();
        if (Math.abs(b.left + b.width / 2 - m.clientX) < 1 || performance.now() - t0 > glide * 1.5) {
          chasing = false;
          hold();
        }
      }
      place(m.clientX);
    };
    const up = (u: globalThis.PointerEvent) => {
      if (u.pointerId !== e.pointerId) return;
      removeEventListener("pointermove", move);
      removeEventListener("pointerup", up);
      removeEventListener("pointercancel", up);
      const taken = u.type === "pointercancel";
      if (!begun) {
        if (taken) return;
        begin(); // a tap
        place(e.clientX);
      } else if (taken && last !== was) put(i, was);
      else if (fine !== step && snap(last) !== last) list = put(i, snap(last));
      // let go: the glide comes back and the thumb and the fill land on the step, in one style change
      root.removeAttribute("data-held");
      th.removeAttribute("data-held");
      th.style.removeProperty("--mu-sl-hand");
      fill.style.removeProperty(edge);
      if (!taken) onCommit?.(two ? [list[0] ?? min, list[1] ?? max] : (list[0] ?? min));
    };
    addEventListener("pointermove", move);
    addEventListener("pointerup", up);
    addEventListener("pointercancel", up);
  };
  return (
    <DirectionProvider direction={dir}>
      <Base.Root
        data-slot="slider"
        {...(rest as object)}
        ref={box}
        data-mu-system="core"
        data-marks={marks?.length ? "" : undefined}
        value={now}
        min={min}
        max={max}
        step={step}
        largeStep={step * 10}
        // off, it stays focusable (aria-disabled, never Base UI's disabled): it moves for nothing and its value
        // leaves the form
        aria-disabled={disabled || undefined}
        data-disabled={disabled ? "" : undefined}
        data-readonly={readOnly ? "" : undefined}
        onKeyDownCapture={quiet}
        name={disabled ? undefined : name}
        aria-labelledby={by}
        onValueChange={(v: number | readonly number[], d) => {
          if (still) return;
          // the hand is `press`'s alone: Base UI follows a finger by its own touch events too, a scrolling one with it
          if (d.reason === "track-press" || d.reason === "drag") return d.cancel();
          const list = (Array.isArray(v) ? [...v] : [v]) as number[];
          hold(list);
          if (two) onRangeChange?.([list[0] ?? min, list[1] ?? max]);
          else onValueChange?.(list[0] ?? min);
        }}
        onValueCommitted={(v: number | readonly number[]) => {
          if (still) return;
          const list = (Array.isArray(v) ? [...v] : [v]) as number[];
          onCommit?.(two ? [list[0] ?? min, list[1] ?? max] : (list[0] ?? min));
        }}
        className={cn("mu-slider", className)}
        style={style}
      >
        {label != null && (
          <div className="mu-sl-top">
            <span id={`${id}-l`} className="mu-sl-label">
              {label}
            </span>
            <span className="mu-sl-value" aria-hidden="true">
              {words}
            </span>
          </div>
        )}
        <Base.Control className="mu-sl-control" onPointerDownCapture={press}>
          <Base.Track className="mu-sl-track">
            <span
              className="mu-sl-fill"
              style={{ "--mu-sl-from": two ? at(from) : "0%", "--mu-sl-to": at(to) } as CSSProperties}
            />
            {marks?.map((m) => (
              <span key={m.value} className="mu-sl-tick" style={{ "--mu-sl-at": at(m.value) } as CSSProperties} />
            ))}
            {now.map((v, i) => (
              <Base.Thumb
                key={two ? i : "one"}
                index={i}
                className="mu-sl-thumb mu-hit"
                // its place is its own variable, moved by translate (Base UI's own place is a layout inset)
                style={{ insetInlineStart: 0, translate: "var(--mu-sl-move)", "--mu-sl-p": frac(v) } as CSSProperties}
                aria-label={two ? (i ? L.to : L.from) : named}
                aria-labelledby={two ? undefined : by}
                // Base UI forwards no aria-disabled or aria-readonly to the range input, the part that takes focus: set
                // there; and the input keeps to the start edge, so right to left it never holds the page past it
                inputRef={pinInput((n: HTMLInputElement | null) => {
                  if (disabled) n?.setAttribute("aria-disabled", "true");
                  else n?.removeAttribute("aria-disabled");
                  if (readOnly) n?.setAttribute("aria-readonly", "true");
                  else n?.removeAttribute("aria-readonly");
                })}
                aria-describedby={note != null ? `${id}-r` : undefined}
                getAriaValueText={(_f: string, n: number) => format(n)}
              >
                <span className="mu-sl-tip" aria-hidden="true">
                  {format(v)}
                </span>
              </Base.Thumb>
            ))}
          </Base.Track>
        </Base.Control>
        {marks?.some((m) => m.label != null) && (
          <div className="mu-sl-marks" aria-hidden="true">
            {marks.map(
              (m) =>
                m.label != null && (
                  <span key={m.value} style={{ insetInlineStart: at(m.value) }}>
                    {m.label}
                  </span>
                ),
            )}
          </div>
        )}
        {note != null && (
          <p id={`${id}-r`} className="mu-sl-why">
            {note}
          </p>
        )}
      </Base.Root>
    </DirectionProvider>
  );
});
