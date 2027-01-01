"use client";
// @mu-release 1.0.0

/* ══ Tabs ══════════════════════════════════════════════════
   Views of one page under an underline. Page tabs are 40 tall, 14/20 at
   500, 24 apart; panel tabs (`variant="panel"`, in a card's head) 32,
   13/18, 16 apart. The current tab is ink with a 2px ink line on the
   list's hairline; the others ink-3, ink-2 under a pointer. One line
   travels between tabs on spring.glide, placed without travel on first
   show. A count after the words is 12 tabular. Keys: one stop, the
   arrows move, Enter or Space picks; focus rings the words. An off tab
   is at 0.45 and says why in its tip. The panel slides ±100% toward the
   new tab's side over --mu-morph; under reduced motion the line and the
   panel change at once. To a finger, page tabs scroll sideways with a
   32 fade, and panel tabs of three or fewer become a 36 segmented
   control. On Base UI Tabs: `value` / `defaultValue` / `onValueChange`.

   <Tabs defaultValue="runs"><TabList label="Agent"><Tab value="runs" count={12}>Runs</Tab>…</TabList>
   <TabPanels><TabPanel value="runs">…</TabPanel>…</TabPanels></Tabs> */

import "../tokens.css";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Tabs as Base } from "@base-ui/react/tabs";
import {
  Children,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  forwardRef,
  isValidElement,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/utils";
import { composing } from "../input";
import { type SomeOf, useWords } from "../language";
import { stillAt } from "../motion";
import { REORDER_MOVED, type ReorderHandle, useReorder } from "../reorder";
import { ScrollArea } from "../scroll-area/ScrollArea";
import { onRestyle, SegmentedThumb, snapShares } from "../segmented/Segmented";
// last, so its zero-weight rules follow the parts it dresses
import "./tabs.css";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
/* an input method's keys belong to its composition: Base UI's own key handlers never see them */
const quiet = (e: KeyboardEvent) => {
  if (composing(e)) e.stopPropagation();
};

const Variant = createContext<"page" | "panel">("page");
/* a movable list hands each tab its grip */
const Move = createContext<((value: string) => ReorderHandle) | null>(null);

/** The words the tabs say on their own: what a tab's dot says, and what is said after a tab moves ({name}, {at},
 *  {count}). Pass your own through `dotLabel` and `movedLabel`. */
export type TabsLabels = { dot: string; moved: string };
export const TAB_LABELS: TabsLabels = { dot: "Your turn", moved: REORDER_MOVED };

/* a tab's name, as said after it moves: its words alone, never its count or its dot */
const tabName = (tab: HTMLElement | undefined, v: string) =>
  tab?.querySelector(".mu-tab-words")?.textContent?.trim() || v;
const tabOf = (b: HTMLElement, v: string) => [
  ...b.querySelectorAll<HTMLElement>(`:scope > [data-tab="${CSS.escape(v)}"]`),
];

/* the reorder, only where the tabs move: plain tabs never run it */
function Movable({
  frame,
  values,
  onReorder,
  movedLabel,
  children,
}: {
  frame: { current: HTMLElement | null };
  values: string[];
  onReorder: (values: string[]) => void;
  movedLabel?: string;
  children: ReactNode;
}) {
  const move = useReorder(frame, {
    axis: "x",
    order: values,
    onReorder,
    cells: tabOf,
    name: (v) => (frame.current ? tabName(tabOf(frame.current, v)[0], v) : v),
    moved: movedLabel ?? TAB_LABELS.moved,
  });
  return <Move.Provider value={move.handle}>{children}</Move.Provider>;
}

export type TabsProps = Omit<ComponentPropsWithoutRef<"div">, "defaultValue" | "onChange" | "dir"> & {
  /** The current tab (controlled, with onValueChange). */
  value?: string;
  /** The tab shown first (uncontrolled); the first without one. */
  defaultValue?: string;
  /** Every pick, as it is made. */
  onValueChange?: (value: string) => void;
  /** page: 40, under a page's title; panel: 32, in a card's or panel's head. */
  variant?: "page" | "panel";
};

export const Tabs = forwardRef<HTMLDivElement, TabsProps>(function Tabs(
  { value, defaultValue, onValueChange, variant = "page", className, ...rest },
  ref,
) {
  const box = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => box.current as HTMLDivElement);
  // under dir="rtl" the arrows mirror: Base UI takes the side from its DirectionProvider, so it is told the page's
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr");
  useIso(() => setDir(box.current && getComputedStyle(box.current).direction === "rtl" ? "rtl" : "ltr"));
  return (
    <Variant.Provider value={variant}>
      <DirectionProvider direction={dir}>
        <Base.Root
          data-slot="tabs"
          {...(rest as object)}
          ref={box}
          data-mu-system="core"
          data-variant={variant}
          value={value}
          defaultValue={defaultValue}
          onValueChange={onValueChange ? (v: unknown) => onValueChange(v as string) : undefined}
          className={cn("mu-tabs", className)}
        />
      </DirectionProvider>
    </Variant.Provider>
  );
});

