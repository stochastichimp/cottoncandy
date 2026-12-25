"use client";
// @mu-release 1.0.0

/* ══ Card header ═══════════════════════════════════════════
   The narrating header: one 28px row of a glyph on its plate, the status
   word (14/20 at 500: present tense while it works, past once it ends),
   a quiet count beside it, one mono subject, and one meta on the right
   (a time or a count). The subject cuts first, then the word; on a card too
   narrow for the word beside the meta, the meta takes a row of its own. The
   status word arrives from a small blur whenever it changes; the plate
   swaps in place when its glyph does.

   Folding (finished work collapses to this row): give it `open` and
   `onOpenChange` and the row becomes the key that opens and closes the
   card's body, with a chevron at its end and aria-expanded.

   Announcing is opt-in (`live`): a block names one announcer, so a list
   of cards never talks over itself. Cut words show in full on hover.

   The status can be the card's title (`level`): a heading, and the card
   round it a region named by it. A card that opens what it sums up takes
   `cover`, a link or button laid over the whole card, named by the
   status, with the card's other keys above it. To a finger the fold's key
   reaches 44 tall, over the card's padding, while the row stays 28. */

import "../tokens.css";
import "./card-header.css";
import {
  type ComponentPropsWithoutRef,
  cloneElement,
  forwardRef,
  type PointerEvent,
  type ReactElement,
  type ReactNode,
  useContext,
  useEffect,
  useId,
} from "react";
import { cn } from "@/lib/utils";
import { CardName } from "../card/Card";
import { composing } from "../input";
import { Plate, type PlateHue, type PlateTone } from "../plate/Plate";

export type CardHeaderProps = Omit<ComponentPropsWithoutRef<"div">, "title"> & {
  /** The glyph (a 14-unit svg, stroke currentColor), on a plate. */
  icon?: ReactNode;
  /** The glyph's name: a new one swaps in place. */
  mark?: string;
  /** The plate's tone. */
  tone?: PlateTone;
  /** A topic's own colour for its glyph's tile (cash green, invoices blue): never a state, which `tone` says. */
  hue?: PlateHue;
  /** The status word. */
  status: ReactNode;
  /** A quiet figure beside the status ("3 files"), in ink-3: the row lays it out, so nothing is written into the
   *  status's words. */
  count?: ReactNode;
  /** The status may run onto a second line (a question, a long title) instead of cutting. */
  wrap?: boolean;
  /** The word's name: a new one arrives from a small blur. */
  statusKey?: string;
  /** One mono subject: a tool, a path, an id. */
  subject?: ReactNode;
  /** One meta on the right: a time or a count. */
  meta?: ReactNode;
  /** With `onOpenChange`, the row opens and closes the card's body. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Say the status word aloud when it changes (politely). One header in a block announces; leave the rest. */
  live?: boolean;
  /** The status is the card's title, a heading at this level; the card round it becomes a region named by it. */
  level?: 2 | 3 | 4 | 5 | 6;
  /** A link or button laid over the whole card as its press (the card opens what it sums up), named by the status;
   *  the card's other keys stay above it and keep their own presses. Not with `onOpenChange`. */
  cover?: ReactElement;
};

const CHEVRON = (
  <svg viewBox="0 0 14 14" aria-hidden="true">
    <path d="M4 5.5l3 3 3-3" />
  </svg>
);

export const CardHeader = forwardRef<HTMLDivElement, CardHeaderProps>(function CardHeader(
  {
    icon,
    mark,
    tone,
    hue,
    status,
    count,
    wrap,
    statusKey,
    subject,
    meta,
    open,
    onOpenChange,
    live,
    level,
    cover,
    className,
    children,
    ...rest
  },
  ref,
) {
  const id = useId();
  // a heading names the card round it (once it is drawn, so the card's own first draw names nothing that is missing)
  const card = useContext(CardName);
  const title = (level && card?.id) || `${id}t`;
  useEffect(() => {
    if (!level || !card) return;
    card.name(true);
    return () => card.name(false);
  }, [level, card]);
  /* the row's parts never remount when it becomes foldable: the key lies over the row, named by its words */
  return (
    <div
      data-slot="card-header"
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-wrap={wrap || undefined}
      className={cn("mu-head", className)}
      onPointerEnter={(e: PointerEvent<HTMLDivElement>) => {
        rest.onPointerEnter?.(e);
        // the full words on hover, where they are cut: at their end, or (a title clamped to its lines) below
        for (const w of e.currentTarget.querySelectorAll<HTMLElement>(".mu-head-st, .mu-head-fn"))
          w.title = w.scrollWidth > w.clientWidth || w.scrollHeight > w.clientHeight ? (w.textContent ?? "") : "";
      }}
    >
      {icon != null && (
        <Plate key={mark} tone={tone} hue={hue}>
          {icon}
        </Plate>
      )}
      {/* first, so the row's words lie under it and every key after it stays above it */}
      {cover &&
        !onOpenChange &&
        cloneElement(cover as ReactElement<Record<string, unknown>>, {
          className: cn("mu-head-cover", (cover.props as { className?: string }).className),
          "aria-labelledby": title,
        })}
      <span id={id} className="mu-head-say" aria-live={live ? "polite" : undefined}>
        <span
          key={statusKey}
          id={title}
          {...(level && { role: "heading", "aria-level": level })}
          data-slot="card-header-status"
          className="mu-head-st"
        >
          {status}
        </span>
        {count != null && (
          <span data-slot="card-header-count" className="mu-head-count">
            {count}
          </span>
        )}
        {subject != null && <span className="mu-head-fn">{subject}</span>}
      </span>
      {meta != null && (
        <span data-slot="card-header-meta" className="mu-head-meta">
          {meta}
        </span>
      )}
      {onOpenChange && (
        <>
          <span className="mu-head-chev" data-open={open || undefined}>
            {CHEVRON}
          </span>
          <button
            type="button"
            className="mu-head-fold"
            aria-expanded={!!open}
            aria-labelledby={id}
            onClick={() => onOpenChange(!open)}
            onKeyDown={(e) => !composing(e) && e.key === "Escape" && open && onOpenChange(false)}
          />
        </>
      )}
      {children}
    </div>
  );
});
