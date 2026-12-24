"use client";
// @mu-release 1.0.0

/* ══ Disclosure ════════════════════════════════════════════
   A fold: finished work is one line, opened when someone asks for more.
   The row is 28: a 14 mark, the past-tense title 14 at 500, a mono
   subject 12 in ink-3, the time 12 tabular, and a 14 chevron at the end
   that turns 180° as the body grows 0fr → 1fr over 420ms (no height
   measured; under reduced motion it opens at once). The body sits on the
   title's edge (22 in), 13/18 in ink-2. Hover is a 3% wash, keys an
   inset ring. A step that is asking or failed starts open with its
   title in amber or cherry ink; one that is done starts folded. A
   subject squeezed under 4em (a 320 phone) says nothing: it steps out
   of sight, still in the head's name, until there is room.
   DisclosureGroup is the accordion: sections of 40 on hairlines, one or
   many open, every head a tab stop, the arrows between them too.
   `empty`: nothing to open yet, so the head is a still line (no chevron;
   a press and Escape pass it by). `foot`: the head sits at the foot,
   under a body that is always shown, and the holder shows the rest of it
   when open (a long code's "Show all 40 lines", then "Show less").
   `variant="quiet"`: a question, a setting or "Show 4 steps", the
   chevron before 13 words in ink-2 and the body on their edge.
   `headingLevel` puts the head in a heading, so a page's sections stay in
   its outline. `disabled` with a `reason`: the head stays in the keys'
   path at 0.45, never opens, and says why in its tip and description.
   `open` / `defaultOpen` / `onOpenChange`; in a group, `value`. */