export type TabListProps = ComponentPropsWithoutRef<"div"> & {
  /** What the tabs choose between, for a screen reader. */
  label?: string;
  /** The tabs move (saved views in your own order): dragged, or Alt and ← → on one; this gets their values in the
   *  new order, and the host draws them so. */
  onReorder?: (values: string[]) => void;
  /** Said after a tab moves: {name}, {at}, {count}. Wins over `labels.moved`. */
  movedLabel?: string;
  /** The tabs' own words (`TAB_LABELS`). */
  labels?: SomeOf<TabsLabels>;
  /** What sits after the tabs, outside the tablist (which holds tabs only) and on its hairline: the core TabMenu's
   *  ⋯ key for the active tab, a key that adds a view. It scrolls with page tabs. */
  end?: ReactNode;
};

export const TabList = forwardRef<HTMLDivElement, TabListProps>(function TabList(
  { label, onReorder, movedLabel, labels, end, className, children, ...rest },
  ref,
) {
  const L = useWords("core-tabs", TAB_LABELS, labels);
  const variant = useContext(Variant);
  const values = Children.toArray(children).flatMap((c) =>
    isValidElement<{ value?: unknown }>(c) && typeof c.props.value === "string" ? [c.props.value] : [],
  );
  const few = variant === "panel" && Children.count(children) <= 3;
  // three panel tabs that run out of room (a 320 phone) drop their icons and size to their words: tight; their
  // shares of a finger's track snap to whole pixels
  // one steady ref: a new callback each draw would leave the list unset while the reorder's own effects run
  const own = useRef<HTMLDivElement | null>(null);
  useImperativeHandle(ref, () => own.current as HTMLDivElement);
  useIso(() => {
    const el = own.current;
    if (!el || !few) return;
    const fit = () => {
      const tabs = [...el.querySelectorAll<HTMLElement>(":scope > .mu-tab")];
      for (const t of tabs) t.style.removeProperty("flex");
      el.removeAttribute("data-tight");
      if (el.scrollWidth > el.clientWidth + 1) el.setAttribute("data-tight", "");
      snapShares(tabs);
    };
    fit();
    // the list, and each tab: words that grow after the shares are set (a font that arrives late, a count that
    // changes) push their tab past its share, which the list's own size never shows
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    for (const t of el.querySelectorAll(":scope > .mu-tab")) ro.observe(t);
    const stop = onRestyle(fit);
    return () => {
      ro.disconnect();
      stop();
    };
  }, [few]);
  // a restyle (a root attribute, a stylesheet, a web font landing) refits and draws the list again at once, so Base UI
  // measures the line and the thumb again without waiting for the frame its own ResizeObserver needs
  const [, redraw] = useReducer((n: number) => n + 1, 0);
  // a moved tab carries its line and thumb with it: measured again once the new order is drawn
  const order = values.join("\u0000");
  const reorders = onReorder !== undefined;
  // a new order (never empty while there are tabs to measure) draws the list again
  useEffect(() => {
    if (reorders && order) redraw();
  }, [order, reorders]);
  useEffect(() => onRestyle(() => flushSync(redraw)), []);

  // a tab picked by a press, a key or a host comes into the strip's view clear of its fade, on the strip's own scroll
  // and never the page's (at once on the first draw and with reduced motion)
  useIso(() => {
    const el = own.current;
    const view = el?.closest<HTMLElement>(".mu-scroll-view");
    if (!el || !view) return;
    let now = true;
    const show = () => {
      const tab = el.querySelector('[aria-selected="true"]');
      if (!tab) return;
      const v = view.getBoundingClientRect();
      const t = tab.getBoundingClientRect();
      const room = Math.min(
        parseFloat(getComputedStyle(view).getPropertyValue("--mu-scroll-fade-end")) || 0,
        v.width / 4,
      );
      // and the core TabMenu's ⋯ past its end, in the gap
      const past = tab.hasAttribute("data-menu") ? parseFloat(getComputedStyle(el).columnGap) || 0 : 0;
      const by = Math.min(0, t.left - v.left - room) || Math.max(0, t.right + past - v.right + room);
      if (by) view.scrollBy({ left: by, behavior: now || stillAt(view) ? "instant" : "smooth" });
      now = false;
    };
    show();
    const watch = new MutationObserver(show);
    watch.observe(el, { subtree: true, attributeFilter: ["aria-selected", "data-menu"] });
    return () => watch.disconnect();
  }, []);
  const list = (
    <Base.List
      data-slot="tab-list"
      {...(rest as object)}
      ref={own}
      activateOnFocus={false}
      onKeyDownCapture={quiet}
      aria-label={label}
      data-few={few || undefined}
      className={cn("mu-tab-list", className)}
    >
      <Base.Indicator className="mu-tab-line">
        <SegmentedThumb className="mu-tab-thumb" />
      </Base.Indicator>
      {onReorder ? (
        <Movable frame={own} values={values} onReorder={onReorder} movedLabel={movedLabel ?? L.moved}>
          {children}
        </Movable>
      ) : (
        children
      )}
    </Base.List>
  );
  // with an end, the list and it share a strip (the end outside the tablist); page tabs scroll sideways where they
  // run out of room, a 32 fade at the end
  const body = end ? (
    <div className="mu-tab-strip">
      {list}
      {end}
    </div>
  ) : (
    list
  );
  return variant === "page" ? (
    <ScrollArea orientation="horizontal" className="mu-tab-scroll">
      {body}
    </ScrollArea>
  ) : (
    body
  );
});

