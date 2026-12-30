"use client";
// @mu-release 1.0.0

/* ══ OTP field ═════════════════════════════════════════════
   A sign-in or email-check code, quiet. 8 cells in two runs of 4 (a code
   of 6 reads as 3 · 3): each cell is the field's well and edge at
   --mu-r-field, 40 wide and 40 tall (44 to a finger), 6 apart with a run
   gap of 16; the code is mono 16/22. On a phone the cells are 36 × 44, so
   the 340 row fits a 354 column; narrower still, cells give up width,
   never height. One real input carries the value (one-time-code, the
   number pad), so paste, autofill and the phone's offered code all work;
   the cells only draw it, and the native caret blinks in the cell to fill.

   `required` tells assistive tech (the input's own required) and marks
   the label with the shared required mark, a star in the label's ink
   that is only drawn (aria-hidden).

   States: empty (the first cell takes the field's focused edge; focus by
   the keyboard also rings the cells in the core ring); typing;
   filled; invalid (`error`: every edge cherry, one line in the fail ink
   saying what to do, the code kept for editing); verified (`verified`:
   the code passed: the cells settle mint one after another, a stagger
   apart, then a tick draws beside "Verified" in the ok ink; the field
   holds the code, read-only, and a screen reader hears "Verified" once);
   disabled (0.45, with `reason`: why, and when it frees up; held so, it
   stays focusable and read-only, and is never sent).

   A typed digit rises into its cell from a small blur (--mu-enter); a paste
   lands left to right, 22ms a cell; a new wrong code shakes the row once
   (x 0, −7, 6, −4, 2, 0 over 420ms), never on mount. Reduced motion keeps
   each result and drops the travel: a verified code is simply mint.

   A pasted code replaces the row when it is whole, or over a full or
   refused row (else it is added at the end). After a wrong code, the
   next key starts a new one (Backspace clears the row). Its error line is
   the field's (FieldError, with its mark), said at once (role alert).
   Busy (`busy`), between onComplete and the answer: read-only, aria-busy,
   and a quiet spinner line ("Checking"). With `onResend`, a ghost key of
   28 under it sends a new code, off for `resendIn` seconds with its
   countdown (from when it was sent: an `onResend` that answers later is
   waited for, and one that refuses says so on the error line, with the
   key free to press again); with `expiresIn`, the line beside it counts the code down
   ("Expires in 9:42"), then says it has expired; a resend starts both
   again. On a phone, focused, it is scrolled clear of the keyboard. */

import "../tokens.css";
import "./otp-field.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactNode,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { useAction } from "../action";
import { FieldError, RequiredMark } from "../field/Field";
import { formatDuration, plainDigits } from "../format";
import { clearOfKeyboard, composing } from "../input";
import { Key } from "../key/Key";
import { fill, useWords } from "../language";
import { useLocale } from "../locale";
import { stillAt } from "../motion";
import { Unseen } from "../unseen";

/** Its own words; `resendIn` and `expiresIn` take `{time}`, the time left ("0:42"). */
export type OtpFieldLabels = {
  verified: string;
  checking: string;
  resend: string;
  resendIn: string;
  resendFailed: string;
  expiresIn: string;
  expired: string;
};
export const OTP_FIELD_LABELS: OtpFieldLabels = {
  verified: "Verified",
  checking: "Checking",
  resend: "Send a new code",
  resendIn: "Send a new code in {time}",
  resendFailed: "Couldn't send a new code. Try again.",
  expiresIn: "Expires in {time}",
  expired: "This code has expired.",
};

