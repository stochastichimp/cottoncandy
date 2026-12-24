"use client";
// @mu-release 1.0.0

/* ══ Badge ═════════════════════════════════════════════════
   A count: the Needs-you count in a sidebar, Unread, a nav key's notice,
   a tab's count. A 16 pill at least 16 wide, padding 4, 12/16 weight 500
   in tabular figures, capped at "99+"; or an 8 dot. Neutral is ink 9%
   with ink-2 figures; needs you (`tone="ask"`) is solid amber with the
   solid's words (4.75:1 by day, 11.7:1 by night), in both modes, since an
   amber wash fails contrast. It never glows. `cut` rings it with 2px of the
   surface under it (--mu-badge-cut, the card by default), for a badge on a
   key's corner or a face; on a tab it simply follows the words, 6 after.

   The figures roll by place: each digit is a column keyed from the right,
   turning on 420ms ease-out, a place 42ms after the one to its right; the
   pill's width rides one spring (no overshoot) when a digit comes or goes;
   a count that arrives after the first render lands on the body spring
   from 0.9. At 0 it is gone. Reduced motion lands every change at once. A
   screen reader hears the figure, or `label` ("4 waiting"); a dot says its
   `label` too. */

import "../tokens.css";
import "./badge.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import { formatCount } from "../format";
import { useLocale } from "../locale";
import { ease } from "../motion";
import { UNSEEN } from "../unseen";

export const BADGE_TONES = ["neutral", "ask"] as const;
export type BadgeTone = (typeof BADGE_TONES)[number];

export type BadgeProps = Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  /** The figure; 0 (or less) shows nothing. Leave it out for a dot. */
  count?: number;
  /** neutral (ink), or ask (needs you: solid amber). */
  tone?: BadgeTone;
  /** The cap: above it reads "99+". */
  max?: number;
  /** What a screen reader hears in place of the figure ("4 waiting"). */
  label?: string;
  /** A 2px ring of the surface under it (--mu-badge-cut), to sit on a key's corner or a face. */
  cut?: boolean;
};

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
// a timing token in ms, read with its unit: shipped (minified) CSS says .3s for 300ms
const ms = (el: Element, name: string) => {
  const v = getComputedStyle(el).getPropertyValue(name).trim();
  return parseFloat(v) * (/[^m]s$/.test(v) ? 1000 : 1) || 0;
};
const DIGITS = [..."0123456789"];

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(function Badge(
  { count, tone = "neutral", max = 99, label, cut, className, ...rest },
  ref,
) {
  const el = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLSpanElement);
  const dot = count === undefined;
  const shown = dot || (count ?? 0) > 0;
  const loc = useLocale();
  const text = dot ? "" : formatCount(count ?? 0, max, loc);
  const was = useRef({ text, shown, w: 0, mounted: false });
  useIso(() => {
    const node = el.current;
    const prev = was.current;
    const w = node?.offsetWidth ?? 0;
    was.current = { text, shown, w, mounted: true };
    if (!node || !prev.mounted || typeof node.animate !== "function") return;
    // arrived after the first render: it lands on the body spring
    if (!prev.shown) node.setAttribute("data-arrive", "");
    // a digit came or went: the width rides one spring from where it was
    else if (prev.w && w !== prev.w && ms(node, "--mu-grow"))
      node.animate([{ width: `${prev.w}px` }, { width: `${w}px` }], {
        duration: ms(node, "--mu-grow"),
        easing: getComputedStyle(node).getPropertyValue("--mu-ease-travel"),
      });
  }, [text, shown]);
  if (!shown) return null;
  const places = [...text].reverse().map((ch, at) => ({ ch, at, key: `place-${at}` }));
  return (
    <span
      data-slot="badge"
      {...rest}
      ref={el}
      data-mu-system="core"
      data-tone={tone}
      data-dot={dot || undefined}
      data-cut={cut || undefined}
      className={cn("mu-badge", className)}
    >
      {dot && label && <span className={cn("mu-badge-say", UNSEEN)}>{label}</span>}
      {!dot && (
        <>
          <span className={cn("mu-badge-say", UNSEEN)}>{label ?? text}</span>
          <span className="mu-badge-figs" aria-hidden>
            {places
              .map(({ ch, at, key }) =>
                /\d/.test(ch) ? (
                  <span
                    key={key}
                    className="mu-badge-place"
                    style={{ "--mu-badge-d": ch, "--mu-badge-at": at } as CSSProperties}
                  >
                    {DIGITS.map((d) => (
                      <span key={d}>{d}</span>
                    ))}
                  </span>
                ) : (
                  <span key={key}>{ch}</span>
                ),
              )
              .reverse()}
          </span>
        </>
      )}
    </span>
  );
});