export type TabProps = Omit<ComponentPropsWithoutRef<"button">, "value"> & {
  value: string;
  /** A count after the words (12 tabular): a number, or +14 −6 as data. */
  count?: ReactNode;
  /** An icon before the words. */
  icon?: ReactNode;
  /** Why it can't be opened now (with `disabled`): said in its tip. */
  reason?: string;
  /** Something in it waits on you: an 8 dot after the words (ink, or `ask` amber, `fail` cherry, `info` sky) that
   *  rings once as it comes, said with the tab ("your turn"). It sits out of the flow; `false` draws nothing. */
  dot?: boolean | "ask" | "fail" | "info";
  /** What the dot says to a screen reader. Wins over `labels.dot`. */
  dotLabel?: string;
  /** The tabs' own words (`TAB_LABELS`). */
  labels?: SomeOf<TabsLabels>;
};

/* the dot's tone: needs you is the mark's amber (a dot, never words), failed cherry, a note sky */
const DOT_TONE = { ask: "ask-mark", fail: "cherry", info: "sky" } as const;

export const Tab = forwardRef<HTMLButtonElement, TabProps>(function Tab(
  {
    value,
    count,
    icon,
    reason,
    dot,
    dotLabel,
    labels,
    disabled,
    children,
    className,
    onKeyDown,
    onPointerDown,
    onClickCapture,
    ...rest
  },
  ref,
) {
  const L = useWords("core-tabs", TAB_LABELS, labels);
  const grip = useContext(Move)?.(value) ?? {};
  // its reason (off) or what its dot says: a hidden line in the tab its aria-describedby points at (Safari reads it)
  const line = useId();
  const said = disabled ? reason : dot ? (dotLabel ?? L.dot) : undefined;
  return (
    <Base.Tab
      data-slot="tab"
      data-tab={value}
      {...(rest as object)}
      aria-keyshortcuts={grip["aria-keyshortcuts"] ?? rest["aria-keyshortcuts"]}
      data-reorder={grip["data-reorder"]}
      // your handlers run first; the reorder's after, unless yours took the event (preventDefault)
      onKeyDown={(e: KeyboardEvent<HTMLButtonElement>) => {
        onKeyDown?.(e);
        if (!e.defaultPrevented) grip.onKeyDown?.(e);
      }}
      onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
        onPointerDown?.(e);
        if (!e.defaultPrevented) grip.onPointerDown?.(e);
      }}
      onClickCapture={(e: MouseEvent<HTMLButtonElement>) => {
        grip.onClickCapture?.(e);
        onClickCapture?.(e);
      }}
      ref={ref}
      value={value}
      disabled={disabled}
      aria-describedby={
        [rest["aria-describedby"], said && line, grip["aria-describedby"]].filter(Boolean).join(" ") || undefined
      }
      title={disabled ? reason : undefined}
      className={cn("mu-tab", className)}
    >
      <span className="mu-tab-face">
        <span className="mu-tab-words">
          {icon}
          {children}
        </span>
        {count != null && <span className="mu-tab-count">{count}</span>}
        {dot != null && (
          <i
            aria-hidden
            className="mu-tab-dot"
            data-off={!dot || undefined}
            style={
              typeof dot === "string" ? ({ "--mu-tab-dot": `var(--mu-${DOT_TONE[dot]})` } as CSSProperties) : undefined
            }
          />
        )}
      </span>
      {said && (
        <span id={line} hidden>
          {said}
        </span>
      )}
    </Base.Tab>
  );
});

/** The panels' frame: they stack in one cell, so the one leaving and the one arriving pass each other. */
export const TabPanels = forwardRef<HTMLDivElement, ComponentPropsWithoutRef<"div">>(function TabPanels(
  { className, ...rest },
  ref,
) {
  return <div data-slot="tab-panels" {...rest} ref={ref} className={cn("mu-tab-panels", className)} />;
});

export type TabPanelProps = Omit<ComponentPropsWithoutRef<"div">, "value"> & { value: string };

export const TabPanel = forwardRef<HTMLDivElement, TabPanelProps>(function TabPanel(
  { value, className, ...rest },
  ref,
) {
  return (
    <Base.Panel
      data-slot="tab-panel"
      {...(rest as object)}
      ref={ref}
      value={value}
      keepMounted
      className={cn("mu-tab-panel", className)}
    />
  );
});