export type OtpFieldProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "value" | "defaultValue" | "onChange" | "size" | "children" | "inputMode"
> & {
  /** What the code is, above the cells ("Sign-in code"). */
  label: ReactNode;
  /** A quieter line under the cells ("We sent 8 digits to a…@cottoncandy.app"). */
  hint?: ReactNode;
  /** A wrong code: what to do now. The edges turn cherry and the code stays for editing. */
  error?: ReactNode;
  /** The code passed: the cells settle mint one by one, a tick draws beside "Verified", and the field holds the code. */
  verified?: boolean;
  /** The code is being checked (between onComplete and the answer): read-only, aria-busy, a quiet spinner line. */
  busy?: boolean;
  /** Sends a new code: a ghost key under the cells. A promise is waited for (the key is busy); refused, or on a throw,
   * the field says so on its error line and nothing starts again. */
  onResend?: () => unknown;
  /** Seconds before a new code can be sent: the key is off and counts down (again once a new one is sent). */
  resendIn?: number;
  /** Seconds the code works for: counted down beside the key, then said to have expired (again after a resend). */
  expiresIn?: number;
  /** Its words: `verified` ("Verified"), `checking` ("Checking"), `resend` ("Send a new code"), `resendIn` and
   * `expiresIn` (from the time left, "0:42"), `resendFailed` ("Couldn't send a new code. Try again."), `expired`
   * ("This code has expired."). */
  labels?: {
    verified?: string;
    checking?: string;
    resend?: string;
    resendIn?: (time: string) => string;
    resendFailed?: string;
    expiresIn?: (time: string) => string;
    expired?: string;
  };
  /** With `disabled`: why, and when it frees up; it takes the hint's place. */
  reason?: ReactNode;
  /** How many characters: 8 by default (two runs of 4); 6 reads as 3 · 3. */
  length?: number;
  /** The code (controlled, with onValueChange). */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Once every cell is filled. */
  onComplete?: (code: string) => void;
  /** numeric (digits, the number pad) or text (letters and digits, upper-cased). */
  inputMode?: "numeric" | "text";
};

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
/* seconds left of `from`, a second at a time; a new `from` or round starts again (reset as it renders) */
function useLeft(from: number | undefined, round: number) {
  const key = `${from}/${round}`;
  const [[at, left], set] = useState<[string, number]>([key, from ?? 0]);
  if (at !== key) set([key, from ?? 0]);
  useEffect(() => {
    if (!from) return;
    const end = Date.now() + from * 1000;
    const t = setInterval(() => set([key, Math.max(0, Math.ceil((end - Date.now()) / 1000))]), 1000);
    return () => clearInterval(t);
  }, [from, key]);
  return at === key ? left : (from ?? 0);
}
/* a wrong code: the failure shake, x in px over --mu-grow (420ms) */
const SHAKE = [0, -7, 6, -4, 2, 0];

