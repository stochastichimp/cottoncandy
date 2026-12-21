"use client";

/* ══ People deck ═════════════════════════════════════════════
   Big portrait cards you swipe through: drag the top one away and it flies off, and the next rises from the deck.

   One idea: a card in the hand. The top card follows the pointer exactly and turns
   with its x, as if held at its bottom edge; let go past a third of its width, or
   with a flick, and it flies on and goes to the back, while the cards behind rise
   one step on one spring. Buttons and arrow keys throw and bring back the same way.

   Depth is one value. Every card's place is its depth d plus `rise`: a throw jumps
   rise to 1 (the deck is still one step back) and springs it to 0, so a second
   throw mid-rise adds to it instead of queueing, and a card brought back jumps it
   to -1. Each step back is STEP_Y higher and STEP_S smaller, so two cards peek over
   the top one, and a fourth waits at depth 3, unseen, with its photograph loaded.

   Turn and fade come from x. The turn is x × TILT (8.6° at 120px, the locked
   film) and the fade runs over the last FADE_FROM width of its FLY_W widths of
   travel, so a card in the hand is never faded; a held card, a thrown one and
   one brought back all read one mapping: no second clock to keep in
   step. A thrown card is its own layer above the deck, carried on from where the
   hand left it; the new top card is the one that was waiting beneath it.

   Numbers:
   - THROW 0.3 of the width (84px on the 280px card) or a FLICK of 500 px/s the
     way it is going: past either, it goes; under both, it springs home.
   - FLY 0.5s ease-out over at least FLY_W 2 widths (plus FLING 0.2s of the
     hand's speed, up to FLING_MAX): it starts faster than a hand, so it never
     seems to slow as it is let go, and fades as it settles beyond the deck.
   - RISE 0.45s with 0.1 bounce: a body settling on a body (MOTION 9), 50ms after
     the throw so the cause leads.
   - HOME 0.35s with 0.1 bounce: a card let go under the threshold.
   - Up to MAX_DOTS people show as 6px dots 6px apart, the current one a PILL
     18px wide, the dots after it shifted along (transforms only); more show
     as "3 of 30".

   Reduced motion: the drag still tracks; a throw, a return and a rise land at once. */

