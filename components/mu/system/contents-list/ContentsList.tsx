"use client";
// @mu-release 1.0.0

/* ══ Contents list ═══════════════════════════════════════════
   A long page's headings in order: where you are, and how long each has left to read.

   The one idea: a contents list that also answers "is the rest worth it?". Each heading carries its own length as fine
   ticks, a quarter of a minute each, counted from the words on the page: a long one looks long before you go there.
   The one you are in runs out as you read it, and one behind you has none, which is how you know it without a colour.
   The foot adds up what is left, in words. A screen reader, and the list on a phone, have the words for every heading;
   beside a page they would be "less than a minute" six times over, and the titles would break to make room for it.

   Where you are is read off one line across the page. It stands at the top when the page does and at the foot when the
   page is at its end, and travels between the two as you scroll, so the first heading and the last each get their turn
   and the last minute really reaches nothing. What the line passes as you scroll is read. What you jump over, by a
   press here or a leap past a whole window, is not: it keeps its time.

   A press goes to the heading and gives it the focus, so Tab and a screen reader go on from there. On a phone the list
   is one line at the top of the page, and opens from below.

   Built on the core: Link, Key, Sheet, Icon, the input rules, the formats. It asks nothing of the page but ids on its
   headings. */

import "../core/tokens.css";
import "./contents-list.css";
import {
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { Cut } from "../core/cut";
import { formatNumber } from "../core/format";
import { Icon } from "../core/icon/Icon";
import { ChevronDown } from "../core/icon/icons";
import { focusBy } from "../core/input";
import { Key } from "../core/key/Key";
import { fill, type SomeOf, useWords } from "../core/language";
import { Link } from "../core/link/Link";
import { useLocale } from "../core/locale";
import { stillAt } from "../core/motion";
import { ScrollArea, useRoom } from "../core/scroll-area/ScrollArea";
import { Sheet } from "../core/sheet/Sheet";
import { Unseen } from "../core/unseen";
import { secondsToRead } from "./reading";

export type ContentsItem = {
  /** The heading's own id on the page. */
  id: string;
  /** Its words. */
  title: string;
  /** 1, or 2 for one that stands under the last 1. */
  level?: 1 | 2;
  /** How long it takes, in seconds, when words can't say: a film, a drawing. Left out, its words are counted. */
  seconds?: number;
};

export type ContentsListLabels = {
  /** What it is, over the list and to a screen reader. */
  name: string;
  /** The foot's line: {time} is "4 min". */
  left: string;
  /** A heading with under a minute in it. */
  short: string;
  /** The foot with under a minute to go. */
  shortLeft: string;
  /** The foot once every heading is behind you. */
  done: string;
  /** In a heading's time once it is behind you. */
  read: string;
  /** Where you are, on a phone: {n} of {total}. */
  spot: string;
};
export const CONTENTS_LIST_LABELS: ContentsListLabels = {
  name: "On this page",
  left: "{time} left",
  short: "less than a minute",
  shortLeft: "Less than a minute left",
  done: "You've read all of it",
  read: "read",
  spot: "{n} of {total}",
};

export type ContentsListProps = Omit<ComponentProps<"nav">, "children"> & {
  /** The page's headings, in its order. */
  items: ContentsItem[];
  /** The box that holds the page's words, when it is not the headings' own parent. */
  page?: RefObject<HTMLElement | null>;
  /** The heading being read, when you hold it (its id). Left out, it is read off the page as it scrolls. */
  value?: string;
  /** The heading being read has changed: its id. */
  onValueChange?: (id: string) => void;
  /** One line that opens the list from below. Left out, it folds where it stands over the words, not beside them. */
  folded?: boolean;
  /** Its words. */
  labels?: SomeOf<ContentsListLabels>;
};

// a heading rests this far under the top of the page when it is gone to
const AIR = 16;
// this long without a scroll and a jump has landed
const LANDED = 140;

type Counted = Pick<ContentsItem, "id" | "seconds">;
const byId = (id: string) => document.getElementById(id);
/** The box that scrolls a part; the window's own when none does. */
const scrollerOf = (el: Element) => {
  for (let up = el.parentElement; up && up !== document.body; up = up.parentElement)
    if (/auto|scroll/.test(getComputedStyle(up).overflowY)) return up;
  return document.scrollingElement as HTMLElement;
};
/** The minutes a number of seconds is said as: none left, under one, or whole ones. */
const whole = (s: number) => (s < 1 ? 0 : s < 60 ? -1 : Math.round(s / 60));
/** A row's ticks: a quarter of a minute each, or half, or a whole one, so the longest heading draws at most MOST. */
const MOST = 12;
const ticksOf = (all: number[], left: number[]) => {
  const each = [15, 30, 60, 120, 300].find((t) => Math.max(...all) / t <= MOST) ?? 900;
  return left.map((s) => (s < 1 ? 0 : Math.max(1, Math.round(s / each))));
};
/** What stands between each heading and the next, in words, as seconds. */
const timesOf = (items: Counted[], heads: (HTMLElement | null)[], page: Node) =>
  items.map((item, i) => {
    const head = heads[i];
    if (item.seconds !== undefined || !head) return item.seconds ?? 0;
    const words = document.createRange();
    words.setStartAfter(head);
    const next = heads.slice(i + 1).find(Boolean);
    if (next) words.setEndBefore(next);
    else words.setEnd(page, page.childNodes.length);
    return secondsToRead(words.toString());
  });

/** A long page's headings: where you are, and how long each has left to read. */
export function ContentsList({
  items,
  page,
  value,
  onValueChange,
  folded,
  labels,
  className,
  ref,
  ...rest
}: ContentsListProps) {
  const L = useWords("contents-list", CONTENTS_LIST_LABELS, labels);
  const at = useLocale();
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);

  // a list longer than the page's own window scrolls by itself
  useRoom(root, (el, tall) => el.style.setProperty("--mu-contents-list-room", `${tall}px`));
  const [over, setOver] = useState(false);

  // where the reader is, and the seconds each heading has left; drawn again only when a word of it would change
  const [spot, setSpot] = useState({
    now: 0,
    left: items.map((i) => i.seconds),
    all: items.map((i) => i.seconds ?? 0),
  });
  const held = value === undefined ? -1 : items.findIndex((i) => i.id === value);
  const now = Math.min(held < 0 ? spot.now : held, items.length - 1);
  const line = useRef<HTMLButtonElement>(null);
  const go = useRef<(i: number) => void>(undefined);
  const told = useRef(onValueChange);
  useEffect(() => {
    told.current = onValueChange;
  });
  // a new list is told by its ids and its seconds, not by a new array
  const key = JSON.stringify(items.map(({ id, seconds }) => ({ id, seconds })));

  useLayoutEffect(() => {
    const items: Counted[] = JSON.parse(key);
    const heads = items.map((i) => byId(i.id));
    const first = heads.find(Boolean);
    if (!first) return;
    const span = document.createRange();
    span.setStartBefore(first);
    span.setEndAfter(heads.findLast(Boolean) ?? first);
    const box = page?.current ?? (span.commonAncestorContainer as HTMLElement);
    const scroller = scrollerOf(first);
    const own = scroller === document.scrollingElement;
    const on = own ? window : scroller;

    let times = timesOf(items, heads, box);
    // how much of each is read, 0 to 1
    const far = items.map(() => 0);
    let was = scroller.scrollTop;
    // the heading a press went to: it is the one being read until the reader moves on, however short it is
    let pressed = -1;
    // on the way there, and no hand on the page since
    let led = false;
    let landing: ReturnType<typeof setTimeout> | undefined;
    let stay: ReturnType<typeof setTimeout> | undefined;
    let last = "";

    const top = () => (own ? 0 : scroller.getBoundingClientRect().top);
    // the line: which heading it stands in, and how far down that one
    const read = () => {
      const max = scroller.scrollHeight - scroller.clientHeight;
      const line = top() + (max > 1 ? Math.min(1, Math.max(0, scroller.scrollTop / max)) : 0) * scroller.clientHeight;
      const tops = heads.map((h) => h?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY);
      let i = 0;
      tops.forEach((t, k) => {
        if (t <= line + 1) i = k;
      });
      const from = tops[i] ?? 0;
      const end = tops.slice(i + 1).find(Number.isFinite) ?? box.getBoundingClientRect().bottom;
      const done = max > 1 && scroller.scrollTop >= max - 1;
      return { i, part: done ? 1 : Math.min(1, Math.max(0, (line - from) / (end - from || 1))) };
    };
    const draw = (i: number) => {
      const left = times.map((s, k) => s * (1 - (far[k] ?? 0)));
      // nothing is drawn between two minutes, or between two ticks
      const next = `${i} ${left.concat(left.reduce((a, b) => a + b, 0)).map(whole)} ${ticksOf(times, left)}`;
      if (next === last) return;
      const moved = last && !last.startsWith(`${i} `);
      last = next;
      setSpot({ now: i, left, all: times });
      if (moved) told.current?.(items[i]?.id ?? "");
    };
    const pass = () => {
      const y = scroller.scrollTop;
      const by = y - was;
      was = y;
      if (landing) {
        clearTimeout(landing);
        landing = setTimeout(land, LANDED);
        return;
      }
      if (!by) return;
      clearTimeout(stay);
      const { i, part } = read();
      if (pressed >= 0) {
        // still in the one gone to, or stepping back over the short one the line had already left
        if (by < 0 && i > pressed) return;
        for (let k = pressed; k < i; k++) far[k] = 1;
        pressed = -1;
      } else if (Math.abs(by) < scroller.clientHeight) {
        const from = Number.parseInt(last, 10);
        for (let k = from; k < i; k++) far[k] = 1;
      } else {
        draw(i);
        return sit(i);
      }
      far[i] = Math.max(far[i] ?? 0, part);
      draw(i);
    };
    const land = () => {
      landing = undefined;
      led = false;
      if (pressed >= 0) sit(pressed);
    };
    // gone straight to the page's end there is nothing left to scroll: its last part is read once it has been in sight
    // for as long as it takes
    const sit = (i: number) => {
      clearTimeout(stay);
      if (scroller.scrollTop < scroller.scrollHeight - scroller.clientHeight - 1) return;
      stay = setTimeout(
        () => {
          far[i] = 1;
          draw(i);
        },
        (times[i] ?? 0) * 1000,
      );
    };

    const send = (head: HTMLElement) => {
      // the phone's line lies over the page it stands in; hidden, it is 0
      const bar = scroller.contains(line.current) ? (line.current?.offsetHeight ?? 0) : 0;
      const air = Math.max(Number.parseFloat(getComputedStyle(head).scrollMarginTop) || 0, bar + AIR);
      clearTimeout(landing);
      landing = setTimeout(land, LANDED);
      scroller.scrollTo({
        top: scroller.scrollTop + head.getBoundingClientRect().top - top() - air,
        behavior: stillAt(root.current) ? "instant" : "smooth",
      });
    };
    go.current = (i) => {
      const head = heads[i];
      if (!head) return;
      pressed = i;
      led = true;
      draw(i);
      send(head);
      // a heading takes the focus only while it was sent there
      if (!head.hasAttribute("tabindex")) {
        head.tabIndex = -1;
        head.addEventListener("blur", () => head.removeAttribute("tabindex"), { once: true });
      }
      focusBy(head);
    };

    // a page opened part of the way down was read to there, unless its address named the place
    const start = read();
    if (!items.some((i) => `#${i.id}` === decodeURIComponent(location.hash))) {
      far.fill(1, 0, start.i);
      far[start.i] = start.part;
    }
    draw(start.i);

    let frame = 0;
    const scrolled = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(pass);
    };
    // the page grew, was written in, or was laid out again: its words are counted once more
    let count: ReturnType<typeof setTimeout>;
    const beside = () => {
      const [a, b] = [root.current?.getBoundingClientRect(), first.getBoundingClientRect()];
      if (a) setOver(a.left < b.right - 1 && a.right > b.left + 1);
    };
    beside();
    const sized = new ResizeObserver(() => {
      beside();
      // laid out again on the way to a heading (a font or a picture came in): sent on to where it stands now,
      // unless the reader's own hand has moved the page since
      const to = led && heads[pressed];
      if (to) send(to);
      clearTimeout(count);
      count = setTimeout(() => {
        times = timesOf(items, heads, box);
        draw(pressed < 0 ? read().i : pressed);
      }, LANDED);
    });
    const mine = () => {
      led = false;
    };
    on.addEventListener("scroll", scrolled, { passive: true });
    on.addEventListener("wheel", mine, { passive: true });
    on.addEventListener("touchmove", mine, { passive: true });
    sized.observe(box);
    if (root.current) sized.observe(root.current);
    return () => {
      on.removeEventListener("scroll", scrolled);
      on.removeEventListener("wheel", mine);
      on.removeEventListener("touchmove", mine);
      sized.disconnect();
      cancelAnimationFrame(frame);
      clearTimeout(landing);
      clearTimeout(stay);
      clearTimeout(count);
    };
  }, [key, page]);

  // a list longer than its window keeps the one being read in sight, and moves nothing but itself
  const room = useRef<HTMLDivElement>(null);
  const rows = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const box = room.current;
    const row = rows.current?.children[now];
    if (!box || !row || box.scrollHeight <= box.clientHeight) return;
    const [r, b] = [row.getBoundingClientRect(), box.getBoundingClientRect()];
    const by = r.top < b.top ? r.top - b.top : r.bottom > b.bottom ? r.bottom - b.bottom : 0;
    if (by) box.scrollBy({ top: by + Math.sign(by) * r.height, behavior: stillAt(box) ? "instant" : "smooth" });
  }, [now]);

  const minutes = (s: number) =>
    whole(s) < 0 ? "" : formatNumber(whole(s), { style: "unit", unit: "minute", unitDisplay: "short" }, at);
  const leftOf = (i: number) => (held >= 0 && i < held ? 0 : (spot.left[i] ?? items[i]?.seconds));
  // unknown until the page is counted: then nothing is said, and nothing is guessed
  const known = items.every((_, i) => leftOf(i) !== undefined);
  const total = items.reduce((sum, _, i) => sum + (leftOf(i) ?? 0), 0);
  const foot = !known ? "" : total < 1 ? L.done : total < 60 ? L.shortLeft : fill(L.left, { time: minutes(total) });

  const spotted = fill(L.spot, { n: formatNumber(now + 1, {}, at), total: formatNumber(items.length, {}, at) });

  const [open, setOpen] = useState(false);
  const ticks = ticksOf(
    spot.all,
    items.map((_, i) => leftOf(i) ?? 0),
  );
  const full = ticksOf(spot.all, spot.all);
  // gone to once the sheet is off the page, so the focus it hands back doesn't take it from the heading
  const then = useRef(-1);
  const press = (i: number) => (e: MouseEvent) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // a new tab is the browser's
    e.preventDefault();
    if (!open) return go.current?.(i);
    then.current = i;
    setOpen(false);
  };
  const timeOf = (s: number) => (s < 1 ? L.read : minutes(s) || L.short);
  const list = (inSheet: boolean) => (
    <ol className="mu-contents-list-rows" ref={inSheet ? undefined : rows}>
      {items.map((item, i) => {
        const s = leftOf(i);
        const read = s !== undefined && s < 1 && i !== now;
        return (
          <li key={item.id} data-level={item.level ?? 1}>
            <Link
              variant="quiet"
              href={`#${item.id}`}
              className="mu-contents-list-row"
              aria-current={i === now ? "location" : undefined}
              data-read={read || undefined}
              onClick={press(i)}
            >
              <span className="mu-contents-list-title">
                <span dir="auto">{item.title}</span>
                {s === undefined ? null : <Unseen>{`, ${timeOf(s)}`}</Unseen>}
              </span>
              {s === undefined ? null : inSheet ? (
                <span aria-hidden="true" className="mu-contents-list-time">
                  {timeOf(s)}
                </span>
              ) : (
                !read && (
                  <span
                    aria-hidden="true"
                    className="mu-contents-list-ticks"
                    style={{ "--all": i === now ? full[i] : ticks[i], "--left": ticks[i] } as CSSProperties}
                  />
                )
              )}
            </Link>
          </li>
        );
      })}
    </ol>
  );
  const here = items[now];
  if (!here) return null;
  return (
    <nav
      data-slot="contents-list"
      aria-label={L.name}
      {...rest}
      ref={root}
      data-mu-system
      data-folded={(folded ?? over) || undefined}
      className={cn("mu-contents-list", className)}
    >
      <div className="mu-contents-list-full">
        <p className="mu-contents-list-name" aria-hidden="true">
          {L.name}
        </p>
        <ScrollArea className="mu-contents-list-room" stop={false} viewRef={room}>
          {list(false)}
        </ScrollArea>
        <p className="mu-contents-list-foot">{foot}</p>
      </div>
      <Key
        ref={line}
        intent="ghost"
        fill
        icon={<i className="mu-contents-list-mark" />}
        className="mu-contents-list-line"
        aria-haspopup="dialog"
        aria-expanded={open}
        count={`${spotted}${total < 60 ? "" : ` · ${foot}`}`}
        iconEnd={<Icon icon={ChevronDown} size={14} />}
        onClick={() => setOpen(true)}
      >
        {/* a long one gives way in its middle; a short one always fits */}
        {here.title.length > 16 ? <Cut dir="auto">{here.title}</Cut> : here.title}
      </Key>
      <Sheet
        side="bottom"
        open={open}
        onOpenChange={setOpen}
        onOpenChangeComplete={(o) => {
          if (o || then.current < 0) return;
          go.current?.(then.current);
          then.current = -1;
        }}
        title={L.name}
        description={foot}
        className="mu-contents-list-sheet"
      >
        {list(true)}
      </Sheet>
    </nav>
  );
}
