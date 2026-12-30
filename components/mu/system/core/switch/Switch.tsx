"use client";
// @mu-release 1.0.0

/* ══ Switch ════════════════════════════════════════════════
   A setting that acts the moment it flips (no Save). A pill track with
   a raised round thumb 2 in on all four sides, its size the track's height: 16
   (28 × 16) for dense rows, 20 (36 × 20, the default), 24 (40 × 24, and
   every size to a finger). Off is ink at 14% under a raised thumb; on
   is green (--mu-switch-on: #059669 by day, #10b981 by night), with an
   --mu-on-solid thumb; the thumb's side says it too, so the colour is never
   alone, and a danger or a done never wears it. `tone="ink"` fills it with
   the ink instead.
   Hover deepens the track; a press under a pointer that hovers stretches
   the thumb 4 toward where it goes (the core press, mu-press); the thumb
   rides spring.glide, the side it stretches from with it, and the track's
   colour --mu-morph, so under reduced motion it jumps. A drag carries the
   thumb (the pointer held to it, so it may leave the track) and lets go
   on the nearer side, wherever the hand is let go; the click that ends
   it changes nothing more. A drag the page takes over (a scroll), or a
   lost hold, puts the thumb back and changes nothing. `busy` turns a spinner in the thumb while the
   server confirms, and presses wait. Off, it stays focusable (presses
   do nothing and its value leaves the form); with a `reason` it says why.
   Read-only (`readOnly`), it is drawn, not dimmed: a hollow track and a
   flat thumb (ink on, ink-3 off), a row adds a 12 lock after its words;
   presses and drags change nothing, and its value stays in the form. The target is 24 tall, 44 to a finger.
   With `label` (and `hint`) it is a settings row: words first, the
   switch at the row's end, the whole row flips; the track stands on
   the label's first line.
   On Base UI Switch: `checked` / `defaultChecked` / `onCheckedChange`. */

import "../tokens.css";
import "./switch.css";
import { Switch as Base } from "@base-ui/react/switch";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type PointerEvent,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { Lock } from "../icon/icons";
import { pinInput } from "../input";

export type SwitchProps = Omit<ComponentPropsWithoutRef<"button">, "children" | "defaultChecked" | "onChange"> & {
  /** On (controlled, with onCheckedChange). */
  checked?: boolean;
  /** On at first (uncontrolled). */
  defaultChecked?: boolean;
  /** Every flip, as it happens: act on it at once. */
  onCheckedChange?: (checked: boolean) => void;
  /** Its track's height, the part's drawn size and not a control's (so not a `Step`): 16, 20 or 24 (28/36/40 wide). */
  size?: 16 | 20 | 24;
  /** `ink` fills it with the ink when on, for a page that keeps its colours for its data. Left out, on is green. */
  tone?: "ink";
  /** Waiting for the server to confirm: a spinner in the thumb, and presses wait. */
  busy?: boolean;
  /** A settings row's words: the switch sits at the row's end. */
  label?: ReactNode;
  /** A quieter line under the label. */
  hint?: ReactNode;
  /** Why it can't flip now (with `disabled`): it stays focusable and says so in the hint's place. */
  reason?: string;
  /** Read, not changed (`data-readonly`): a hollow track and a flat thumb, a row's lock after its words; no flip and
   * no drag; its value stays in the form. */
  readOnly?: boolean;
  /** The form field's name. */
  name?: string;
};

