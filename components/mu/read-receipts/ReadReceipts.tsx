"use client";

/* ══ Read receipts ═══════════════════════════════════════════
   Your message buds a tick as it is sent and delivered, then the faces of the people who read it bud off into a small stack.

   Your message is one soft body. A bead in its bottom corner holds the
   tick; as people read it, each face buds out of that corner and pinches
   off into a small stack under the message, the first few as faces and
   the rest as a "+n" bead. Point at the stack (or focus it) and it
   spreads, naming them. Shapes are plain divs inside one wrapper whose
   SVG filter blurs and thresholds them into one liquid (the goo); the
   words, ticks and photos sit on a layer above, never inside it.

   Numbers:
   - BLUR 8: the message is 44 tall, as its swipe-reply sibling; a bead
     joins within about 10 (1.2 × blur).
   - The tick bead is 24: it buds off the corner as the message is sent
     (from 8 into the body, on the face's spring) and rests in the
     receipt row where the first face will sit, centred on the faces'
     line, so at rest the message keeps its clean pill and the goo shows
     only while the bead leaves; when it is seen, the bead fades in
     place as the first face buds off.
   - Face beads are 28 with the photo 24 inside (a 2px ring of the
     material, concentric); they sit 16 under the body, past the goo's
     reach (at blur 8 two edges join inside about 13: 12 drew a lumpy
     neck), so at rest there is a clean gap and the goo shows only while
     a face buds off. STEP 26 laps the beads by 2, so the stack is one
     tray with a soft waist between pockets and every photo (and the
     "+n") whole, 2 apart; open, STEP_OPEN 52 parts them wide enough for
     a name (11px words, about 44 wide) under each.
   - The receipt area is 66 tall (16 + 28 + 6 + 16), held from the start
     in every state, so nothing under the message ever moves.
   - BUD: a face lands with one small overshoot, bounce 0.15 (family:
     at most 0.2). Spreading is a glide: a measure, it lands exactly.
   - Hover waits WAIT 320 before opening and GUARD 160 before closing;
     focus opens at once and a tap toggles at once. */

