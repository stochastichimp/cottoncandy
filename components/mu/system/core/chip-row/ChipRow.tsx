"use client";
// @mu-release 1.0.0

/* ══ Chip row ══════════════════════════════════════════════
   The picks a field holds, as chips under it: the well, 6, the one kept
   line, 6, the chips, so the line never lands between two rows of them.
   Each chip carries a × named for what it removes (none when the row is
   off). With `fold` the chips stop at two lines: the rest wait behind
   "+N more", with "Clear all" at the row's end; the chips that wait
   leave the page (and the Tab order) until "+N more" is pressed, and
   "Show fewer" folds them again. A chip can be `marked` (the one a
   Backspace in the empty field would remove) or `lit` (the one a
   repeated word names). The combobox's several picks and the tag field
   draw theirs here, so the two look alike. */

import "../tokens.css";
import "../chip/Chip"; // first, so a marked or lit chip's look (in chip-row.css) comes after the chip's own rules
import "../key/Key";
import "./chip-row.css";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { Chip } from "../chip/Chip";
import { formatNumber } from "../format";
import { composing, focusBy } from "../input";
import { Key } from "../key/Key";
import { useWords } from "../language";
import { useLocale } from "../locale";

export type ChipRowItem = {
  id: string;
  label: ReactNode;
  /** Its ×'s name; left out, the chip's own (Remove "<the words>"). */
  removeLabel?: string;
  /** The chip a Backspace in the empty field would remove: the chip's "on" look. */
  marked?: boolean;
  /** The chip a repeated word names: the wrong edge, while the field says so. */
  lit?: boolean;
};

export type ChipRowLabels = {
  /** The key that shows the chips past two lines, with `{count}`. */
  more: string;
  fewer: string;
  clear: string;
};

export const CHIP_ROW_LABELS: ChipRowLabels = { more: "+{count} more", fewer: "Show fewer", clear: "Clear all" };

export type ChipRowProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  items: ChipRowItem[];
  /** A chip's × was pressed. Left out, the chips carry no × (an off or read-only field). */
  onRemove?: (id: string) => void;
  /** With `fold`: "Clear all", at the row's end beside "+N more". Left out, no such key. */
  onClear?: () => void;
  /** Stop at two lines of chips; the rest wait behind "+N more". */
  fold?: boolean;
  labels?: Partial<ChipRowLabels>;
};

export const ChipRow = forwardRef<HTMLDivElement, ChipRowProps>(function ChipRow(
  { items, onRemove, onClear, fold, labels, className, ...rest },
  ref,
) {
  const L = useWords("core-chip-row", CHIP_ROW_LABELS, labels);
  const at = useLocale();
  const chips = useRef<HTMLDivElement>(null);
  const [all, setAll] = useState(false);
  // how many chips sit past the second line, measured on the page: which fit is only known once they are laid out
  const [over, setOver] = useState(0);
  const folded = !!fold && !all;
  const count = items.length;
  // the first chip "+N more" shows, and where focus goes once the row has opened or folded
  const first = useRef<HTMLElement | null>(null);
  const goto = useRef<"chip" | "key" | null>(null);
  useLayoutEffect(() => {
    const box = chips.current;
    if (!box || !count) return;
    const measure = () => {
      const list = [...box.children] as HTMLElement[];
      for (const c of list) c.hidden = false;
      const past = folded ? [...new Set(list.map((c) => c.offsetTop))].sort((a, b) => a - b)[2] : undefined;
      const late = past == null ? [] : list.filter((c) => c.offsetTop >= past);
      for (const c of late) c.hidden = true;
      // opened, the count stays the folded one, so the keys stay put (and are the same keys) as it folds again
      if (!folded) return;
      first.current = late[0] ?? null;
      setOver(late.length);
    };
    measure();
    // a wider or narrower row, or web type arriving, moves which chips fit
    const seen = new ResizeObserver(measure);
    seen.observe(box);
    return () => seen.disconnect();
  }, [folded, count]);
  // opened, focus goes to the first chip it showed, laid where the key was; folded, back to the key
  useLayoutEffect(() => {
    const to = goto.current;
    const chip = first.current;
    const key = chips.current?.parentElement?.querySelector<HTMLElement>(".mu-chip-row-acts > [aria-expanded]");
    if (to === "chip" && all && chip) {
      goto.current = null;
      focusBy(chip.querySelector<HTMLElement>("button, [tabindex]") ?? Object.assign(chip, { tabIndex: -1 }));
    } else if (to === "key" && !all && key) {
      goto.current = null;
      focusBy(key);
    }
  }, [all]);
  // Escape inside an opened row folds it again, focus back on "+N more"
  useEffect(() => {
    const root = chips.current?.parentElement;
    if (!root || !fold || !all) return;
    const esc = (e: KeyboardEvent) => {
      if (composing(e) || e.defaultPrevented || e.key !== "Escape") return;
      e.preventDefault();
      e.stopPropagation();
      goto.current = "key";
      setAll(false);
    };
    root.addEventListener("keydown", esc);
    return () => root.removeEventListener("keydown", esc);
  }, [fold, all]);
  if (!items.length) return null;
  return (
    <div ref={ref} data-slot="chip-row" data-mu-system="core" {...rest} className={cn("mu-chip-row", className)}>
      <div ref={chips} className="mu-chip-row-chips">
        {items.map((i) => (
          <Chip
            key={i.id}
            data-marked={i.marked || undefined}
            data-lit={i.lit || undefined}
            removeLabel={i.removeLabel}
            onRemove={onRemove && (() => onRemove(i.id))}
          >
            {i.label}
          </Chip>
        ))}
      </div>
      {!!fold && (over > 0 || all) && (
        <div className="mu-chip-row-acts">
          <Chip
            aria-expanded={all}
            onClick={() => {
              goto.current = all ? null : "chip";
              setAll(!all);
            }}
          >
            {all ? L.fewer : L.more.replace("{count}", formatNumber(over, undefined, at))}
          </Chip>
          {onClear && (
            <Key size={24} intent="ghost" onClick={onClear}>
              {L.clear}
            </Key>
          )}
        </div>
      )}
    </div>
  );
});