import "../foundation.css";
import "./people-deck.css";
import {
  animate,
  domAnimation,
  LazyMotion,
  type MotionValue,
  motionValue,
  useMotionValue,
  useTransform,
} from "motion/react";
import * as m from "motion/react-m";
import {
  type ComponentProps,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { ease, useLatest, useStill } from "../motion";
import { useSound } from "../sounds";

export type PeopleDeckPerson = {
  /** The portrait's URL: a face, square or taller; it fills the card. */
  photo: string;
  name: string;
  role?: string;
  /** One short line about them. */
  line?: string;
  /** Describes the photograph; left empty, the name on the card says who it is. */
  alt?: string;
};

export type PeopleDeckLabels = {
  deck: string;
  previous: string;
  next: string;
  /** Read out on each change, and shown when there are too many people for dots. */
  position: string;
  empty: string;
  loading: string;
};

const LABELS: PeopleDeckLabels = {
  deck: "Team",
  previous: "Previous person",
  next: "Next person",
  position: "{name}, {n} of {of}",
  empty: "No one here yet",
  loading: "Loading people",
};

export type PeopleDeckProps = Omit<ComponentProps<"div">, "children"> & {
  /** The people, in order. An empty list is the empty state. */
  people?: PeopleDeckPerson[];
  /** The index of the person on top (controlled). */
  index?: number;
  /** The person on top at first (uncontrolled). */
  defaultIndex?: number;
  /** Called with the new top index after every throw, button and key. */
  onIndexChange?: (index: number) => void;
  /** While the people load: the deck's shape, no faces. */
  loading?: boolean;
  /** Words, for translation; `position` takes {name}, {n} and {of}. */
  labels?: Partial<PeopleDeckLabels>;
  /** A swish as a card is thrown: true, or a volume 0–1. Off by default. */
  sound?: boolean | number;
};

const STEP_Y = 18;
const STEP_S = 0.07;
const DEPTHS = 4;
const TILT = 1 / 14;
const FADE_FROM = 1;
const THROW = 0.3;
const FLICK = 500;
const FLY_W = 2;
const FLING = 0.2;
const FLING_MAX = 2000;
const FLY = { duration: 0.5, ease: ease.out };
const RISE = { type: "spring", visualDuration: 0.45, bounce: 0.1, delay: 0.05 } as const;
const HOME = { type: "spring", visualDuration: 0.35, bounce: 0.1 } as const;
const MAX_DOTS = 9;
const DOT = 12;
const PILL = 18;

const mod = (a: number, n: number) => ((a % n) + n) % n;
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
const fadeAt = (x: number, w: number) => Math.min(1, Math.max(0, (FLY_W * w - Math.abs(x)) / (w * FADE_FROM)));

type Hand = { x: MotionValue<number>; y: MotionValue<number>; turn: MotionValue<number>; fade: MotionValue<number> };
type Flyer = { key: number; p: PeopleDeckPerson; x: MotionValue<number>; y: MotionValue<number>; w: number };

/* A card's face: the photograph, the dark fall under the words, the room's sheen
   (CSS), and the veil that dims it the further back it sits. */
function Face({ p, veil, top }: { p: PeopleDeckPerson; veil?: MotionValue<number>; top?: boolean }) {
  return (
    <div className="people-deck-face">
      <img src={p.photo} alt={top ? (p.alt ?? "") : ""} draggable={false} decoding="async" />
      <div className="people-deck-words">
        <div className="people-deck-name">{p.name}</div>
        {p.role && <div className="people-deck-role">{p.role}</div>}
        {p.line && <div className="people-deck-line">{p.line}</div>}
      </div>
      {veil && <m.div className="people-deck-veil" style={{ opacity: veil }} />}
    </div>
  );
}

/* One card at depth d (0 on top). Its place reads `rise`; the top card's body
   also carries the hand's x and y, and turns and fades with x. */
function Card({ p, d, rise, hand }: { p: PeopleDeckPerson; d: number; rise: MotionValue<number>; hand?: Hand }) {
  const depth = useTransform(rise, (r) => Math.max(0, d + r));
  const y = useTransform(depth, (v) => -v * STEP_Y);
  const scale = useTransform(depth, (v) => 1 - v * STEP_S);
  const opacity = useTransform(depth, (v) => Math.min(1, Math.max(0, DEPTHS - 1 - v)));
  const veil = useTransform(depth, (v) => Math.min(1, v / 2));
  return (
    <m.div className="people-deck-card" aria-hidden={!hand} style={{ y, scale, opacity, zIndex: DEPTHS - d }}>
      <m.div
        className="people-deck-body"
        style={hand ? { x: hand.x, y: hand.y, rotate: hand.turn, opacity: hand.fade } : undefined}
      >
        <Face p={p} veil={veil} top={!!hand} />
      </m.div>
    </m.div>
  );
}

/* A thrown card, carried on from where the hand let it go. */
function Flying({ f }: { f: Flyer }) {
  const turn = useTransform(f.x, (v) => v * TILT);
  const fade = useTransform(f.x, (v) => fadeAt(v, f.w));
  return (
    <m.div className="people-deck-card" aria-hidden style={{ zIndex: DEPTHS + 1 }}>
      <m.div className="people-deck-body" style={{ x: f.x, y: f.y, rotate: turn, opacity: fade }}>
        <Face p={f.p} />
      </m.div>
    </m.div>
  );
}

export function PeopleDeck({
  people = [],
  index,
  defaultIndex = 0,
  onIndexChange,
  loading,
  labels: words,
  sound,
  className,
  ref,
  ...rest
}: PeopleDeckProps) {
  const still = useStill();
  /* only from a person's throw, button or key (FOUNDATION, Sound) */
  const sfx = useSound(sound);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const L = { ...LABELS, ...words };
  const n = people.length;

  /* `turn` counts throws without wrapping, so a card keeps its key as it rises;
     a controlled index moves it forward to match */
  const [turn, setTurn] = useState(defaultIndex);
  const top = n && index !== undefined ? turn + mod(index - mod(turn, n), n) : turn;
  const at = n ? mod(top, n) : 0;
  const [flyers, setFlyers] = useState<Flyer[]>([]);
  const [held, setHeld] = useState(false);

  const rise = useMotionValue(0);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const w = useMotionValue(280);
  const turnBy = useTransform(x, (v) => v * TILT);
  const fade = useTransform([x, w], ([a, b]) => fadeAt(a as number, b as number));
  const live = useLatest({ top, n, still, onIndexChange, flyers, people });
  const press = useRef({ id: -1, sx: 0, sy: 0, bx: 0, by: 0 });

  /* a top that changed from outside (a controlled index) rises one step, with no throw */
  const shown = useRef(top);
  useEffect(() => {
    if (shown.current === top) return;
    shown.current = top;
    if (still) return;
    rise.jump(1);
    animate(rise, 0, RISE);
  }, [top, still, rise]);

  const measure = () => {
    const v = stage.current?.offsetWidth || 280;
    w.set(v);
    return v;
  };

  const commit = (next: number) => {
    const { n, onIndexChange } = live.current;
    shown.current = next;
    setTurn(next);
    onIndexChange?.(mod(next, n));
  };

  /* throw the top card one way: it flies on, and the deck rises a step */
  const go = (sign: number, vx = 0, vy = 0) => {
    const { top, n, still, people } = live.current;
    if (!n) return;
    const width = measure();
    sfx("swish");
    if (!still) {
      const f: Flyer = {
        key: top,
        p: people[mod(top, n)] as PeopleDeckPerson,
        x: motionValue(x.get()),
        y: motionValue(y.get()),
        w: width,
      };
      const far = sign * Math.max(width * FLY_W, Math.abs(f.x.get()) + Math.min(Math.abs(vx), FLING_MAX) * FLING);
      animate(f.y, f.y.get() + vy * 0.15, FLY);
      animate(f.x, far, FLY).then(() => setFlyers((all) => all.filter((o) => o !== f)));
      setFlyers((all) => [...all, f]);
      rise.jump(rise.get() + 1);
      animate(rise, 0, RISE);
    }
    x.jump(0);
    y.jump(0);
    commit(top + 1);
  };

  /* bring the last card back: from mid-flight if it is still flying, else from the left */
  const back = () => {
    const { top, n, still, flyers } = live.current;
    if (!n) return;
    const width = measure();
    const last = flyers.at(-1);
    if (last) {
      setFlyers((all) => all.filter((o) => o !== last));
      last.x.stop();
      last.y.stop();
      x.jump(last.x.get());
      y.jump(last.y.get());
    } else if (!still) {
      x.jump(-width * FLY_W);
      y.jump(0);
    }
    if (!still) {
      rise.jump(rise.get() - 1);
      animate(rise, 0, RISE);
      animate(x, 0, HOME);
      animate(y, 0, HOME);
    }
    commit(top - 1);
  };

  const home = () => {
    if (live.current.still) {
      x.jump(0);
      y.jump(0);
    } else {
      animate(x, 0, HOME);
      animate(y, 0, HOME);
    }
  };

  const down = (e: PointerEvent<HTMLDivElement>) => {
    if (!n || e.button !== 0) return;
    stage.current?.setPointerCapture(e.pointerId);
    x.stop();
    y.stop();
    measure();
    press.current = { id: e.pointerId, sx: e.clientX, sy: e.clientY, bx: x.get(), by: y.get() };
    setHeld(true);
  };
  const move = (e: PointerEvent<HTMLDivElement>) => {
    const p = press.current;
    if (p.id !== e.pointerId) return;
    x.set(p.bx + e.clientX - p.sx);
    y.set(p.by + e.clientY - p.sy);
  };
  const up = (e: PointerEvent<HTMLDivElement>, cancel?: boolean) => {
    if (press.current.id !== e.pointerId) return;
    press.current.id = -1;
    setHeld(false);
    const dx = x.get();
    const vx = x.getVelocity();
    const flick = Math.abs(vx) > FLICK && Math.sign(vx) === Math.sign(dx);
    if (!cancel && (Math.abs(dx) > w.get() * THROW || flick)) go(Math.sign(dx) || 1, vx, y.getVelocity());
    else home();
  };
  /* arrows on either key; the keys are the deck's focus stops, so the card's words
     stay words and never become a control's label */
  const key = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight") go(1);
    else if (e.key === "ArrowLeft") back();
    else return;
    e.preventDefault();
  };
  /* Escape puts a held card back; on the window, as nothing is focused by a press */
  const homeRef = useLatest(home);
  useEffect(() => {
    if (!held) return;
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      press.current.id = -1;
      setHeld(false);
      homeRef.current();
    };
    addEventListener("keydown", esc);
    return () => removeEventListener("keydown", esc);
  }, [held, homeRef]);

  const state = loading ? "loading" : n ? "ready" : "empty";
  const person = people[at];
  const said = person ? fill(L.position, { name: person.name, n: at + 1, of: n }) : loading ? L.loading : L.empty;
  const depths = Array.from({ length: Math.min(n, DEPTHS) }, (_, d) => d).reverse();

  return (
    <LazyMotion features={domAnimation} strict>
      <div
        {...rest}
        ref={root}
        data-mu
        data-slot="people-deck"
        data-state={state}
        data-index={n ? at : undefined}
        data-dragging={held || undefined}
        aria-busy={loading || undefined}
        className={cn("people-deck", className)}
      >
        <div className="people-deck-room">
          {/* biome-ignore lint/a11y/useSemanticElements: a fieldset is for form fields; this is a named deck of cards */}
          <div
            ref={stage}
            className="people-deck-stage"
            role="group"
            aria-roledescription="card deck"
            aria-label={L.deck}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={(e) => up(e)}
            onPointerCancel={(e) => up(e, true)}
          >
            {state === "ready" ? (
              <>
                {depths.map((d) => (
                  <Card
                    key={top + d}
                    p={people[mod(top + d, n)] as PeopleDeckPerson}
                    d={d}
                    rise={rise}
                    hand={d === 0 ? { x, y, turn: turnBy, fade } : undefined}
                  />
                ))}
                {flyers.map((f) => (
                  <Flying key={`f${f.key}`} f={f} />
                ))}
              </>
            ) : (
              <div className="people-deck-blank">{loading ? null : L.empty}</div>
            )}
          </div>
        </div>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: the arrows bubble up from its two buttons */}
        <div className="people-deck-pager" onKeyDown={key}>
          <button type="button" className="people-deck-key" aria-label={L.previous} disabled={n < 2} onClick={back}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="M14.5 6 8.5 12l6 6" />
            </svg>
          </button>
          {n > MAX_DOTS ? (
            <div className="people-deck-count" aria-hidden>
              {at + 1} of {n}
            </div>
          ) : (
            <div className="people-deck-dots" aria-hidden style={{ width: Math.max(1, n) * DOT + PILL - DOT }}>
              {Array.from({ length: n }, (_, i) => i).map((i) => (
                <span key={i} style={{ transform: `translateX(${i * DOT + (i > at ? PILL - 6 : 0)}px)` }} />
              ))}
              {n > 0 && <i style={{ transform: `translateX(${at * DOT}px)` }} />}
            </div>
          )}
          <button type="button" className="people-deck-key" aria-label={L.next} disabled={n < 2} onClick={() => go(1)}>
            <svg viewBox="0 0 24 24" aria-hidden>
              <path d="m9.5 6 6 6-6 6" />
            </svg>
          </button>
        </div>
        <div className="people-deck-said" aria-live="polite">
          {said}
        </div>
      </div>
    </LazyMotion>
  );
}