import "../foundation.css";
import "./read-receipts.css";
import { LazyMotion } from "motion/react";
import * as m from "motion/react-m";
import { type ComponentProps, type ReactNode, useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { settle, spring, useStill } from "../motion";

// motion's features load after the first paint, in a chunk of their own
const features = () => import("./motion-features").then((f) => f.default);

export type ReadReceiptsState = "sending" | "sent" | "delivered" | "seen" | "failed";
export type ReadReceiptsReader = { id: string; name: string; photo?: string };
export type ReadReceiptsLabels = {
  sending: string;
  sent: string;
  delivered: string;
  /** "{n}" is the number of readers */
  seen: string;
  failed: string;
  retry: string;
  /** "{names}" are the first readers, "{n}" how many more */
  seenBy: string;
};

export type ReadReceiptsProps = Omit<ComponentProps<"div">, "children"> & {
  /** Your message: its words, styled however you like. */
  children: ReactNode;
  /** Where the message is: sending, sent, delivered, seen or failed. Readers imply seen. */
  state?: ReadReceiptsState;
  /** Who has read it, first reader first. */
  readers?: ReadReceiptsReader[];
  /** How many faces show before the rest become "+n". */
  max?: number;
  /** Whether the stack is spread with names. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Shown as "Try again" when the message failed; may return a promise. */
  onRetry?: () => unknown;
  /** Words, for translation. */
  labels?: Partial<ReadReceiptsLabels>;
};

const LABELS: ReadReceiptsLabels = {
  sending: "Sending",
  sent: "Sent",
  delivered: "Delivered",
  seen: "Seen by {n}",
  failed: "Not delivered",
  retry: "Try again",
  seenBy: "Seen by {names}",
};
const BLUR = 8;
const STEP = 26;
const STEP_OPEN = 52;
const WAIT = 320;
const GUARD = 160;
const BUD = { type: "spring", visualDuration: 0.45, bounce: 0.15 } as const;
/* a face leaves from the tick bead: 24 up (its top 8 into the body, against the face's 16) */
const FROM = { y: -24, scale: 0.6 };
/* the tick bead waits inside the corner while sending: 26 up (its top 8 into the body) */
const BEAD_FROM = { y: -26, scale: 0.5 };

const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

const Tick = ({ double }: { double?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    {double ? <path d="M2.5 12.5 7 17l9.5-9.5M12 16l1 1 9.5-9.5" /> : <path d="M5 12.5 9.5 17 19 7.5" />}
  </svg>
);
const Cross = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M7.5 7.5l9 9M16.5 7.5l-9 9" />
  </svg>
);

export function ReadReceipts({
  children,
  state = "sent",
  readers = [],
  max = 3,
  open,
  defaultOpen = false,
  onOpenChange,
  onRetry,
  labels,
  className,
  ref,
  ...rest
}: ReadReceiptsProps) {
  const still = useStill();
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const filter = `${useId().replace(/:/g, "")}-goo`;

  const seen = state !== "failed" && readers.length > 0;
  const shown = seen ? readers.slice(0, max) : [];
  const more = seen ? readers.length - shown.length : 0;
  const phase: ReadReceiptsState = seen ? "seen" : state === "seen" ? "delivered" : state;

  /* a face is new when it was not in the last list: decided while rendering,
     so the first paint, a server render and reduced motion show the stack at rest */
  const ids = readers.map((r) => r.id).join("\n");
  const [last, setLast] = useState({ ids, fresh: new Set<string>() });
  if (last.ids !== ids) {
    const before = new Set(last.ids.split("\n"));
    setLast({ ids, fresh: new Set(readers.map((r) => r.id).filter((id) => !before.has(id))) });
  }
  const fresh = last.fresh;

  /* the stack's spread: owned or not, hover waits, focus and taps are at once */
  const [own, setOwn] = useState(defaultOpen);
  const spread = seen && (open ?? own);
  const timer = useRef(0);
  const want = (next: boolean, after = 0) => {
    clearTimeout(timer.current);
    const go = () => {
      if (next === (open ?? own)) return;
      setOwn(next);
      onOpenChange?.(next);
    };
    if (after) timer.current = window.setTimeout(go, after);
    else go();
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const [retrying, setRetrying] = useState(false);
  const retry = async () => {
    if (!onRetry || retrying) return;
    setRetrying(true);
    try {
      await onRetry();
    } finally {
      setRetrying(false);
    }
  };

  const status =
    phase === "seen" ? fill(words.seen, { n: readers.length }) : phase === "failed" ? words.failed : words[phase];
  const who = shown.map((r) => r.name).join(", ") + (more ? ` +${more}` : "");
  const go = settle(still, spring.glide);
  const slot = (i: number) => -i * (spread ? STEP_OPEN : STEP);
  const face = (i: number, id: string) => ({
    initial: (fresh.has(id) || (id === "more" && fresh.size > 0)) && !still ? { x: 0, ...FROM, opacity: 0 } : false,
    animate: { x: slot(i), y: 0, scale: 1, opacity: 1 },
    transition: fresh.has(id) ? settle(still, BUD) : go,
  });
  const bead = phase !== "seen";

  return (
    <LazyMotion features={features} strict>
      <div
        {...rest}
        ref={root}
        data-mu
        data-slot="read-receipts"
        data-state={phase}
        data-readers={readers.length}
        data-open={spread || undefined}
        data-error={phase === "failed" || undefined}
        data-pending={retrying || undefined}
        className={cn("read-receipts", className)}
      >
        <svg className="rr-defs" aria-hidden="true">
          <filter id={filter} filterUnits="userSpaceOnUse" x="-400" y="-60" width="1600" height="400">
            <feGaussianBlur in="SourceGraphic" stdDeviation={BLUR} result="b" />
            <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="g" />
            <feComposite in="SourceGraphic" in2="g" operator="atop" result="s" />
            <feOffset in="g" dy="1" result="o" />
            <feComposite in="g" in2="o" operator="out" result="e" />
            <feFlood className="rr-rim" />
            <feComposite in2="e" operator="in" result="r" />
            <feMerge>
              <feMergeNode in="s" />
              <feMergeNode in="r" />
            </feMerge>
          </filter>
        </svg>
        <div className="rr-bubble">
          <div className="rr-goo" style={{ filter: `url(#${filter}) var(--read-receipts-drop)` }} aria-hidden="true">
            <i className="rr-body" />
            <m.i
              className="rr-bead"
              initial={false}
              animate={
                phase === "sending"
                  ? { ...BEAD_FROM, opacity: 0 }
                  : bead
                    ? { y: 0, scale: 1, opacity: 1 }
                    : { y: 0, scale: still ? 1 : 0.5, opacity: 0 }
              }
              transition={phase === "sending" ? go : settle(still, BUD)}
            />
            {shown.map((r, i) => (
              <m.i key={r.id} className="rr-face" {...face(i, r.id)} />
            ))}
            {more > 0 && <m.i key="more" className="rr-face" {...face(shown.length, "more")} />}
          </div>
          <div className="rr-text">{children}</div>
          <m.span
            className="rr-mark"
            initial={false}
            animate={{ opacity: bead && phase !== "sending" ? 1 : 0, y: phase === "sending" ? BEAD_FROM.y : 0 }}
            transition={phase === "sending" ? go : settle(still, BUD)}
            aria-hidden="true"
          >
            {phase === "failed" ? <Cross /> : <Tick double={phase === "delivered"} />}
          </m.span>
        </div>
        <div className="rr-receipt">
          {shown.map((r, i) => (
            <m.span key={r.id} className="rr-photo" {...face(i, r.id)}>
              {r.photo ? <img src={r.photo} alt="" /> : <b>{r.name.slice(0, 1)}</b>}
            </m.span>
          ))}
          {more > 0 && (
            <m.span key="more" className="rr-photo rr-more" {...face(shown.length, "more")}>
              +{more}
            </m.span>
          )}
          {/* the status and the names share one line: one leaves as the other arrives */}
          <span className="rr-status" role="status">
            <span key={status} className="rr-words">
              {status}
            </span>
          </span>
          {seen && (
            <span className="rr-names" aria-hidden="true">
              {shown.map((r, i) => (
                <m.span key={r.id} initial={false} animate={{ x: slot(i) }} transition={go}>
                  {r.name}
                </m.span>
              ))}
            </span>
          )}
          {seen && (
            <button
              type="button"
              className="rr-stack"
              aria-expanded={spread}
              aria-label={fill(words.seenBy, { names: who })}
              onPointerEnter={(e) => e.pointerType === "mouse" && want(true, WAIT)}
              onPointerLeave={(e) => e.pointerType === "mouse" && want(false, GUARD)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && want(true)}
              onBlur={() => want(false)}
              onClick={() => want(!spread)}
              onKeyDown={(e) => {
                if (e.key === "Escape" && spread) {
                  e.preventDefault();
                  want(false);
                }
              }}
            />
          )}
          {phase === "failed" && onRetry && (
            <button
              type="button"
              className="rr-retry"
              /* it hugs its words, whose width is fractional and set by the buyer's language */
              data-optical="pixel"
              aria-disabled={retrying || undefined}
              onClick={retry}
            >
              {words.retry}
            </button>
          )}
        </div>
      </div>
    </LazyMotion>
  );
}
