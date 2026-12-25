"use client";
// @mu-release 1.0.0

/* ══ Resizable split ═══════════════════════════════════════
   The app shell's sidebar and side panel, or a list beside its detail: a
   pane you size, a 1px hairline in your --border, then the rest. Over the
   hairline an 8px strip takes the pointer; a 4 × 32 grip shows on hover
   (ink 24%; at rest to a finger, which has no hover), and while dragging (ink 60%, the hairline at ink 24%, a chip
   with the width) the edge follows the hand 1:1, never smoothed. The
   pane's least, largest and first widths are yours (a sidebar: 128, 400,
   280). Under 110 the pane folds to an 88 strip of its own content (your
   `pane` is told it is folded: a nav keeps its icons, an agent list its
   faces); it opens again, at 128, only past 118, so a hand resting on the
   line never flickers. The width is kept (`storeKey`).

   Stacked (`orientation="vertical"`), the pane sits above the rest (or
   below, `side="end"`), the edge a row across, and ↑ ↓ size it. The
   largest size may be a share of the split ("60%") or a function of its
   size, and it is checked again whenever the split narrows, so a kept
   wide pane never crowds the rest.

   It is a real separator (aria-valuenow): ← → step 16 (Shift 64), Home and
   End go to the least and the largest, Enter folds and opens, a double-
   click puts the first width back. A key step glides on --mu-fast; the fold
   and the opening ride one spring (--mu-grow); reduced motion snaps. On a
   phone there is no edge: one pane shows at a time, the list pushing the
   detail, which is the shell's to do. */

import "../tokens.css";
import "./resizable-split.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { composing, focusBy } from "../input";
import { fill, type SomeOf, useWords } from "../language";

export type SplitFold = {
  /** a width under which the pane folds */
  at: number;
  /** a width past which a folded pane opens (more than `at`, so a resting hand never flickers) */
  open: number;
  /** the folded strip's width */
  strip: number;
};
/** The sidebar's fold: under 110 it folds to 88, and opens only past 118. */
export const SIDEBAR_FOLD: SplitFold = { at: 110, open: 118, strip: 88 };

/** Its own words: the edge's name, when `label` gives none, and the width shown while it is dragged (`{n}`). */
export type ResizableSplitLabels = { grip: string; width: string };
export const RESIZABLE_SPLIT_LABELS: ResizableSplitLabels = { grip: "Resize the pane", width: "{n} px" };

export type ResizableSplitProps = Omit<ComponentPropsWithoutRef<"div">, "children" | "defaultValue"> & {
  /** The pane you size (or a function of whether it is folded). */
  pane: ReactNode | ((folded: boolean) => ReactNode);
  /** The rest. */
  children?: ReactNode;
  /** The pane's width (controlled, with onSizeChange). */
  size?: number;
  /** The pane's width until a person sizes it (it may change with what the pane shows), and what a double-click puts
   *  back. */
  defaultSize?: number;
  onSizeChange?: (size: number) => void;
  min?: number;
  /** The largest size: px, a share of the split along its axis ("60%"), or a function of that length. */
  max?: number | `${number}%` | ((length: number) => number);
  /** Side by side (the default) or stacked, the pane above the rest (below with side="end"). */
  orientation?: "horizontal" | "vertical";
  /** Folding, with its thresholds; leave it out and the pane never folds. */
  fold?: SplitFold;
  /** Folded (controlled, with onFoldedChange). */
  folded?: boolean;
  defaultFolded?: boolean;
  onFoldedChange?: (folded: boolean) => void;
  /** The pane on the start (the default) or the end side. */
  side?: "start" | "end";
  /** Where the width and fold are kept between visits (localStorage). */
  storeKey?: string;
  /** The edge's name for a screen reader ("Resize the sidebar"); wins over `labels.grip`. */
  label?: string;
  labels?: SomeOf<ResizableSplitLabels>;
};

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
const STEP = 16;
const clamp = (n: number, lo: number, hi: number) => Math.round(Math.min(hi, Math.max(lo, n)));