import "../tokens.css";
import "./disclosure.css";
import {
  type ComponentPropsWithoutRef,
  createContext,
  forwardRef,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { GrowRow } from "../grow-row/GrowRow";
import { composing } from "../input";
import { useWords } from "../language";
import { useRoving } from "../list/List";
import { Mark, type RunState } from "../marks/Marks";
import { durationOf } from "../motion";
import type { Pressable } from "../states";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

type Group = { open: (v: string) => boolean; flip: (v: string) => void };
const InGroup = createContext<Group | null>(null);

/** A step's state, said with its mark. */
const STATE_WORDS = {
  done: "Done",
  running: "Running",
  asking: "Your turn",
  failed: "Failed",
} satisfies Record<RunState, string>;

export type DisclosureProps = Omit<ComponentPropsWithoutRef<"div">, "title"> &
  Pressable & {
    /** The row's words: a past-tense title ("Read 3 files"). */
    title: ReactNode;
    /** What it acted on, in mono ("src/pricing/"). */
    subject?: ReactNode;
    /** How long it took, or when (tabular). */
    time?: ReactNode;
    /** The step's state: its mark, and for asking and failed, its title's ink and an open start. */
    state?: RunState;
    /** Open (controlled, with onOpenChange). */
    open?: boolean;
    /** Open at first (uncontrolled); asking and failed start open. */
    defaultOpen?: boolean;
    /** Every open and close. */
    onOpenChange?: (open: boolean) => void;
    /** In a DisclosureGroup: this section's name. */
    value?: string;
    /** The body, under the title's edge. */
    children?: ReactNode;
    /** Nothing to open yet: the head is a still line, with no chevron, and a press or Escape passes it by. */
    empty?: boolean;
    /** The head sits at the foot, under a body that is always shown: the holder shows the rest of the body while open
      (a long thing's "Show all", then "Show less"). */
    foot?: boolean;
    /** Left out: a run's step, its words at 500 and the chevron at the end. "quiet": a question, a setting or "Show 4
      steps", the chevron before 13 words in ink-2. */
    variant?: "quiet";
    /** It heads a card, its wash 4 inside the card's edge: the head's corner is the card's less that 4 (concentric)
      and the body has no foot of its own, the card's padding is its foot. Opt in, written as data-flush. */
    flush?: boolean;
    /** The head inside a heading of this level, so the section is in the page's outline. */
    headingLevel?: 2 | 3 | 4 | 5 | 6;
  };

export const Disclosure = forwardRef<HTMLDivElement, DisclosureProps>(function Disclosure(
  {
    title,
    subject,
    time,
    state,
    open,
    defaultOpen,
    onOpenChange,
    value,
    children,
    empty,
    foot,
    variant,
    flush,
    headingLevel,
    disabled,
    reason,
    className,
    ...rest
  },
  ref,
) {
  const group = useContext(InGroup);
  const id = useId();
  const [own, setOwn] = useState(defaultOpen ?? (state === "asking" || state === "failed"));
  const shown = group && value != null ? group.open(value) : (open ?? own);
  const flip = () => {
    if (disabled) return;
    if (group && value != null) return group.flip(value);
    if (open === undefined) setOwn(!shown);
    onOpenChange?.(!shown);
  };
  const W = useWords("core-disclosure", STATE_WORDS);
  // a state that goes (thinking, then thought) takes its mark with it: the mark stays while its room closes
  const [was, setWas] = useState(state);
  const [gone, setGone] = useState<typeof state>(undefined);
  if (was !== state) {
    setWas(state);
    setGone(state ? undefined : was);
  }
  useEffect(() => {
    if (!gone) return;
    const id = setTimeout(() => setGone(undefined), durationOf(head.current, "--mu-enter"));
    return () => clearTimeout(id);
  }, [gone]);
  // a subject with less than 4em of room shows a letter or two and an ellipsis: it steps out (hidden, so no box is
  // left to cut its words) until there is room, and the head names it after its own words
  const head = useRef<HTMLElement>(null);
  useIso(() => {
    const h = head.current;
    const sub = h?.querySelector<HTMLElement>(".mu-fold-subject");
    if (!h || !sub) return;
    const fit = () => {
      sub.hidden = false;
      const room = sub.clientWidth;
      sub.hidden = room < sub.scrollWidth && room < 4 * parseFloat(getComputedStyle(sub).fontSize);
      if (sub.hidden) h.setAttribute("aria-labelledby", `${h.id} ${sub.id}`);
      else h.removeAttribute("aria-labelledby");
    };
    fit();
    // the head, and the words beside the subject: larger text grows them inside a head whose size holds (44 to a finger)
    const ro = new ResizeObserver(fit);
    ro.observe(h);
    for (const c of h.querySelectorAll(":scope > :is(.mu-fold-title, .mu-fold-time)")) ro.observe(c);
    return () => ro.disconnect();
  }, [subject, title, time, empty]);
  const plain = variant === "quiet";
  const chevron = (
    <svg className="mu-fold-chevron" viewBox="0 0 14 14" aria-hidden="true">
      <path d="M4 5.5l3 3 3-3" />
    </svg>
  );
  const why = disabled ? reason : undefined;
  const words = (
    <>
      {plain && !empty && chevron}
      {state && <Mark mark={state} label={W[state]} />}
      {gone && (
        <span className="mu-fold-gone" aria-hidden="true">
          <Mark mark={gone} />
        </span>
      )}
      <span className="mu-fold-title">{title}</span>
      {subject != null && (
        <span id={`${id}-s`} className="mu-fold-subject">
          {subject}
        </span>
      )}
      {time != null && <span className="mu-fold-time">{time}</span>}
    </>
  );
  // nothing to open: the same line, still (no chevron, no press, no key), so Escape reaches whatever holds it
  const bare = empty ? (
    <div ref={head as RefObject<HTMLDivElement>} id={`${id}-h`} className="mu-fold-head" data-empty="">
      {words}
    </div>
  ) : (
    <button
      type="button"
      ref={head as RefObject<HTMLButtonElement>}
      id={`${id}-h`}
      className="mu-fold-head"
      data-fold-head=""
      aria-expanded={shown}
      aria-controls={`${id}-b`}
      // off, it stays in the keys' path and says why (its tip, and its description a screen reader reads)
      aria-disabled={disabled || undefined}
      aria-describedby={why ? `${id}-r` : undefined}
      title={why}
      onClick={flip}
      // Escape folds an open fold from its head and focus stays, as a card's fold does
      onKeyDown={(e) => !composing(e) && e.key === "Escape" && shown && flip()}
    >
      {words}
      {!plain && chevron}
      {why && (
        <span id={`${id}-r`} hidden>
          {why}
        </span>
      )}
    </button>
  );
  // in a heading, the section is in the page's outline (the heading holds the head, the press stays the button's)
  const H = `h${headingLevel}` as "h3";
  const top = headingLevel ? <H className="mu-fold-h">{bare}</H> : bare;
  return (
    <div
      data-slot="disclosure"
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-state={state}
      data-variant={variant}
      data-open={(shown && !empty) || undefined}
      data-foot={(foot && !empty) || undefined}
      data-flush={flush || undefined}
      className={cn("mu-fold", className)}
    >
      {empty ? (
        top
      ) : foot ? (
        // the foot form: the body always shown (the holder shows its rest while open), the head under it
        <>
          <section id={`${id}-b`} aria-labelledby={`${id}-h`} className="mu-fold-body">
            {children}
          </section>
          {top}
        </>
      ) : (
        <>
          {top}
          <GrowRow open={shown} id={`${id}-b`} role="region" aria-labelledby={`${id}-h`} className="mu-fold-grow">
            <div className="mu-fold-body">{children}</div>
          </GrowRow>
        </>
      )}
    </div>
  );
});

export type DisclosureGroupProps = Omit<ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange"> & {
  /** The open sections (controlled, with onValueChange). */
  value?: string[];
  /** The sections open at first (uncontrolled). */
  defaultValue?: string[];
  /** Every open and close, with the sections now open. */
  onValueChange?: (value: string[]) => void;
  /** Many may be open at once; without it, opening one folds the rest. */
  multiple?: boolean;
};

/** The accordion: sections of 40 on hairlines; every head is a tab stop, and the arrows move between them too. */
export const DisclosureGroup = forwardRef<HTMLDivElement, DisclosureGroupProps>(function DisclosureGroup(
  { value, defaultValue, onValueChange, multiple, className, ...rest },
  ref,
) {
  const el = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLDivElement);
  useRoving(el, { items: "[data-fold-head]", wrap: true, each: true });
  const [own, setOwn] = useState<string[]>(defaultValue ?? []);
  const now = value ?? own;
  const group: Group = {
    open: (v) => now.includes(v),
    flip: (v) => {
      const next = now.includes(v) ? now.filter((x) => x !== v) : multiple ? [...now, v] : [v];
      if (value === undefined) setOwn(next);
      onValueChange?.(next);
    },
  };
  return (
    <InGroup.Provider value={group}>
      <div
        data-slot="disclosure-group"
        {...rest}
        ref={el}
        data-mu-system="core"
        className={cn("mu-fold-group", className)}
      />
    </InGroup.Provider>
  );
});
