"use client";
// @mu-release 1.0.0

/* ══ Tab bar ═════════════════════════════════════════════════
   A phone's way round an app: three to five places at the foot of the
   screen, each a glyph over its name, the one you are in marked.

   Calm, one look: a bar on the frame with a hairline above it
   (--mu-well-rim, as the rail's edge), its places sharing its width.
   Each place is the core key, ghost, turned on its side: a 20 glyph over
   its name in 12/16 at 500, 2 apart, the whole place a finger's 44 and
   more (a place is the pill, the gap and the name's line, 4 in above and
   below: 54; the bar 4 more above and the safe area, or 4, below). The
   place you are in carries the key's own "on" wash, but on a pill round
   its glyph (28 × 52: the 28 step tall, a finger's 44 and 8 wide, a full
   round), not the whole place, so the bar reads as a row of names with
   one lit; its glyph and name step from ink-2 to ink. A place with an
   href is a link and the current one is the page (`aria-current="page"`);
   a place without one is a key, and the current one is just current.
   Hover (a pointer, at a desk) washes the same pill at the key's hover.
   Nothing travels between places: the wash fades in on the new one, as
   the core's rows do.

   A count is the core badge on the glyph's top end corner, cut out of the
   bar by 2 (--mu-tab-bar-under, the frame by default); `tone: "ask"` is
   the badge's solid amber (something waits on you), and `dot` its 8 dot.

   Its foot keeps clear of the home indicator: the bar pads its bottom by
   env(safe-area-inset-bottom), or 4 where there is none, and its sides by
   the safe area's too. `docked` fixes it to the window's foot; otherwise
   it sits where you place it. Docked, the page reads its height as
   --mu-tab-bar-h (on :root while a docked bar is shown, marked there by
   the mu-tab-bar-docked class, never by a :root:has(), which costs a big
   page a style pass on every change), so the page's own foot pads by it and
   nothing hides under the bar. Five places at
   most: a sixth and on are left out (and said while you build). */