export const ResizableSplit = forwardRef<HTMLDivElement, ResizableSplitProps>(function ResizableSplit(
  {
    pane,
    children,
    size: sizeProp,
    defaultSize = 280,
    onSizeChange,
    min = 128,
    max: maxProp = 400,
    orientation = "horizontal",
    fold,
    folded: foldedProp,
    defaultFolded = false,
    onFoldedChange,
    side = "start",
    storeKey,
    label,
    labels,
    className,
    style,
    ...rest
  },
  ref,
) {
  const L = useWords("core-resizable-split", RESIZABLE_SPLIT_LABELS, labels);
  const box = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => box.current as HTMLDivElement);
  const stacked = orientation === "vertical";
  // the largest size today: a share or a function of the split's length along its axis, read as it is now
  const [length, setLength] = useState(0);
  const max = Math.max(
    min,
    typeof maxProp === "number"
      ? maxProp
      : !length
        ? Number.POSITIVE_INFINITY
        : typeof maxProp === "function"
          ? maxProp(length)
          : (length * parseFloat(maxProp)) / 100,
  );
  // null until a person sizes it: then theirs wins over the first width, whatever that becomes
  const [sizeOwn, setSizeOwn] = useState<number | null>(null);
  const [foldOwn, setFoldOwn] = useState(defaultFolded);
  const first = clamp(defaultSize, min, max);
  const size = sizeProp ?? sizeOwn ?? first;
  const folded = !!fold && (foldedProp ?? foldOwn);
  const [move, setMove] = useState<"" | "drag" | "step" | "fold">("");
  // nothing is written before a change: an effect run twice (StrictMode) would write the first width over the kept one
  const changed = useRef(false);
  const setSize = (n: number | null, how: typeof move) => {
    changed.current = true;
    setMove(how);
    setSizeOwn(n);
    onSizeChange?.(n ?? first);
  };
  const setFolded = (f: boolean) => {
    changed.current = true;
    setMove("fold");
    setFoldOwn(f);
    onFoldedChange?.(f);
  };

  // kept between visits: read before the first paint, written on each change
  useIso(() => {
    if (!storeKey) return;
    try {
      const kept = JSON.parse(localStorage.getItem(storeKey) ?? "null");
      if (typeof kept?.size === "number") setSizeOwn(clamp(kept.size, min, max));
      if (typeof kept?.folded === "boolean") setFoldOwn(kept.folded);
    } catch {
      // no storage (a private window): the first width stands
    }
  }, [storeKey]);
  // the split narrowed (a window, a container): a pane past the new largest size comes back to it
  useIso(() => {
    const el = box.current;
    if (!el) return;
    const read = () => setLength(stacked ? el.clientHeight : el.clientWidth);
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, [stacked]);
  useEffect(() => {
    if (length && size > max) setSize(Math.round(max), "");
  });
  useEffect(() => {
    if (!storeKey || move === "drag" || !changed.current) return;
    try {
      localStorage.setItem(storeKey, JSON.stringify({ size: sizeProp ?? sizeOwn, folded }));
    } catch {
      // no storage: nothing is kept
    }
  }, [storeKey, sizeProp, sizeOwn, folded, move]);

  const dir = useRef(1);
  const down = (e: PointerEvent<HTMLHRElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    const edge = e.currentTarget;
    const rtl = !stacked && getComputedStyle(edge).direction === "rtl";
    dir.current = (side === "start" ? 1 : -1) * (rtl ? -1 : 1);
    const at = (p: { clientX: number; clientY: number }) => (stacked ? p.clientY : p.clientX);
    const x0 = at(e);
    const w0 = folded && fold ? fold.strip : size;
    let isFolded = folded;
    edge.setPointerCapture?.(e.pointerId);
    focusBy(edge);
    setMove("drag");
    const drag = (ev: globalThis.PointerEvent) => {
      const raw = w0 + dir.current * (at(ev) - x0);
      if (fold && !isFolded && raw < fold.at) {
        isFolded = true;
        setFolded(true);
      } else if (fold && isFolded && raw > fold.open) {
        isFolded = false;
        setFolded(false);
        setSize(clamp(raw, min, max), "fold");
      } else if (!isFolded) setSize(clamp(raw, min, max), "drag");
    };
    const up = () => {
      edge.removeEventListener("pointermove", drag);
      setMove("");
    };
    edge.addEventListener("pointermove", drag);
    edge.addEventListener("pointerup", up, { once: true });
    edge.addEventListener("pointercancel", up, { once: true });
  };
  const key = (e: KeyboardEvent<HTMLHRElement>) => {
    if (composing(e)) return;
    const rtl = !stacked && getComputedStyle(e.currentTarget).direction === "rtl";
    const ahead = (side === "start") !== rtl;
    const grow = stacked ? (ahead ? "ArrowDown" : "ArrowUp") : ahead ? "ArrowRight" : "ArrowLeft";
    const shrink = { ArrowRight: "ArrowLeft", ArrowLeft: "ArrowRight", ArrowDown: "ArrowUp", ArrowUp: "ArrowDown" }[
      grow
    ];
    const step = e.shiftKey ? STEP * 4 : STEP;
    if (e.key === "Enter" && fold) setFolded(!folded);
    else if (folded && [grow, "End"].includes(e.key)) setFolded(false);
    else if (folded) return;
    else if (e.key === grow) setSize(clamp(size + step, min, max), "step");
    else if (e.key === shrink) setSize(clamp(size - step, min, max), "step");
    else if (e.key === "Home") setSize(min, "step");
    else if (e.key === "End") setSize(max, "step");
    else return;
    e.preventDefault();
  };
  const width = folded && fold ? fold.strip : size;
  return (
    <div
      data-slot="resizable-split"
      {...rest}
      ref={box}
      data-mu-system="core"
      data-side={side}
      data-orientation={orientation}
      data-folded={folded || undefined}
      data-move={move || undefined}
      style={{ "--mu-split-w": `${width}px`, ...style } as CSSProperties}
      className={cn("mu-split", className)}
    >
      <div className="mu-split-pane" data-folded={folded || undefined}>
        {typeof pane === "function" ? pane(folded) : pane}
      </div>
      <div className="mu-split-edge">
        <hr
          tabIndex={0}
          aria-label={label ?? L.grip}
          aria-orientation={stacked ? "horizontal" : "vertical"}
          aria-valuenow={width}
          aria-valuemin={folded && fold ? fold.strip : min}
          aria-valuemax={Math.round(Math.min(max, 1e5))}
          onPointerDown={down}
          onKeyDown={key}
          onDoubleClick={() => (folded ? setFolded(false) : setSize(null, "fold"))}
        />
        <i className="mu-split-grip" />
        {move === "drag" && <span className="mu-split-chip">{fill(L.width, { n: width })}</span>}
      </div>
      <div className="mu-split-rest">{children}</div>
    </div>
  );
});
