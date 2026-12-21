"use client";
// @mu-release 1.0.0

/* ══ Announcer ═════════════════════════════════════════════
   The one polite voice a block speaks through: a run list, a thread, an
   upload panel. It draws nothing. On first use it makes one visually
   hidden region (role="status", aria-live="polite") inside the block's
   root: the element marked data-mu-announce, else the outermost piece
   ([data-mu-system], not a core part) round the caller, else the page. A block
   owns one, so fifty cards never talk over each other, and a dialog's
   inert outside never mutes a region that lives inside the dialog's block.

   - Never on mount: <Announcer words> is silent on its first render (a
     restored thread says nothing) and speaks each change after.
   - The same words twice still read (a trailing space is added).
   - A burst inside 500ms joins into one sentence: words sent with the
     same `group` collapse to `many(n)` ("3 steps done"); others join in
     order.
   - Polite only: what needs an answer now is a dialog or an alert. */

import "../tokens.css";
import "./announcer.css";
import { type ComponentPropsWithoutRef, forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import { UNSEEN } from "../unseen";

/** How long a burst gathers before it is read as one sentence (ms). */
const BURST = 500;
type Said = { words: string; group?: string; many?: (n: number) => string };
const queues = new WeakMap<Element, { said: Said[]; t: ReturnType<typeof setTimeout> }>();

/** The block root a node speaks through. */
const ownerOf = (from: Element | null) => {
  const marked = from?.closest("[data-mu-announce]");
  if (marked) return marked;
  let owner: Element | null = null;
  for (let el = from; el; el = el.parentElement)
    if (el.matches('[data-mu-system]:not([data-mu-system="core"])')) owner = el;
  return owner ?? document.body;
};

const regionIn = (owner: Element) => {
  let region = owner.querySelector(":scope > .mu-announcer");
  if (!region) {
    region = document.createElement("div");
    region.className = `mu-announcer ${UNSEEN}`;
    region.setAttribute("role", "status");
    region.setAttribute("aria-live", "polite");
    region.setAttribute("data-slot", "announcer");
    owner.append(region);
  }
  return region;
};

const flush = (owner: Element) => {
  const q = queues.get(owner);
  queues.delete(owner);
  if (!q) return;
  const groups = new Map<string, Said[]>();
  const parts: string[] = [];
  for (const s of q.said) {
    const key = s.group ?? `\0${parts.length}:${s.words}`;
    const seen = groups.get(key);
    if (seen) seen.push(s);
    else {
      groups.set(key, [s]);
      parts.push(key);
    }
  }
  const text = parts
    .map((key) => {
      const all = groups.get(key) as Said[];
      const last = all[all.length - 1] as Said;
      return all.length > 1 && last.many ? last.many(all.length) : last.words;
    })
    .join(" ");
  const region = regionIn(owner);
  region.textContent = region.textContent === text ? `${text} ` : text;
};

/** Say words politely through the block round `from` (any element in it). A burst inside 500ms is read as one. */
export function announce(
  from: Element | null,
  words: string,
  options?: { group?: string; many?: (n: number) => string },
) {
  if (typeof document === "undefined" || !words) return;
  const owner = ownerOf(from);
  // the region is made now and spoken into after the burst, so a reader has met it before it speaks
  regionIn(owner);
  const q = queues.get(owner);
  if (q) q.said.push({ words, ...options });
  else queues.set(owner, { said: [{ words, ...options }], t: setTimeout(() => flush(owner), BURST) });
}

export type AnnouncerProps = Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  /** What to say: each change after the first render is read once; the first render is silent. */
  words?: string;
  /** A burst of words with one group reads as `many(n)`. */
  group?: string;
  many?: (n: number) => string;
};

/** Where a part speaks from: renders nothing visible, and reads `words` whenever they change (never on mount). */
export const Announcer = forwardRef<HTMLSpanElement, AnnouncerProps>(function Announcer(
  { words, group, many, ...rest },
  ref,
) {
  const el = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLSpanElement);
  const last = useRef(words);
  useEffect(() => {
    if (words === last.current) return;
    last.current = words;
    if (words) announce(el.current, words, { group, many });
  });
  return <span {...rest} ref={el} hidden data-mu-system="core" data-slot="announcer-source" />;
});