import "../core/tokens.css";
import "./tab-bar.css";
import {
  type ComponentProps,
  type CSSProperties,
  Fragment,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { Badge } from "../core/badge/Badge";
import { Key } from "../core/key/Key";
import { useWords } from "../core/language";
import type { Pressable } from "../core/states";

/** A place: off with its reason (`disabled`, `reason`) when a person may not open it; it stays in the bar,
 * reachable, and says why. */
export type TabBarItem = Pressable & {
  /** Its id: what `current` names. */
  id: string;
  /** Its name, under the glyph. */
  label: string;
  /** A shorter name for a phone's bar (under 600, the narrow fold), where a language's word for the place runs long; the full
   * `label` stays its name for a screen reader and in its tip. Left out, the label shows at every width. */
  short?: string;
  /** Its 20 glyph (an Icon). */
  icon: ReactNode;
  /** Where it goes. Left out, it is a key that calls onCurrentChange. */
  href?: string;
  /** A count on its glyph (unread, waiting); 0 shows nothing. */
  count?: number;
  /** "ask": the count is something waiting on you (solid amber). */
  tone?: "neutral" | "ask";
  /** A dot in place of a count: something new there. */
  dot?: boolean;
  /** What a screen reader hears for the count ("3 unread"); left out, the figure. */
  countLabel?: string;
  /** "ask": the dot is something waiting on you (amber); left out, the dot stays neutral. */
  dotTone?: "neutral" | "ask";
  /** What a screen reader hears for the dot ("Needs you"); left out, the labels' dot word. */
  dotLabel?: string;
  /** It opens a layer over the page in place of going somewhere (More's menu, an inbox's sheet): given the place's
   * key, return the layer with that key as its trigger. onCurrentChange is not called: the page is still the page. */
  opens?: (key: ReactElement) => ReactNode;
};

export type TabBarLabels = {
  /** The bar's name. */
  nav: string;
  /** A dot's name. */
  dot: string;
};
const LABELS: TabBarLabels = { nav: "Sections", dot: "New" };

// a bundler's build flag (Next.js, Vite and webpack write process.env.NODE_ENV in, as text): a sixth place is said
// only while you build
declare const process: { env: { NODE_ENV?: string } };
/** The most places a bar holds: a phone's width has room for five names. */
export const TAB_BAR_MOST = 5;
// the docked bars shown: while one is, the root carries the mu-tab-bar-docked class and so --mu-tab-bar-h
let docks = 0;

export type TabBarProps = Omit<ComponentProps<"nav">, "ref" | "children"> & {
  /** The places, three to five; a sixth and on are left out. */
  items: readonly TabBarItem[];
  /** The place you are in (controlled, with onCurrentChange). */
  current?: string;
  /** The place you are in at first (uncontrolled). */
  defaultCurrent?: string;
  /** A place pressed (a link's own navigation still runs). */
  onCurrentChange?: (id: string) => void;
  /** Your router's link for a place with an href: given the item, return the element (the core key's `render`). */
  renderLink?: (item: TabBarItem) => ReactElement;
  /** Fixed to the window's foot, over the page; its height is --mu-tab-bar-h on :root, for the page's foot to pad by. */
  docked?: boolean;
  /** Opt-in: on a phone's bar (under 600) the places and their names drop their 2 + 2 inline padding, so a
   * five-place bar's longest names ("Schedules") fit at 320 in each place's equal share. */
  fit?: boolean;
  labels?: Partial<TabBarLabels>;
};

export const TabBar = forwardRef<HTMLElement, TabBarProps>(function TabBar(
  {
    items,
    current,
    defaultCurrent,
    onCurrentChange,
    renderLink,
    docked,
    fit,
    labels: given,
    className,
    style,
    ...rest
  },
  ref,
) {
  const L = useWords("tab-bar", LABELS, given);
  const past = items.length > TAB_BAR_MOST;
  useEffect(() => {
    if (!past) return;
    try {
      if (process.env.NODE_ENV !== "production")
        console.warn(`TabBar: ${TAB_BAR_MOST} places at most; the rest are left out`);
    } catch {
      // no bundler wrote the flag in (no process): nothing is said
    }
  }, [past]);
  useLayoutEffect(() => {
    if (!docked) return;
    const root = document.documentElement;
    docks++;
    root.classList.add("mu-tab-bar-docked");
    return () => {
      docks--;
      if (!docks) root.classList.remove("mu-tab-bar-docked");
    };
  }, [docked]);
  const [own, setOwn] = useState(defaultCurrent);
  const at = current ?? own;
  const go = (id: string) => {
    if (current === undefined) setOwn(id);
    onCurrentChange?.(id);
  };
  return (
    <nav
      aria-label={L.nav}
      {...rest}
      data-slot="tab-bar"
      ref={ref}
      data-mu-system
      data-docked={docked || undefined}
      data-fit={fit || undefined}
      // the bar measures its own width (a container) only when a width changes it: fit, or a short name
      data-narrow={fit || items.some((t) => t.short) || undefined}
      // the places share the bar in whole pixels: the sheet reads how many there are
      style={{ ...style, "--mu-tab-bar-n": Math.max(1, Math.min(items.length, TAB_BAR_MOST)) } as CSSProperties}
      className={cn("mu-tab-bar", className)}
    >
      {items.slice(0, TAB_BAR_MOST).map((item) => {
        const here = item.id === at;
        const glyph = (
          <span key="glyph" className="mu-tab-bar-glyph">
            {item.icon}
            {item.dot ? (
              <Badge cut tone={item.dotTone} label={item.dotLabel ?? L.dot} className="mu-tab-bar-badge" />
            ) : item.count ? (
              <Badge cut count={item.count} tone={item.tone} label={item.countLabel} className="mu-tab-bar-badge" />
            ) : null}
          </span>
        );
        // a link to the place you are in is the page; a key for it is only the current one
        const shared = {
          intent: "ghost",
          size: 40,
          icon: glyph,
          // which place a press goes to, for an app that fetches its page as a finger or the pointer reaches it
          "data-goes": item.id,
          "aria-current": here ? (item.href != null ? ("page" as const) : ("true" as const)) : undefined,
          className: "mu-tab-bar-key",
          // with a short name shown, the place keeps its full name for a screen reader
          "aria-label": item.short ? item.label : undefined,
          disabled: item.disabled,
          reason: item.reason,
          onClick: () => go(item.id),
        } as const;
        const name = (
          <span key="name" className="mu-tab-bar-name">
            {item.short ? (
              <>
                <span className="mu-tab-bar-full">{item.label}</span>
                <span className="mu-tab-bar-short">{item.short}</span>
              </>
            ) : (
              item.label
            )}
          </span>
        );
        if (item.opens && !item.disabled)
          return (
            <Fragment key={item.id}>
              {item.opens(
                <Key {...shared} onClick={undefined}>
                  {name}
                </Key>,
              )}
            </Fragment>
          );
        // an off place says why on a rest, a focus or a tap: the core key shows its reason in the core tooltip
        return item.href != null && renderLink && !item.disabled ? (
          <Key key={item.id} {...shared} render={renderLink(item)}>
            {name}
          </Key>
        ) : item.href != null ? (
          <Key key={item.id} {...shared} href={item.href}>
            {name}
          </Key>
        ) : (
          <Key key={item.id} {...shared}>
            {name}
          </Key>
        );
      })}
    </nav>
  );
});
