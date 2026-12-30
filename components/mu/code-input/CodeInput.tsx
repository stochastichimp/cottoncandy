"use client";

/* ══ Code input ═════════════════════════════════════════════
   One-time code beads fill as you type; a full code merges into one pill
   to check it, splits with a shake if it's wrong, and turns mint if it's
   right.

   One native field, many beads. The typing happens in a real
   <input autocomplete="one-time-code" inputmode="numeric">, laid over the
   beads with its text made clear, so a phone offers the code from a
   message, a paste fills every bead at once, and a screen reader meets one
   ordinary field. The beads only draw what it holds.

   The beads are plain circles in a goo layer (an SVG filter: blur,
   alpha threshold, the shapes on top); the digits sit on a layer above,
   never in the filter. Where everything sits is CSS, from the bead size
   and the bead's place (--i), so the merge is two transitions and no
   frame loop:
   - at rest bead i is at i × (bead + 12);
   - merged, the beads gather into the middle MERGE (64%) of the row,
     evenly, and a pill as wide as that span plus a bead fades in under
     them: the goo turns the fade into the gaps filling;
   - a wrong code splits them back and shakes the row (a decaying 10px).

   Size: beads are 52 (the prototype's) or less, so six fit a 320 screen:
   round(down, (room − gaps) / n + 0.01px, 1px): the hair keeps a row that
   fits exactly from losing a pixel to rounding, and no more, or it spills. The blur is 9 at 52, the prototype's.

   A wrong code keeps what was typed (red, with the words) and selects it,
   so the next key starts again. */

import "../foundation.css";
import "./code-input.css";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { useSound } from "../sounds";

export type CodeInputState = "idle" | "checking" | "wrong" | "failed" | "verified";
export type CodeInputLabels = {
  label?: string;
  checking?: string;
  wrong?: string;
  failed?: string;
  verified?: string;
};

export type CodeInputProps = Omit<ComponentProps<"div">, "children"> & {
  /** How many digits (6). */
  length?: number;
  /** The digits typed (controlled). */
  value?: string;
  /** The digits at first, when it keeps its own. */
  defaultValue?: string;
  /** Every change a person makes, including a paste. */
  onValueChange?: (value: string) => void;
  /** Checks a full code: resolve true (or nothing) for right, false for wrong; a rejection says it couldn't check. */
  verify?: (code: string) => unknown;
  /** The code was right. */
  onVerified?: (code: string) => void;
  /** Posts the code in a form. */
  name?: string;
  /** A slot under the beads: your resend button. */
  resend?: ReactNode;
  /** Its words: label, checking, wrong, failed, verified. */
  labels?: CodeInputLabels;
  /** Tints the success light with your accent. */
  accent?: boolean;
  /** A soft key per digit, a chime when right, a low note when wrong: true, or a volume 0–1. Off by default. */
  sound?: boolean | number;
};

/** The digits in it, from any keyboard: Arabic, Persian and full-width ones too. */
const figures = (text: string) =>
  text.replace(/[٠-٩۰-۹０-９]/g, (c) => String(c.charCodeAt(0) & 15)).replace(/\D/g, "");

