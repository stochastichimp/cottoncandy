"use client";
// @mu-release 1.0.0

/* ══ Cut ═══════════════════════════════════════════════════
   A name cut in the middle, never at its end: a path keeps its file name
   ("src/billing/…/invoice.ts"), a file keeps its extension and a few
   letters before it ("quarterly-re….pdf" reads as "quarterly-re…final.pdf").
   The head gives way with an ellipsis and the tail never shrinks until the
   head is down to its ellipsis. To a reader it is the whole name, once (the
   two drawn halves are hidden from it; core Unseen says the name as
   generated content, which no selection takes, so a copied name is never
   doubled). Put it in any
   slot that cuts its words: a chip's, a list row's, a row's title. Its two
   halves are public slots (cut-head, cut-tail), so a holder can quiet a
   path's folder. Cut, it shows the whole name on hover (its title, set
   as the pointer comes, only while a half is cut). It sits on the line's
   baseline like the words round it, an empty head (a short name) too. */

import "./tokens.css";
import "./cut.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type PointerEvent,
  useEffect,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import { Unseen } from "./unseen";

/* a head under this has nothing to say beside its dots ("P…eople") */
const LEAST = 4;

/** Where a name splits: a path after its last folder, a file before its extension and the `keep` letters before
 * that, anything else `keep` letters from its end. A head has four letters or more: a file's takes them from the
 * letters kept, a short name isn't split and cuts at its end. Returns [head, tail]; the tail is never cut first. */
export function cutAt(name: string, keep = 5): [string, string] {
  const slash = name.lastIndexOf("/", name.length - 2);
  if (slash > 0) return [name.slice(0, slash + 1), name.slice(slash + 1)];
  // an extension has no space in it: "Dr. Smith" is a name
  const ext = /[^.]\.[^\s.]{1,7}$/.test(name) ? name.length - name.lastIndexOf(".") : 0;
  const stem = name.length - ext;
  let at = stem - keep >= LEAST ? stem - keep : ext && stem >= LEAST ? LEAST : 0;
  // a space at the split is the tail's, so what follows the dots is a word apart
  while (name[at - 1] === " ") at--;
  return [name.slice(0, at), name.slice(at)];
}

export type CutProps = Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  /** The whole name. */
  children: string;
  /** Letters kept before a file's extension, or from the end of a name with none (5). */
  keep?: number;
};

/** A name cut in the middle: its folder or its start gives way, its file name and extension stay. */
/* the whole name on hover while a half is cut; a title of the host's own stays */
const peek = (e: PointerEvent<HTMLSpanElement>, name: string) => {
  const el = e.currentTarget;
  const cut = [...el.children].some((c) => c.scrollWidth > c.clientWidth);
  if (cut) el.title = name;
  else el.removeAttribute("title");
};

/* a tail that starts with a space ("…  is writing") would stand after the room the last dropped letter left and its
   space, near two: that room, so the tail can stand one space from the dots */
const roomOf = (head: HTMLElement) => {
  const words = head.firstChild;
  if (!words || head.scrollWidth <= head.clientWidth) return 0;
  const pen = document.createElement("canvas").getContext("2d");
  if (!pen) return 0;
  pen.font = getComputedStyle(head).font;
  const { width } = head.getBoundingClientRect();
  // a page drawn smaller (a scaled preview) measures smaller: back to its own pixels
  const scale = width / head.offsetWidth || 1;
  const line = width / scale - pen.measureText("…").width;
  const range = document.createRange();
  range.setStart(words, 0);
  for (let n = words.textContent?.length ?? 0; n > 0; n--) {
    range.setEnd(words, n);
    const room = line - range.getBoundingClientRect().width / scale;
    if (room >= 0) return room;
  }
  return 0;
};

export const Cut = forwardRef<HTMLSpanElement, CutProps>(function Cut(
  { children, keep, className, onPointerEnter, ...rest },
  ref,
) {
  const [head, tail] = cutAt(children, keep);
  const drawn = useRef<HTMLSpanElement>(null);
  const spaced = tail.startsWith(" ") && head !== "";
  useEffect(() => {
    const el = drawn.current;
    const box = el?.parentElement;
    if (!el || !box || !spaced) return;
    const watch = new ResizeObserver(() => box.style.setProperty("--mu-cut-room", `${roomOf(el)}px`));
    watch.observe(el);
    return () => {
      watch.disconnect();
      box.style.removeProperty("--mu-cut-room");
    };
  }, [spaced]);
  return (
    <span
      data-slot="cut"
      data-mu-system="core"
      {...rest}
      ref={ref}
      // what a short head can need at most, for the sheet: its tail isn't held to more than that
      style={{ "--mu-cut-letters": head.length, ...rest.style } as CSSProperties}
      className={cn("mu-cut", className)}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        if (rest.title === undefined) peek(e, children);
      }}
    >
      <span ref={drawn} data-slot="cut-head" className="mu-cut-head" aria-hidden="true">
        {head}
      </span>
      <span data-slot="cut-tail" className="mu-cut-tail" aria-hidden="true">
        {tail}
      </span>
      {/* drawn as generated content, which a reader says and a selection never takes: a copied name is once */}
      <Unseen className="mu-cut-said" data-said={children} />
    </span>
  );
});