/* ══ Status badge ══════════════════════════════════════════
   Where a run stands, written out: the runs table's status column, a
   kanban card, a card's head. It reads by its word, set in ink at 12/16,
   weight 500, so someone who can't tell the hues apart loses nothing; a 13%
   wash behind and a 6 dot before it carry the marks' four (lilac while it
   runs, mint once done, amber when it asks, cherry when it fails; ink for
   neutral).
   `ended` steps back for work that stopped without an outcome: the wash
   gives way to a hairline and the dot is hollow. `open` leaves the dot out
   for a plain tag. 20 tall in a row, 24 in a head. When the state changes
   the pill eases to the new word's width (--mu-morph), the word comes up
   from below (--mu-enter) and the dot pops once; with reduced motion it
   simply swaps. Words too long for the column end in "…" and show whole
   on hover; to a finger, which has no hover, they wrap instead.
   `tone` says what it means in the tone words (`info` is sky: a file, a
   fact), `color` takes a host's own colour for a label of its own, `code`
   sets the words in the code face (an id, a branch), and `icon` takes the
   dot's place. */

/** The tone words (core/tokens.md), as core-key's `Tone` has them, without installing the key. */
export type StatusTone = "ok" | "fail" | "ask" | "work" | "info";

export const STATUS_STATES = ["neutral", "running", "done", "asking", "failed", "ended"] as const;
export type StatusState = (typeof STATUS_STATES)[number];

export type StatusBadgeProps = ComponentPropsWithoutRef<"span"> & {
  /** What the colour means; the word says it too. */
  state?: StatusState;
  /** No dot: a label or a category. */
  open?: boolean;
  /** 20 in a row or a cell; 24 in a head. */
  size?: 20 | 24;
  /** What its colour means, in the tone words: ok, fail, ask, work, or info (sky: a file, a fact). Over `state`'s. */
  tone?: StatusTone;
  /** A host's own colour, for a label of its own (a team, a project); the word still says it. Over `tone`. */
  color?: string;
  /** The words in the code face: an id, a branch, a version. */
  code?: boolean;
  /** A 12 glyph in the dot's place. */
  icon?: ReactNode;
};

const OUT = `cubic-bezier(${ease.out.join(", ")})`;

export const StatusBadge = forwardRef<HTMLSpanElement, StatusBadgeProps>(function StatusBadge(
  { state = "neutral", open, size = 20, tone, color, code, icon, children, className, style, ...rest },
  ref,
) {
  const own = useRef<HTMLSpanElement | null>(null);
  useImperativeHandle(ref, () => own.current as HTMLSpanElement);
  const words = useRef<HTMLSpanElement | null>(null);
  const was = useRef<{ w: number; key: string } | null>(null);
  const key = `${state}\u0000${typeof children === "string" || typeof children === "number" ? children : ""}`;
  // measured when what it says or how it is drawn changes, never on every render
  useIso(() => {
    const el = own.current;
    const say = words.current;
    if (!el || !say) return;
    // cut words say themselves in full on hover
    if (say.scrollWidth > say.clientWidth + 1) el.title = say.textContent ?? "";
    else el.removeAttribute("title");
    const w = el.getBoundingClientRect().width;
    const last = was.current;
    was.current = { w, key };
    if (!last || last.key === key) return;
    const morph = ms(el, "--mu-morph");
    if (!morph) return;
    // words that stand on one line stay on it while the pill widens to them (to a finger they may wrap)
    const line = say.offsetHeight < 1.5 * parseFloat(getComputedStyle(say).lineHeight) && { whiteSpace: "nowrap" };
    el.animate?.(
      [
        { width: `${last.w}px`, ...line },
        { width: `${w}px`, ...line },
      ],
      { duration: morph, easing: OUT },
    );
    say.animate?.(
      [
        { transform: "translateY(45%)", opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      {
        duration: ms(el, "--mu-enter"),
        easing: OUT,
      },
    );
    el.querySelector(".mu-status-dot")?.animate?.(
      [{ transform: "scale(0.4)" }, { transform: "scale(1.25)", offset: 0.6 }, { transform: "scale(1)" }],
      { duration: morph, easing: OUT },
    );
  }, [key, size, open]);
  return (
    <span
      data-slot="status-badge"
      {...rest}
      ref={own}
      data-mu-system="core"
      data-state={state}
      data-size={size === 24 ? 24 : undefined}
      data-open={open || undefined}
      data-tone={tone}
      data-color={color ? "" : undefined}
      data-code={code || undefined}
      className={cn("mu-status", className)}
      style={color ? ({ ...style, "--mu-status": color } as CSSProperties) : style}
    >
      {icon ? (
        <span aria-hidden className="mu-status-icon">
          {icon}
        </span>
      ) : (
        !open && <i aria-hidden className="mu-status-dot" />
      )}
      <span ref={words} className="mu-status-words">
        {children}
      </span>
    </span>
  );
});