export function CodeInput({
  length = 6,
  value,
  defaultValue,
  onValueChange,
  verify,
  onVerified,
  name,
  resend,
  labels,
  accent,
  sound,
  className,
  style,
  ref,
  ...rest
}: CodeInputProps) {
  const sfx = useSound(sound);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const field = useRef<HTMLInputElement>(null);
  const id = useId().replace(/[^\w-]/g, "");
  const [mine, setMine] = useState(defaultValue ?? "");
  const [state, setState] = useState<CodeInputState>("idle");
  const code = figures(value ?? mine).slice(0, length);
  // the check that is out: it ends with its own code, so an answer to one the field no longer holds is dropped
  const out = useRef<{ code: string } | null>(null);
  const [[held, tried], setHeld] = useState([code, ""]);
  if (held !== code) {
    setHeld([code, tried]);
    // another code from outside (a new one was sent): the field is free to type in again
    if (code !== tried && (state === "checking" || state === "verified")) setState("idle");
  }
  useLayoutEffect(() => {
    if (out.current?.code !== code) out.current = null;
  }, [code]);
  const L = {
    label: "One-time code",
    checking: "Checking…",
    wrong: "That code didn't work. Try again.",
    failed: "Couldn't check the code. Try again.",
    verified: "Verified",
    ...labels,
  };
  const busy = state === "checking" || state === "verified";
  const bad = state === "wrong" || state === "failed";

  const check = async (c: string) => {
    if (!verify) return;
    const mine = { code: c };
    out.current = mine;
    setHeld([code, c]);
    setState("checking");
    try {
      const ok = await verify(c);
      if (out.current !== mine) return;
      if (ok === false) throw 0;
      setState("verified");
      sfx("saved");
      onVerified?.(c);
    } catch (e) {
      if (out.current !== mine) return;
      setState(e === 0 ? "wrong" : "failed");
      sfx("failed");
      requestAnimationFrame(() => field.current?.select());
    }
  };

  const type = (raw: string) => {
    const next = figures(raw).slice(0, length);
    if (next === code) return;
    if (next.length > code.length) sfx("key");
    if (value === undefined) setMine(next);
    onValueChange?.(next);
    setState("idle");
    if (next.length === length) check(next);
  };

  // the bead the next digit goes into: a wrong code is selected, so the next key starts at the first
  const at = bad ? 0 : Math.min(code.length, length - 1);
  return (
    <div
      {...rest}
      ref={root}
      data-mu
      data-slot="code-input"
      data-state={state}
      data-full={code.length === length ? "" : undefined}
      data-error={bad ? "" : undefined}
      data-accent={accent ? "" : undefined}
      className={cn("code-input", className)}
      style={{ ...style, "--ci-n": length, "--ci-goo": `url(#ci${id})` } as CSSProperties}
    >
      <div className="ci-field">
        <svg width="0" height="0" aria-hidden className="ci-defs">
          <filter id={`ci${id}`} x="-10%" y="-40%" width="120%" height="180%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="9" result="b" />
            <feColorMatrix in="b" values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -9" result="g" />
            <feComposite in="SourceGraphic" in2="g" operator="atop" />
          </filter>
        </svg>
        <div className="ci-shake" aria-hidden>
          <div className="ci-goo">
            <i className="ci-pill" />
            {Array.from({ length }, (_, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: a bead is its place
              <i key={i} className="ci-bead" style={{ "--i": i } as CSSProperties} />
            ))}
          </div>
          {Array.from({ length }, (_, i) => (
            <span
              // biome-ignore lint/suspicious/noArrayIndexKey: a bead is its place
              key={i}
              className="ci-cell"
              data-at={i === at ? "" : undefined}
              style={{ "--i": i } as CSSProperties}
            >
              <span key={code[i] ?? ""}>{code[i]}</span>
            </span>
          ))}
          <svg viewBox="0 0 24 24" aria-hidden className="ci-tick">
            <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} />
          </svg>
        </div>
        <input
          ref={field}
          // focus is the caret and the field's own material, no ring: the next bead's hairline steps up (ink 24%)
          data-optical="focus"
          className="ci-input"
          name={name}
          value={code}
          autoComplete="one-time-code"
          inputMode="numeric"
          pattern="[0-9]*"
          spellCheck={false}
          aria-label={L.label}
          aria-invalid={bad || undefined}
          aria-describedby={`cs${id}`}
          readOnly={busy}
          onChange={(e) => type(e.target.value)}
        />
      </div>
      <p id={`cs${id}`} className="ci-say" role="status">
        {bad && (
          <svg viewBox="0 0 24 24" aria-hidden className="ci-mark">
            <path d="M7 7l10 10M17 7 7 17" />
          </svg>
        )}
        {state === "verified" && (
          <svg viewBox="0 0 24 24" aria-hidden className="ci-mark">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        )}
        {state === "idle" ? "" : L[state]}
      </p>
      {resend && <div className="ci-resend">{resend}</div>}
    </div>
  );
}
