"use client";
// @mu-release 1.0.0

/* ══ Settle ════════════════════════════════════════════════
   How the parts of a page move when a person changes something, for lists,
   tables, cards and words. A drawn picture has core-glide for the same.

   `useSettle` watches the things that stand in a box. When one of them has
   another place after a change it slides there from where it stood, what is
   new comes in, and a second change turns it from where it is. `Turn`
   holds words that change where they stand, as a page does: the old ones
   go most of the way, then the new ones take over. Several that change at one press go one
   after another down the page, `gap` apart. `Pages` changes one page of a
   shell for another.  `useOpening` lets a picture's marks grow from their foot, once in a visit. `useStays` keeps a sheet
   drawn only while it is wanted on the page until it has left. `useLong`
   says when a wait has lasted. The keys of a heading have core-keys.

   The page has its new words and places at once, so nothing waits for a
   movement, and a screen reader never meets the old ones. Only what is in
   view moves, 15 at the most; the rest is simply there. Only transform and
   opacity are used. With movement off (core-glide) all of it is still. */

import "./tokens.css";
import "./settle.css";
import {
  type ComponentPropsWithoutRef,
  memo,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { along, sendTo, type Trip, trip, useArrive } from "./glide";
import { stillAt } from "./motion";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** The most that move at one change. */
const MOST = 15;
const WORDS = 40; // short words may be more: a page says a lot anew at once, and half of it can't be a cut
const HOLD = "backwards"; // a start is held through its delay
const BOTH = "both";
const SOFT = "linear";
const EVEN = "cubic-bezier(0.42, 0, 0.58, 1)";
const LEAVE = 120; // ms: a page that comes back before it was gone
const [GROW, WAVE] = [520, 220]; // ms: a mark grows, and from the first to the last of them
// one page for another: the old goes down to LEAST in the first third (60 ms), and the new takes over there and comes in
// the rest, so there are never two on one another
const [PAGE, LEAST, CUT] = [180, 0.35, 1 / 3];
const swap = (old: Element, now: Element, seen = 1, delay = 0) => {
  return [
    old.animate(
      { opacity: [seen, LEAST, 0], offset: [0, 1, 1], easing: EVEN },
      { duration: PAGE * CUT, delay, easing: SOFT, fill: BOTH },
    ),
    now.animate(
      { opacity: [0, 0, LEAST, 1], offset: [0, CUT, CUT], easing: EVEN },
      { duration: PAGE, delay, easing: SOFT, fill: HOLD },
    ),
  ] as const;
};
const inkOf = (el: Element) => +getComputedStyle(el).opacity;
const GONE = 240; // ms: a sheet is off the page by then
const RISES = [{ opacity: 0, transform: "translateY(5px)" }, {}];
/** A trip from rest to rest (core-glide's own curve), as an easing. */
export const TRAVEL = `linear(${Array.from({ length: 25 }, (_, i) => {
  const u = i / 24;
  return +(u * u * u * (10 - 15 * u + 6 * u * u)).toFixed(4);
}).join()})`;

/* one thing on its way: how far off its place it is, across and down, and when it set off */
type Way = { run: Animation; x: Trip; y: Trip; delay: number };
/* where it is by now, and how fast: a second change takes it on from there */
const nowOf = ({ run, x, y, delay }: Way) => {
  const sec = Math.max(0, Number(run.currentTime ?? 0) - delay) / 1000;
  along(x, sec);
  along(y, sec);
};
const STEPS = 24;
/** A trip as keyframes: a copy of each is walked along, the ones it is given stay at the start. */
export const framesOf = (x: Trip, y: Trip, long: number) => {
  const [a, b] = [{ ...x }, { ...y }];
  return Array.from({ length: STEPS + 1 }, (_, i) => {
    if (i) {
      along(a, long / STEPS);
      along(b, long / STEPS);
    }
    return { transform: i === STEPS ? "none" : `translate(${a.x.toFixed(2)}px, ${b.x.toFixed(2)}px)` };
  });
};

/* out where it stands, then in at its place, once the others have made way */
const hopOf = (x: Trip, y: Trip) => {
  const there = `translate(${x.x.toFixed(2)}px, ${y.x.toFixed(2)}px)`;
  const transform = [there, there, "none", "none", "none"];
  return { transform, opacity: [1, 0, 0, 0, 1], offset: [0, 0.3, 0.301, 0.5], easing: EVEN };
};
type Place = readonly [x: number, y: number, part: string | null | undefined];

/* the part of the window a thing can be seen through: what scrolls round it, or the window */
const sightOf = (el: Element) => {
  const box = el.closest('[data-slot="scroll-area-view"]')?.getBoundingClientRect();
  return [Math.max(0, box?.top ?? 0), Math.min(innerHeight, box?.bottom ?? innerHeight)] as const;
};
const seen = (el: Element, [top, foot] = sightOf(el)) => {
  const r = el.getBoundingClientRect();
  return r.bottom > top && r.top < foot;
};
/** Where a thing stands on the page, [x, y] in px, whatever moves it or scrolls it: what is measured while things settle
 *  is measured with this, never with its rectangle. */
export const placeOf = (el: HTMLElement) => {
  let [x, y] = [0, 0];
  for (let e: HTMLElement | null = el; e; e = e.offsetParent as HTMLElement | null) {
    x += e.offsetLeft + (e === el ? 0 : e.clientLeft);
    y += e.offsetTop + (e === el ? 0 : e.clientTop);
  }
  return [x, y] as const;
};

export type Settling = {
  /** What moves in the box, as a selector; its own children when left out. */
  items?: string;
  /** It looks only when this is another one than at the last drawing: the rows, the order. Left out, at every one. */
  when?: unknown;
  /** A change that comes with another one of this lands at once: the words a person types in a search. */
  quiet?: unknown;
  /** How long, in ms. */
  long?: number;
  /** How far apart in ms they set off, from the first down. */
  gap?: number;
  /** What is new comes in too; left out, it is simply there. */
  enter?: boolean;
  /** The attribute that says which thing is which, where a move draws it anew (a card in another column). */
  by?: string;
  /** The attribute that says which part of the list a thing is in. In another part it goes out where it stood and comes
   *  in at its new place, and doesn't cross what lies between. */
  hop?: string;
};

/** What stands in `box` slides to its new place when a change gives it one. */
export function useSettle(
  box: RefObject<HTMLElement | null>,
  { items = ":scope > *", when, quiet, long = 340, gap = 0, enter, by, hop }: Settling = {},
) {
  const was = useRef(new Map<unknown, Place>());
  const last = useRef<{ when: unknown; quiet: unknown }>(undefined);
  const runs = useRef(new WeakMap<Element, Way>());
  // a page that measures itself is laid out twice before anyone sees it: nothing travels until it has been on screen
  const shown = useRef(false);
  // a box that takes another size with nothing drawn anew (the window, a list that gets its room) moves what stands in
  // it: the next change starts from there, never from the place before
  useIso(() => {
    const root = box.current;
    if (!root) return;
    const watch = new ResizeObserver(() => {
      // it is called once as the box is first laid out, just before that is drawn
      setTimeout(() => {
        shown.current = true;
      });
      const [bx, by_] = placeOf(root);
      for (const el of root.querySelectorAll<HTMLElement>(items)) {
        const key = (by && el.getAttribute(by)) || el;
        const [x, y] = placeOf(el);
        const old = was.current.get(key);
        if (old) was.current.set(key, [x - bx, y - by_, old[2]]);
      }
    });
    watch.observe(root);
    return () => watch.disconnect();
  }, [box, items, by]);
  useIso(() => {
    const root = box.current;
    const seenAt = last.current;
    if (!root || (when !== undefined && seenAt?.when === when)) return;
    last.current = { when, quiet };
    const [bx, by_] = placeOf(root);
    const [from, now] = [was.current, new Map<unknown, Place>()];
    const plays = shown.current && from.size > 0 && seenAt?.quiet === quiet && !stillAt(root);
    const sight = plays ? sightOf(root) : undefined;
    // everything is read before anything is set going, so that the page is laid out once
    const moved: { el: HTMLElement; at: Place; old?: Place; hops?: boolean; under?: Way }[] = [];
    for (const el of root.querySelectorAll<HTMLElement>(items)) {
      const key = (by && el.getAttribute(by)) || el;
      const [px, py] = placeOf(el);
      const at = [px - bx, py - by_, hop && el.getAttribute(hop)] as const;
      now.set(key, at);
      const old = from.get(key);
      const hops = old && old[2] !== at[2];
      if (plays && (old ? hops || old[0] !== at[0] || old[1] !== at[1] : enter)) moved.push({ el, at, old, hops });
    }
    for (const one of moved) {
      const going = runs.current.get(one.el);
      if (going?.run.playState === "running") {
        one.under = going;
        nowOf(going);
      }
      going?.run.cancel();
    }
    const go = moved.filter(({ el, hops }) => hops || seen(el, sight)).slice(0, MOST);
    go.forEach(({ el, at, old, hops, under }, n) => {
      const [x, y] = under ? [under.x, under.y] : [trip(0), trip(0)];
      // what is new comes once the others are half out of its way, and is there with them; one under way doesn't wait
      const delay = under ? 0 : gap * n + (old ? 0 : long / 2);
      if (old) {
        x.x += old[0] - at[0];
        y.x += old[1] - at[1];
        for (const way of [x, y]) {
          way.to = Number.NaN;
          sendTo(way, 0, long / 1000);
        }
      }
      const frames = hops ? hopOf(x, y) : old ? framesOf(x, y, long / 1000) : RISES;
      const run = el.animate(frames, {
        duration: old ? long : long * 0.7,
        delay,
        easing: old ? SOFT : TRAVEL,
        fill: HOLD,
      });
      runs.current.set(el, { run, x, y, delay });
    });
    was.current = now;
  });
}

/* the part of the page it stands in comes in anew (a page, a dissolve): the words come with it, or both would fade at once */
const comes = (el: Element | null): boolean => !!el && (inkOf(el) < LEAST || comes(el.parentElement));
/* what changes at one press is known once everything is drawn: then it goes in the page's order */
type Waiting = { el: Element; gap: number; go: (delay?: number) => void };
let waiting: Waiting[] = [];
const inTurn = (one: Waiting) => {
  if (waiting.push(one) > 1) return;
  queueMicrotask(() => {
    const all = waiting;
    waiting = [];
    all.sort((a, b) => (a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
    // everything is read before anything is set going, so that the page is laid out once
    const there = all.map(({ el }) => seen(el) && !comes(el.parentElement));
    let n = 0;
    all.forEach(({ gap, go }, i) => {
      go(there[i] && n < WORDS ? gap * Math.min(n++, MOST - 1) : undefined);
    });
  });
};

export type TurnProps = Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  /** What it says: words, or a mark and words. */
  children: ReactNode;
  /** Another one when it says something else. */
  value: string | number;
  /** How far apart in ms those that change at one press go, down the page. */
  gap?: number;
  /** A sentence as wide as its place, which may break into lines. */
  wide?: boolean;
  /** It stands at the end of its place: the old words leave from there. */
  end?: boolean;
};

/** Words that change where they stand, as a page does: never two on one another, and never none. */
export function Turn({ children, value, gap = 0, wide, end, className, ...rest }: TurnProps) {
  const [s, set] = useState<{
    value: TurnProps["value"];
    words: ReactNode;
    out?: ReactNode;
    from?: unknown;
    n: number;
    /* the turn that has landed: until then the words stand as a box, or they couldn't fade */
    rest: number;
  }>({ value, words: children, n: 0, rest: 0 });
  if (s.value !== value)
    set(
      s.out !== undefined && s.from === value
        ? // back before it was seen to go: it never went
          { value, words: children, n: s.n, rest: s.n }
        : s.out !== undefined
          ? { ...s, value, words: children, n: s.n + 1 }
          : { value, words: children, out: s.words, from: s.value, n: s.n + 1, rest: s.rest },
    );
  const root = useRef<HTMLSpanElement>(null);
  const ink = useRef(1);
  const { n } = s;
  useIso(() => {
    const el = root.current;
    const [now, out] = el?.children ?? [];
    if (!n || !el || !now || !out) return;
    const left = (rest: number) =>
      set((was) => (was.n === n ? { value: was.value, words: was.words, n, rest: Math.max(rest, was.rest) } : was));
    const done = () => left(n);
    let runs: Animation[] = [];
    if (stillAt(el)) done();
    else
      inTurn({
        el,
        gap,
        go: (delay) => {
          if (delay === undefined || !el.isConnected) return done();
          const [goes, turns] = swap(out, now, ink.current, delay);
          runs = [goes, turns];
          goes.onfinish = () => left(0);
          turns.onfinish = done;
        },
      });
    return () => {
      // another change on the way: what is seen by now goes on from there
      ink.current = runs.length ? Math.max(inkOf(out), inkOf(now)) : 1;
      for (const run of runs) run.cancel();
    };
  }, [n, gap]);
  return (
    <span
      data-slot="turn"
      {...rest}
      ref={root}
      data-mu-system="core"
      data-turning={n > s.rest || undefined}
      data-wide={wide || undefined}
      data-end={end || undefined}
      className={cn("mu-turn", className)}
    >
      <span className="mu-turn-now">{children}</span>
      {s.out !== undefined && (
        <span className="mu-turn-out" aria-hidden="true" inert>
          {s.out}
        </span>
      )}
    </span>
  );
}

export type PagesProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  /** Which page it is. */
  at: string;
  children: ReactNode;
};
/* a page that goes stays as it was last drawn */
const Kept = memo(
  function Kept({ children }: { held: boolean; children: ReactNode }) {
    return children;
  },
  (_, next) => next.held,
);
/** The place of a page in its shell: the old page goes, then another comes in its place: never a cut, never two on one another. */
export function Pages({ at, children, className, ...rest }: PagesProps) {
  // two places that stay, and take turns: nothing round them is styled again when a page comes or goes
  const places = useRef<(HTMLDivElement | null)[]>([]);
  const [s, set] = useState<{ at: string; on: 0 | 1; was?: string }>({ at, on: 0 });
  if (s.at !== at) set({ at, on: s.on ? 0 : 1, was: s.at });
  const { on, was } = s;
  const going = was !== undefined;
  useIso(() => {
    const [now, old] = [places.current[on], places.current[on ? 0 : 1]];
    if (!old || !now) return;
    const done = () => set({ at, on });
    if (going && stillAt(old)) return done();
    // back before it was gone: from as much of it as is seen
    const [here = 0, there] = [now, old].map((el) => {
      const runs = el.getAnimations();
      const seen = runs[0] && inkOf(el);
      for (const run of runs) run.cancel();
      return seen;
    });
    if (!going) return; // its place is empty now
    // only one of the two is ever seen: where that is the one that comes back, it goes on from there
    if (here) old.animate({ opacity: [0, 0] }, { duration: PAGE, easing: SOFT, fill: BOTH });
    const run = here
      ? now.animate({ opacity: [here, 1] }, { duration: LEAVE, easing: EVEN })
      : swap(old, now, there)[1];
    run.onfinish = done;
  }, [going, at, on]);
  return (
    <div data-slot="pages" {...rest} data-mu-system="core" className={cn("mu-pages", className)}>
      {([0, 1] as const).map((place) => {
        const now = place === on;
        return (
          <div
            key={place}
            ref={(el) => {
              places.current[place] = el;
            }}
            data-now={now || undefined}
            aria-hidden={now ? undefined : "true"}
          >
            {(now || going) && (
              <Kept key={now ? at : was} held={!now}>
                {children}
              </Kept>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** True once `on` has lasted: a wait that is over before it would be read is never shown, so a key whose press is
 *  answered at once doesn't lose its words to a spinner. */
export function useLong(on: boolean, ms = 700) {
  const [long, set] = useState(false);
  if (!on && long) set(false);
  useEffect(() => {
    if (!on) return;
    const t = setTimeout(() => set(true), ms);
    return () => clearTimeout(t);
  }, [on, ms]);
  return on && long;
}

/** A picture's marks (`items`) grow from their foot the first time `name` is on screen in a visit, with full movement
 *  only. `ready`: they are drawn. Its words and figures are there from the start. */
export function useOpening(box: RefObject<Element | null>, name: string | undefined, items: string, ready = true) {
  const since = useArrive(box, name);
  useIso(() => {
    if (!ready || since() > 0.3) return;
    const marks = box.current?.querySelectorAll(items) ?? [];
    const foot = { transformBox: "fill-box", transformOrigin: "50% 100%" };
    marks.forEach((m, i) => {
      m.animate([{ transform: "scaleY(0)", ...foot }, foot], {
        duration: GROW,
        delay: (WAVE * i) / marks.length,
        easing: TRAVEL,
        fill: HOLD,
      });
    });
  }, [ready, since, box, items]);
}

/** For a sheet or a dialog drawn only while it is wanted: `there` says when to draw it and `open` is its own `open`, so
 *  it comes in when it is wanted and stays until it has left. `turn` is its key: wanted again, it starts afresh. One
 *  wanted from the first drawing (its page's address says so) comes in with the page. */
export function useStays(wanted: boolean) {
  const [at, set] = useState({ wanted, there: wanted, open: wanted, turn: 0 });
  if (wanted !== at.wanted) set({ wanted, there: true, open: false, turn: at.turn + +wanted });
  // drawn shut and opened in the same frame: a sheet that is drawn open has no way in
  useIso(() => {
    if (at.wanted) return set((a) => (a.open ? a : { ...a, open: true }));
    if (!at.there) return;
    const t = setTimeout(() => set((a) => ({ ...a, there: false })), GONE);
    return () => clearTimeout(t);
  }, [at.wanted, at.there, at.turn]);
  return at;
}