export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  {
    checked,
    defaultChecked,
    onCheckedChange,
    size = 20,
    tone,
    busy,
    label,
    hint,
    reason,
    disabled,
    readOnly,
    name,
    id,
    className,
    style,
    onPointerDown,
    ...rest
  },
  ref,
) {
  const auto = useId();
  const fid = id ?? auto;
  // off, it stays focusable (aria-disabled): presses do nothing, the focus stays, and its value leaves the form
  const held = !!disabled;
  const note = disabled && reason ? reason : hint;
  const [own, setOwn] = useState(!!defaultChecked);
  const on = checked ?? own;
  // a drag: where it began, how far the thumb is carried, the side it was let go on, and the click to swallow
  const drag = useRef({ x: 0, w: 0, moved: false, to: null as boolean | null, swallow: false }).current;
  const [dx, setDx] = useState<number | null>(null);
  const set = (next: boolean) => {
    if (checked === undefined) setOwn(next);
    onCheckedChange?.(next);
  };
  const still = held || busy || readOnly;
  const down = (e: PointerEvent<HTMLElement>) => {
    onPointerDown?.(e as PointerEvent<HTMLButtonElement>);
    if (still || e.button) return;
    const r = e.currentTarget.getBoundingClientRect();
    Object.assign(drag, { x: e.clientX, w: r.width - r.height, moved: false, to: null, swallow: false });
    const el = e.currentTarget;
    const id = e.pointerId;
    const rtl = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    // held to the switch: a drag that leaves the track still ends here
    try {
      el.setPointerCapture(id);
    } catch {
      // a pointer the page no longer has (a script's) is held by nothing: the drag still reads it on the switch
    }
    const move = (m: globalThis.PointerEvent) => {
      if (m.pointerId !== id) return;
      const d = (m.clientX - drag.x) * rtl;
      if (!drag.moved && Math.abs(d) < 3) return;
      drag.moved = true;
      // the thumb's travel, clamped to the track
      const at = Math.max(0, Math.min(drag.w, (on ? drag.w : 0) + d));
      drag.to = at > drag.w / 2;
      setDx(at);
    };
    // let go: a drag decides by the side it was let go on, past either end too, and the click that may follow changes
    // nothing more; let go well above or below it (or off it without a drag) the press is taken back, as a key's is;
    // a cancel (the page took the touch for a scroll) or a lost hold puts the thumb back and changes nothing
    const end = (keep: boolean) => (u: globalThis.PointerEvent) => {
      if (u.pointerId !== id) return;
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", cancel);
      el.removeEventListener("lostpointercapture", cancel);
      if (el.hasPointerCapture(id)) el.releasePointerCapture(id);
      const r = el.getBoundingClientRect();
      const y = Math.abs(u.clientY - (r.top + r.bottom) / 2);
      const back =
        y > Math.max(r.height, 44) || (!drag.moved && (y > r.height / 2 || u.clientX < r.left || u.clientX > r.right));
      if (keep && (drag.moved || back)) {
        drag.swallow = true;
        setTimeout(() => {
          drag.swallow = false;
        });
        if (!back && drag.to !== null && drag.to !== on) set(drag.to);
      }
      drag.moved = false;
      setDx(null);
    };
    const up = end(true);
    const cancel = end(false);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", cancel);
    el.addEventListener("lostpointercapture", cancel);
  };
  const root = (
    <Base.Root
      data-slot="switch"
      {...(rest as object)}
      inputRef={pinInput((rest as { inputRef?: Parameters<typeof pinInput>[0] }).inputRef)}
      ref={ref}
      id={fid}
      data-mu-system="core"
      data-size={size}
      data-tone={tone}
      data-dragging={dx != null || undefined}
      nativeButton
      render={<button type="button" />}
      checked={on}
      // held, busy or read-only, a press, Enter and Space change nothing (Base UI writes data-readonly)
      readOnly={!!still}
      aria-disabled={held || undefined}
      name={held ? undefined : name}
      aria-busy={busy || undefined}
      aria-describedby={note != null ? `${fid}-hint` : undefined}
      onPointerDown={down}
      onCheckedChange={(next: boolean) => {
        // the click that ends a drag changes nothing more: the drag has decided
        if (drag.swallow) {
          drag.swallow = false;
          return;
        }
        set(next);
      }}
      className={cn("mu-switch", "mu-hit", "mu-press", label == null && className)}
      style={dx != null ? ({ ...style, "--mu-switch-x": `${dx}px` } as CSSProperties) : style}
    >
      <Base.Thumb data-slot="switch-thumb" className="mu-switch-thumb">
        {busy && (
          <i className="mu-switch-spin" aria-hidden="true">
            <i />
          </i>
        )}
      </Base.Thumb>
    </Base.Root>
  );
  if (label == null)
    return note != null ? (
      <>
        {root}
        <span id={`${fid}-hint`} hidden>
          {note}
        </span>
      </>
    ) : (
      root
    );
  return (
    <div data-mu-system="core" className={cn("mu-switch-row", className)} data-disabled={disabled || undefined}>
      <label htmlFor={fid} data-slot="switch-words" className="mu-switch-words">
        <span data-slot="switch-label" className="mu-switch-label">
          {label}
          {readOnly && !held && !busy && <Lock className="mu-switch-lock" aria-hidden="true" />}
        </span>
        {note != null && (
          <span id={`${fid}-hint`} data-slot="switch-hint" className="mu-switch-hint">
            {note}
          </span>
        )}
      </label>
      {root}
    </div>
  );
});
