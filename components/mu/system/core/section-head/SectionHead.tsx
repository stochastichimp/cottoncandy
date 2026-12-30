"use client";
// @mu-release 1.0.0

/* ══ Section head ══════════════════════════════════════════
   The head of a group of rows in a list: a folder in a chat list, an
   agent's group of notices, a section of tasks. In one line: its fold key
   (a 24 ghost key, a 12 chevron, down while open, toward the reading way
   while closed) where the group folds, a 12 glyph (`icon`), its name at
   12/16 (500, ink-3), how many rows it holds in tabular figures right after the name, and an end
   slot (`end`: a 24 key such as New folder) at the head's end.

   The name is the group's heading (`level`, 3 by default); the fold key is
   inside it, named "Close Pinned" or "Open Pinned", and tells which rows it
   folds (`controls`). Folding is held by the host (`open`, onOpenChange)
   or by the head (`defaultOpen`), through the core's useValue; with none
   of the three it never folds and draws no key. The name is user data and
   may cut at its end; the count never cuts. 8 above it, 4 below it; 6
   between its parts. No colour: the rows under it carry the states.

   `heads` makes it the head of something larger, in ink and on that thing's own
   edge: `card` (16/22 at 600, a card of its own beside a page) and `page`
   (30/36, a page's title on the frame above it, 24/28 under 600), with one
   line of quiet words after it (`note`: a date). `news` is what a page has to say, a sentence at 24/28 with a line
   under it (`line`), an amber dot where it waits for a person (`ask`) and its keys at the end. */

import "../tokens.css";
import "./section-head.css";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useValue } from "../float";
import { formatNumber } from "../format";
import { Icon } from "../icon/Icon";
import { ChevronDown, ChevronRight } from "../icon/icons";
import { composing } from "../input";
import { Key } from "../key/Key";
import { useWords } from "../language";
import { useLocale } from "../locale";
import { Unseen } from "../unseen";

/** Its words: the fold key's name ({name} is the group's), and the count's ({n}). A pack gives them as "core-section-head". */
export const SECTION_HEAD_LABELS = {
  close: "Close {name}",
  open: "Open {name}",
  count: "{n} items",
  countOne: "{n} item",
};
export type SectionHeadLabels = Partial<typeof SECTION_HEAD_LABELS>;

export type SectionHeadProps = Omit<ComponentPropsWithoutRef<"div">, "children" | "title"> & {
  /** The group's name (user data: it may cut, whole in its heading). */
  name: string;
  /** How many rows it holds; left out, no count. */
  count?: number;
  /** A 12 glyph before the name (a project's folder, an agent's face). */
  icon?: ReactNode;
  /** Open, held by you; with `onOpenChange`. */
  open?: boolean;
  /** Open at first, held by the head. */
  defaultOpen?: boolean;
  /** Told the new state on each press of the fold key. */
  onOpenChange?: (open: boolean) => void;
  /** The id (or ids, spaced) of the rows it folds. */
  controls?: string;
  /** After the count: a 24 key (New folder) or a short word. */
  end?: ReactNode;
  /** What it heads: `group`, rows in a list (the default); `card`, a card beside a page; `part`, one part of a card or a
   *  drawer, a step smaller, its note at the end; `page`, a page, on the frame
   *  above it; `news`, a page's own sentence, which may take two lines. All but `group` have no inset of their own. */
  heads?: "group" | "card" | "part" | "page" | "news";
  /** With `card`, `part` or `page`: quiet words after the name ("Thursday 28 January"). They cut before the name does. */
  note?: ReactNode;
  /** With `news`: the line under it. */
  line?: ReactNode;
  /** With `news`: it waits for a person, an amber dot before it. */
  ask?: boolean;
  /** The name drawn your own way (a figure in it that rolls); `name` still says it. */
  drawn?: ReactNode;
  /** Its heading's level: 3 by default. */
  level?: 1 | 2 | 3 | 4;
  labels?: SectionHeadLabels;
};

/** One group's head in a list: the fold key, the name in caps, its count, an end slot. */
export const SectionHead = forwardRef<HTMLDivElement, SectionHeadProps>(function SectionHead(
  {
    name,
    count,
    icon,
    open,
    defaultOpen,
    onOpenChange,
    controls,
    end,
    heads = "group",
    note,
    line,
    ask,
    drawn,
    level = 3,
    labels,
    className,
    ...rest
  },
  ref,
) {
  const words = useWords("core-section-head", SECTION_HEAD_LABELS, labels);
  const at = useLocale();
  const folds = open !== undefined || defaultOpen !== undefined || onOpenChange !== undefined;
  const [isOpen, setOpen] = useValue(open, defaultOpen ?? true, onOpenChange);
  const H = `h${level}` as "h1" | "h2" | "h3" | "h4";
  const said = (count === 1 ? words.countOne : words.count).replace("{n}", () =>
    formatNumber(count ?? 0, undefined, at),
  );
  return (
    <div
      data-slot="section-head"
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-open={folds ? String(isOpen) : undefined}
      data-heads={heads === "group" ? undefined : heads}
      data-ask={(ask && heads === "news") || undefined}
      className={cn("mu-section-head", className)}
    >
      <H className="mu-section-head-h">
        {folds && (
          <Key
            intent="ghost"
            size={24}
            icon={<Icon icon={isOpen ? ChevronDown : ChevronRight} size={12} className="mu-section-head-fold" />}
            label={(isOpen ? words.close : words.open).replace("{name}", () => name)}
            aria-expanded={isOpen}
            aria-controls={controls}
            onClick={() => setOpen(!isOpen)}
            // Escape folds an open group from its key and focus stays, as the core disclosure's head does
            onKeyDown={(e) => !composing(e) && e.key === "Escape" && isOpen && setOpen(false)}
          />
        )}
        {icon != null && (
          <span className="mu-section-head-icon" aria-hidden>
            {icon}
          </span>
        )}
        <span className="mu-section-head-name" dir="auto">
          {drawn ?? name}
        </span>
        {count != null && (
          <span className="mu-section-head-count">
            <span aria-hidden>{formatNumber(count, undefined, at)}</span>
            <Unseen>{said}</Unseen>
          </span>
        )}
      </H>
      {line != null && heads === "news" && <div className="mu-section-head-line">{line}</div>}
      {note != null && heads !== "group" && heads !== "news" && (
        <span className="mu-section-head-note">
          <bdi>{note}</bdi>
        </span>
      )}
      {end != null && (
        <span data-slot="section-head-end" className="mu-section-head-end">
          {typeof end === "string" ? <bdi>{end}</bdi> : end}
        </span>
      )}
    </div>
  );
});