export const OtpField = forwardRef<HTMLInputElement, OtpFieldProps>(function OtpField(
  {
    label,
    hint,
    error: errorProp,
    verified,
    busy,
    onResend,
    resendIn,
    expiresIn,
    labels,
    reason,
    length = 8,
    value: valueProp,
    defaultValue = "",
    onValueChange,
    onComplete,
    inputMode = "numeric",
    disabled,
    required,
    className,
    style,
    id: idProp,
    onFocus,
    onBlur,
    ...rest
  },
  ref,
) {
  // a passed code is no longer a wrong one, whatever the host still says
  const error = verified ? undefined : errorProp;
  const own = useId();
  const id = idProp ?? own;
  // the times it counts down, 0:42 and 9:05, in the app's locale (core format)
  const loc = useLocale();
  const clock = (s: number) => formatDuration(s, "clock", loc);
  const input = useRef<HTMLInputElement>(null);
  const row = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => input.current as HTMLInputElement);
  const keep = (raw: string) =>
    (inputMode === "numeric"
      ? plainDigits(raw).replace(/\D/g, "")
      : raw.replace(/[^0-9a-z]/gi, "").toUpperCase()
    ).slice(0, length);
  const [valueOwn, setValueOwn] = useState(() => keep(defaultValue));
  const value = keep(valueProp ?? valueOwn);
  const [focused, setFocused] = useState(false);
  // disabled with a reason is held: focusable and read-only, never sent, and it says why (the core field's rule)
  const held = !!(disabled && reason);
  const at = value.length < length && focused ? value.length : -1;
  // focus that came by no pointer (Tab, a script) is marked on the input, so the ring is the keyboard's alone: a text
  // input's focus-visible is true on a click too
  const pointer = useRef(false);

  // what arrived with the last change of the code (kept as it renders, never on mount): one typed digit rises, a
  // paste lands left to right
  const [arrived, setArrived] = useState<[string, number[]]>([value, []]);
  let came = arrived[1];
  if (arrived[0] !== value) {
    came = [...value].flatMap((ch, i) => (ch !== arrived[0][i] ? [i] : []));
    setArrived([value, came]);
  }

  // the native caret sits in the cell to fill: the clear words are indented so their end is that cell's centre
  useIso(() => {
    const cell = row.current?.children[at + 1] as HTMLElement | undefined;
    if (cell && at >= 0) input.current?.style.setProperty("--mu-otp-at", `${cell.offsetLeft + cell.offsetWidth / 2}px`);
  });

  // a new wrong code shakes the row once; never on mount
  const shook = useRef(error);
  const fresh = useRef(false);
  useEffect(() => {
    const box = row.current;
    // and the next key starts a new code
    if (error && error !== shook.current) fresh.current = true;
    if (error && error !== shook.current && box?.animate && !stillAt(box))
      box.animate(
        SHAKE.map((x) => ({ translate: `${x}px 0` })),
        {
          // in ms, read with its unit: shipped (minified) CSS says .42s for 420ms
          duration: ((v) => parseFloat(v) * (/[^m]s$/.test(v) ? 1000 : 1))(
            getComputedStyle(box).getPropertyValue("--mu-grow").trim(),
          ),
          easing: getComputedStyle(box).getPropertyValue("--mu-ease-out"),
        },
      );
    shook.current = error;
  }, [error]);

  // a whole code pasted is sent though it is the one that stands there: the last try may never have arrived
  const change = (typed: string, pasted?: boolean) => {
    // after a wrong code, the first key starts a new one (what it added, or nothing for a Backspace)
    const was = fresh.current;
    fresh.current = false;
    const next = keep(!was ? typed : typed.length > value.length ? typed.slice(value.length) : "");
    setValueOwn(next);
    if (send.failed) send.reset();
    onValueChange?.(next);
    if (next.length === length && (pasted || next !== value)) onComplete?.(next);
  };
  // a cell is its place in the code
  const cells = Array.from({ length }, (_, i) => `cell-${i}`);
  const run = length >= 6 && length % 2 === 0 ? length / 2 : 0;
  // the host's words win; its two clocks are functions of the time left, so they stay out of the pack's merge
  const { resendIn: resendWords, expiresIn: expiryWords, ...words } = labels ?? {};
  const L = useWords("core-otp-field", OTP_FIELD_LABELS, words);
  const said = L.verified;
  const checking = L.checking;
  const note = verified ? said : busy ? checking : (error ?? (disabled ? reason : undefined) ?? hint);
  // a resend starts both clocks again
  const [round, setRound] = useState(0);
  const wait = useLeft(resendIn, round);
  const life = useLeft(expiresIn, round);
  // a refused send says so on the error line, until the next send or the next digit
  const send = useAction(onResend, { root, words: { failed: L.resendFailed } });
  const unsent = send.failed && !verified && !busy ? L.resendFailed : undefined;
  return (
    <div
      ref={root}
      data-mu-system="core"
      data-slot="otp-field"
      className={cn("mu-otp", className)}
      style={style}
      onPointerDown={() => {
        pointer.current = true;
      }}
    >
      <label htmlFor={id} className="mu-otp-label">
        {label}
        {required && <RequiredMark />}
      </label>
      <div
        ref={row}
        className="mu-otp-cells"
        data-invalid={error ? "" : undefined}
        data-ok={verified ? "" : undefined}
        aria-disabled={disabled || undefined}
      >
        <input
          autoComplete="one-time-code"
          enterKeyHint="done"
          spellCheck={false}
          autoCapitalize={inputMode === "text" ? "characters" : "off"}
          {...rest}
          ref={input}
          id={id}
          dir="ltr"
          className="mu-otp-input"
          inputMode={inputMode}
          value={value}
          /* room past the cells, so the key after a wrong code reaches onChange on a full row */
          maxLength={length * 2}
          name={held ? undefined : rest.name}
          disabled={!held && disabled}
          readOnly={held || verified || busy || rest.readOnly}
          aria-disabled={held || undefined}
          aria-busy={busy || undefined}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={note || unsent ? `${id}-note` : undefined}
          data-typing={at >= 0 || undefined}
          style={{ "--mu-otp-n": value.length } as CSSProperties}
          onChange={(e) => change(e.target.value)}
          // a whole code pasted, or one over a full or refused row, replaces the row; a part is added at the end
          onPaste={(e) => {
            rest.onPaste?.(e);
            const got = keep(e.clipboardData.getData("text"));
            if (!got || e.currentTarget.readOnly) return;
            e.preventDefault();
            fresh.current = false;
            change(got.length === length || error || value.length === length ? got : value + got, true);
          }}
          onKeyDown={(e) => {
            rest.onKeyDown?.(e);
            // held, Enter sends nothing
            if (held && !composing(e) && e.key === "Enter") e.preventDefault();
          }}
          onFocus={(e) => {
            e.currentTarget.toggleAttribute("data-keyed", !pointer.current);
            pointer.current = false;
            setFocused(true);
            clearOfKeyboard(e.currentTarget);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            e.currentTarget.removeAttribute("data-keyed");
            setFocused(false);
            onBlur?.(e);
          }}
          onSelect={(e) => {
            // cells fill in order: the caret lives at the end
            const t = e.currentTarget;
            if (t.selectionStart !== t.value.length) t.setSelectionRange(t.value.length, t.value.length);
          }}
        />
        {cells.map((cell, i) => (
          <span
            key={cell}
            aria-hidden
            className="mu-otp-cell"
            data-on={i === at || undefined}
            data-run={(run && i === run) || undefined}
            style={{ "--mu-otp-i": i } as CSSProperties}
          >
            {value[i] && (
              <span
                key={value[i]}
                data-in={came.includes(i) || undefined}
                style={came.length > 1 ? ({ "--mu-otp-d": i - (came[0] ?? 0) } as CSSProperties) : undefined}
              >
                {value[i]}
              </span>
            )}
          </span>
        ))}
      </div>
      {unsent || (note && !verified && !busy && error) ? (
        // a wrong code, or a new one that couldn't be sent: the field's error line, with its mark. The first is said at
        // once, the second by the action
        <FieldError id={`${id}-note`} {...(unsent ? { "aria-live": "off" } : { role: "alert" })}>
          {unsent ?? error}
        </FieldError>
      ) : note ? (
        <p
          id={`${id}-note`}
          className="mu-otp-note"
          data-ok={verified ? "" : undefined}
          data-busy={busy ? "" : undefined}
          style={verified ? ({ "--mu-otp-n": length } as CSSProperties) : undefined}
        >
          {verified && (
            <svg
              viewBox="0 0 14 14"
              aria-hidden="true"
              className="mu-otp-tick"
              fill="none"
              stroke="currentColor"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray={1}
            >
              <path d="M3 7.2l2.6 2.6L11 4.4" pathLength={1} />
            </svg>
          )}
          {busy && <span className="mu-key-spin mu-otp-spin" aria-hidden="true" />}
          {note}
        </p>
      ) : null}
      {(onResend || expiresIn != null) && (
        <div className="mu-otp-foot">
          {expiresIn != null && (
            <span>{life ? (expiryWords?.(clock(life)) ?? fill(L.expiresIn, { time: clock(life) })) : L.expired}</span>
          )}
          {onResend && (
            <Key
              size={28}
              intent="ghost"
              disabled={wait > 0 || held}
              busy={send.busy}
              // the spinner alone, so the key keeps its words' width and they stay on the cells' edge
              busyLabel={L.resend}
              busyUnseen
              // both clocks start when it is sent
              onClick={() => void send.run().then((sent) => sent && setRound((r) => r + 1))}
            >
              {wait ? (resendWords?.(clock(wait)) ?? fill(L.resendIn, { time: clock(wait) })) : L.resend}
            </Key>
          )}
        </div>
      )}
      {/* said once, when it passes (the line itself is a description, read with the field) */}
      <Unseen role="status">{verified ? said : busy ? checking : ""}</Unseen>
    </div>
  );
});
