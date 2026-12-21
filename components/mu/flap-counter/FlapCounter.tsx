"use client";

/* ══ Flap counter ═════════════════════════════════════════════
   A split-flap counter for a milestone: it riffles words, then counts up, and the carry flips right to left.

   One idea: a number is a row of real split flaps. Each change is a
   leaf falling over a hinge: the old top falls forward under gravity
   (its angle grows with the square of time), then the new bottom drops
   from horizontal onto its stop and rebounds once. Light comes from
   above and to the left, so a leaf darkens as it turns away from it and
   the falling leaf's shadow crosses the half it is about to cover.

   The engine lives outside React (LOG `engine-outside-react`). A cell is
   four halves drawn once: the static top (the new face), the static
   bottom (the old face until the new leaf lands), the falling leaf (the
   old top) and the landing leaf (the new bottom). A flip writes their
   text or picture once, then a rotateX on one leaf a frame. Every cell
   on the page shares one frame loop, which parks when no leaf moves,
   so rest is still.

   Why the numbers:
   - FLIP 300ms: nine frames at 30 in the locked film. The fall takes
     the first half (FALL), the drop to the stop runs to 0.85 (LAND),
     and the rest is one rebound of REBOUND 9°, a tenth of the leaf's
     travel (MOTION 9: a body may land with up to 0.1; the face itself
     lands exactly).
   - RIFFLE 90ms between riffle flips, and a riffle flip lasts as long,
     so each leaf finishes before the next one falls: a flutter, never
     a smear. A riffle is 2 to 4 letters, seeded per cell, so a contact
     sheet is the same on every render.
   - STAGGER 35ms (stagger.item) left to right for a word; CARRY 120ms
     right to left for a count (60 inline), so a carry is seen to travel.
   - The arrival counts up from 0 in at most RUN 6 steps, coarse first
     and single near the end (an ease-out in values), one step every
     COUNT ms. A live change of 6 or fewer steps through every integer.
   - The milestone is one band of light across the row: a stripe at
     constant speed crossing a tile in BAND 0.6s, each tile starting
     when the band reaches it (sweepRow), so it reads as one light, not
     five. Light only: no confetti, no glitter, no squeeze.
   - Reduced motion: every flap swaps with no fall and no riffle, the
     count lands in one change and the band is not drawn. */

import "../foundation.css";
import "./flap-counter.css";
import { cancelFrame, frame, useInView } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  createRef,
  type ReactNode,
  type Ref,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { useLatest, useStill } from "../motion";
import { inGesture, useSound } from "../sounds";

/* ── the flap engine (exported: the picker spins the same cell) ── */

/** ms a landing flip takes */
export const FLIP = 300;
/** ms between riffle flips, and the length of each one */
export const RIFFLE = 90;
const FALL = 0.5;
const LAND = 0.85;
const REBOUND = 9;
const SHADE = 0.55; // the falling leaf edge-on, turned away from the key above
const CAST = 0.3; // its shadow on the bottom half it is about to cover
const LIT = 0.08; // the landing leaf facing up into the key as it starts to drop
const BAND = 0.6; // s
/* a band of light passing at constant speed: where linear is ours (MOTION, Timing) */
const PASS = { easing: "linear", duration: 1e3 * BAND } as const;
const CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!?&#";

/** a seeded 0–1, the same on every render */
export const seeded = (n: number) => {
  const x = Math.sin(n * 12.9898 + 4.1414) * 43758.5453;
  return x - Math.floor(x);
};
/** a seeded riffle letter */
export const randomChar = (seed: number) => CHARS[Math.floor(seeded(seed) * CHARS.length)];

type Step = { face: string; at: number; dur: number; land?: () => void };

const live = new Set<Flap>();
let running = false;
const tick = () => {
  const now = performance.now();
  for (const f of live) if (!f.step(now)) live.delete(f);
  if (!live.size) {
    cancelFrame(tick);
    running = false;
  }
};

/** One band of light across a row of tiles: each tile's pass starts when the band reaches it, so it reads as one. */
export function sweepRow(tiles: Iterable<HTMLElement>) {
  let x0: number | null = null;
  for (const t of tiles) {
    x0 ??= t.offsetLeft;
    // the stripe crosses 3.6 tile widths (its own 1.8, out and in) in BAND
    sweep(t, ((t.offsetLeft - x0) / (3.6 * t.offsetWidth)) * 1e3 * BAND);
  }
}

/** One pass of light across a tile (the milestone, a pick). */
export function sweep(tile: Element | null | undefined, delay = 0) {
  tile?.querySelector(".fc-band > i")?.animate(
    [
      { transform: "translateX(-100%)", opacity: 0 },
      { opacity: 1, offset: 0.35 },
      { transform: "translateX(100%)", opacity: 0 },
    ],
    { ...PASS, delay },
  );
}

/** One split-flap cell's engine. A face is a character, or a picture's URL in a cell made with `images`. */
export class Flap {
  /** swap faces with no fall (reduced motion) */
  still = false;
  private q: Step[] = [];
  private cur: Step | null = null;
  private shown = " ";
  private swapped = false;
  private halves: [HTMLElement, HTMLElement, HTMLElement, HTMLElement];
  readonly el: HTMLElement;
  private images: boolean;
  constructor(el: HTMLElement, images = false) {
    this.el = el;
    this.images = images;
    this.halves = [...el.querySelectorAll<HTMLElement>(":scope > .fc-half")] as Flap["halves"];
    this.set(" ");
  }
  /** the face it shows, or will once its queue runs out */
  get face() {
    return this.q.at(-1)?.face ?? this.shown;
  }
  /** show a face now, dropping anything queued */
  set(face: string) {
    this.q = [];
    this.cur = null;
    this.shown = face;
    for (const h of this.halves) this.paint(h, face);
    this.pose(1);
    for (const a of this.el.querySelector(".fc-band > i")?.getAnimations() ?? []) a.finish();
  }
  /** queue a flip to `face` at `at` (performance.now() ms); flips run in the order queued */
  flip(face: string, at = performance.now(), dur = FLIP, land?: () => void) {
    this.q.push({ face, at, dur: this.still ? 0 : dur, land });
    live.add(this);
    if (!running) {
      running = true;
      frame.update(tick, true);
    }
  }
  /** drop the flips that haven't started (a new target interrupts, MOTION 6) */
  cut() {
    this.q = [];
  }
  /** land on the last queued face at once (off screen) */
  finish() {
    const land = [this.cur, ...this.q].map((s) => s?.land);
    this.set(this.face);
    for (const l of land) l?.();
  }
  step(now: number): boolean {
    while (this.q[0] && now >= this.q[0].at) {
      if (this.cur) this.done();
      this.begin(this.q.shift() as Step);
    }
    const c = this.cur;
    if (c) {
      const t = c.dur ? (now - c.at) / c.dur : 1;
      if (t >= 1) this.done();
      else this.pose(t);
    }
    return !!(this.cur || this.q.length);
  }
  private begin(s: Step) {
    const [top, bot, fall, land] = this.halves;
    const from = this.shown;
    this.cur = s;
    this.shown = s.face;
    this.swapped = false;
    this.paint(top, s.face);
    this.paint(bot, from);
    this.paint(fall, from);
    this.paint(land, s.face);
  }
  private done() {
    const s = this.cur;
    this.cur = null;
    /* at rest all four halves wear one face, so rest is the same however it got there */
    for (const h of this.halves) this.paint(h, this.shown);
    this.pose(1);
    s?.land?.();
  }
  /* t in 0..1 of the current flip: one leaf's angle and two shades */
  private pose(t: number) {
    const [, bot, fall, land] = this.halves;
    const shade = (h: HTMLElement, o: number) => {
      (h.lastElementChild as HTMLElement).style.opacity = String(o);
    };
    fall.style.visibility = t < FALL ? "visible" : "hidden";
    land.style.visibility = t >= FALL && t < 1 ? "visible" : "hidden";
    if (t < FALL) {
      const k = t / FALL;
      fall.style.transform = `rotateX(${-90 * k * k}deg)`;
      shade(fall, k * k * SHADE);
      shade(bot, k * CAST);
    } else if (t < 1) {
      shade(bot, 0);
      let a: number;
      if (t < LAND) {
        const v = (t - FALL) / (LAND - FALL);
        a = 90 * (1 - v * v);
        shade(land, (1 - v) * LIT);
      } else {
        if (!this.swapped) {
          this.swapped = true;
          this.paint(bot, this.shown);
        }
        a = REBOUND * Math.sin((Math.PI * (t - LAND)) / (1 - LAND));
        shade(land, 0);
      }
      land.style.transform = `rotateX(${a}deg)`;
    } else shade(bot, 0);
  }
  private paint(half: HTMLElement, face: string) {
    const f = half.firstElementChild as HTMLElement;
    if (f.dataset.face === face) return;
    f.dataset.face = face;
    const pic = this.images && face.length > 1;
    if (pic) (f.firstElementChild as HTMLImageElement).src = face;
    f.toggleAttribute("data-pic", pic);
    (f.lastElementChild as HTMLElement).textContent = pic ? "" : face;
  }
}

export type FlapCellProps = Omit<ComponentProps<"span">, "children"> & {
  /** receives the cell's engine */
  flap: Ref<Flap | null>;
  /** faces longer than one character are pictures (their URL) */
  images?: boolean;
};

/** One split-flap tile: a hinge, two pins and four halves the engine writes. */
export function FlapCell({ flap, images, className, ref, ...rest }: FlapCellProps) {
  const el = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLSpanElement, []);
  useImperativeHandle(flap, () => new Flap(el.current as HTMLElement, images), [images]);
  const half = (k: string) => (
    <span className={`fc-half fc-${k}`}>
      <span className="fc-face">
        {images && <img alt="" draggable={false} />}
        <b />
      </span>
      <i className="fc-shade" />
    </span>
  );
  return (
    <span {...rest} ref={el} aria-hidden className={cn("fc-tile", className)}>
      {half("top")}
      {half("bot")}
      {half("fall")}
      {half("land")}
      <i className="fc-pin" />
      <i className="fc-pin" />
      <span className="fc-band">
        <i />
      </span>
    </span>
  );
}

/* ── the counter ── */

const STAGGER = 35;
const HOLD = 700; // a riffled word stays long enough to read
const RUN = 6;
const COUNT = { hero: 320, inline: 260 } as const;
const CARRY = { hero: 120, inline: 60 } as const;
const MAX = 12;

export type FlapCounterSize = "hero" | "inline";
export type FlapCounterStatus = "ready" | "loading" | "failed";
export type FlapCounterLabels = {
  /** small caps over the tiles (hero) */
  title?: string;
  /** under the tiles below the milestone; {n} is how many to go */
  toGo?: string;
  /** once the milestone is reached; {milestone} and {value} */
  reached?: string;
  /** a quieter second line below the milestone */
  note?: string;
  /** the second line once reached; {next} is ten times the milestone */
  reachedNote?: string;
  loading?: string;
  failed?: string;
};

export type FlapCounterProps = Omit<ComponentProps<"div">, "children"> & {
  /** the count, or a word to show (uppercased); null while it loads */
  value?: number | string | null;
  /** the number the moment is for: a band of light crosses the tiles when the count reaches it */
  milestone?: number;
  /** fires once when a new value reaches the milestone (never on the first count) */
  onMilestone?: (milestone: number) => void;
  /** words riffled in before the first count, one after another */
  riffle?: string[];
  /** how many number tiles; at least the widest of value and milestone */
  digits?: number;
  /** hero: about 72px tiles with a title and two lines; inline: 17px tiles for a dashboard */
  size?: FlapCounterSize;
  /** a picture on a last, fixed tile (a person, for followers) */
  icon?: ReactNode;
  /** loading shows blank tiles; failed shows dashes and says so */
  status?: FlapCounterStatus;
  labels?: FlapCounterLabels;
  /** each flap clacks as it lands (true, or a volume 0..1); only a count a person set going sounds, never the first count */
  sound?: boolean | number;
};

const LABELS: Required<FlapCounterLabels> = {
  title: "",
  toGo: "{n} more to go",
  reached: "{milestone} reached. Thank you.",
  note: "",
  reachedNote: "",
  loading: "Loading",
  failed: "Couldn't load the count",
};

const fill = (s: string, vars: Record<string, number | string>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => {
    const v = vars[k];
    return typeof v === "number" ? v.toLocaleString() : (v ?? "");
  });

/* a number sits right, a word sits centred */
const facesOf = (v: number | string, n: number) => {
  if (typeof v === "number") return String(Math.round(v)).padStart(n).slice(-n);
  const s = v.toUpperCase().slice(0, n);
  return s.padStart(s.length + ((n - s.length) >> 1)).padEnd(n);
};

/* the values a count steps through: every integer when close, coarse first when far */
const run = (a: number, b: number) => {
  const d = b - a;
  if (d <= 0) return [b];
  const steps =
    d <= RUN
      ? Array.from({ length: d }, (_, k) => a + k + 1)
      : Array.from({ length: RUN }, (_, k) => b - Math.round(d * (1 - (k + 1) / RUN) ** 3));
  return steps.filter((v, i) => v !== steps[i - 1]);
};

export function FlapCounter({
  value,
  milestone,
  onMilestone,
  riffle,
  digits = 0,
  size = "hero",
  icon,
  status = "ready",
  labels,
  sound,
  className,
  style,
  ref,
  ...rest
}: FlapCounterProps) {
  const still = useStill();
  const sfx = useLatest(useSound(sound));
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const [cells] = useState(() => Array.from({ length: MAX }, () => createRef<Flap>()) as RefObject<Flap | null>[]);
  const seen = useInView(root, { amount: 0.5, once: true });
  const inView = useInView(root);
  const [landed, setLanded] = useState<number | string | null>(null);
  const target = useRef<number | string | null>(null);
  const seed = useRef(1);
  const onMs = useLatest(onMilestone);
  const L = { ...LABELS, ...labels };
  const hero = size !== "inline";
  const wordKey = (riffle ?? (hero ? ["HEY!"] : [])).join("\n");
  const ready = status === "ready" && value != null;
  const n = Math.min(
    MAX,
    Math.max(
      1,
      digits,
      typeof value === "number" ? String(Math.round(value)).length : (value?.length ?? 0),
      milestone == null ? 0 : String(milestone).length,
    ),
  );

  useEffect(() => {
    const el = root.current;
    const list = cells.slice(0, n).map((c) => c.current as Flap);
    for (const f of list) f.still = still;
    const state = (s: string) => {
      if (el) el.dataset.state = s;
    };
    if (!ready) {
      for (const f of list) f.set(status === "failed" ? "-" : " ");
      target.current = null;
      state(status === "failed" ? "failed" : "loading");
      return;
    }
    if (!seen) return;
    const kind = hero ? "hero" : "inline";
    let t = performance.now();
    /* a count a person set going clacks, one tick per landing flap, at most one every 28ms */
    let last = 0;
    const clack = inGesture()
      ? () => {
          const now = performance.now();
          if (now - last < 28) return;
          last = now;
          sfx.current("key", { volume: 0.3 });
        }
      : undefined;
    const riffleTo = (faces: string, digitsOnly = false) => {
      const s = seed.current++ * 97;
      list.forEach((f, i) => {
        let at = t + i * STAGGER;
        f.cut();
        const k = still ? 0 : 2 + Math.floor(seeded(s + i) * 3);
        for (let j = 0; j < k; j++, at += RIFFLE) {
          const c = digitsOnly ? String(Math.floor(seeded(s + i * 7 + j) * 10)) : randomChar(s + i * 7 + j);
          f.flip(c ?? " ", at, RIFFLE, clack);
        }
        f.flip(faces[i] ?? " ", at, undefined, clack);
      });
      t += (n - 1) * STAGGER + (still ? 0 : 4 * RIFFLE) + FLIP;
    };
    const carry = (from: string, to: string) => {
      for (let p = 0; p < n; p++) {
        const i = n - 1 - p;
        if (from[i] !== to[i]) list[i]?.flip(to[i] ?? " ", t + p * CARRY[kind], undefined, clack);
      }
    };
    const from = target.current;
    const first = from == null;
    state("counting");
    if (still)
      list.forEach((f, i) => {
        f.set(facesOf(value, n)[i] ?? " ");
      });
    else {
      if (first)
        for (const w of wordKey ? wordKey.split("\n") : []) {
          riffleTo(facesOf(w, n));
          t += HOLD - FLIP;
        }
      if (typeof value === "number" && (first || typeof from === "number")) {
        let prev = first ? 0 : (from as number);
        if (first) riffleTo(facesOf(0, n), true);
        else for (const f of list) f.cut();
        for (const v of run(prev, value)) {
          carry(facesOf(prev, n), facesOf(v, n));
          prev = v;
          t += COUNT[kind];
        }
        t += (n - 1) * CARRY[kind] + FLIP - COUNT[kind];
      } else riffleTo(facesOf(value, n));
    }
    target.current = value;
    const reached = typeof value === "number" && milestone != null && value >= milestone;
    const crossed = reached && typeof from === "number" && from < milestone;
    const timer = window.setTimeout(
      () => {
        state("ready");
        setLanded(value);
        if (!reached) return;
        if (!still && el) sweepRow(el.querySelectorAll<HTMLElement>(".fc-row > .fc-tile"));
        if (crossed) onMs.current?.(milestone as number);
      },
      Math.max(0, t - performance.now()),
    );
    return () => clearTimeout(timer);
  }, [seen, ready, status, value, n, still, wordKey, milestone, hero, cells, onMs, sfx]);

  /* off screen nothing runs: every flap lands where it was going */
  useEffect(() => {
    if (inView) return;
    for (const c of cells) c.current?.finish();
  }, [inView, cells]);

  const num = typeof landed === "number" ? landed : null;
  const isReached = num != null && milestone != null && num >= milestone;
  const vars = { milestone: milestone ?? 0, value: landed ?? "", next: (milestone ?? 0) * 10 };
  const line = !ready
    ? status === "failed"
      ? L.failed
      : L.loading
    : num == null || milestone == null
      ? ""
      : isReached
        ? fill(L.reached, vars)
        : fill(L.toGo, { ...vars, n: milestone - num });
  const note = !ready || num == null ? "" : isReached ? fill(L.reachedNote, vars) : L.note;
  const said = value == null ? L.loading : typeof value === "number" ? value.toLocaleString() : value;

  return (
    <div
      {...rest}
      ref={root}
      data-mu
      data-slot="flap-counter"
      data-size={hero ? "hero" : "inline"}
      data-reached={isReached || undefined}
      data-error={status === "failed" || undefined}
      aria-busy={!ready || undefined}
      className={cn("flap-counter", className)}
      style={{ ...style, "--flap-counter-n": n + (icon ? 1 : 0) } as CSSProperties}
    >
      {hero && L.title && (
        <p className="fc-title" aria-hidden>
          {L.title}
        </p>
      )}
      <span className="fc-row">
        {cells.slice(0, n).map((c, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a tile is its place in the row
          <FlapCell key={i} flap={c} />
        ))}
        {icon && (
          <span className="fc-tile fc-icon" aria-hidden>
            <span className="fc-half fc-top">
              <span className="fc-face">{icon}</span>
            </span>
            <span className="fc-half fc-bot">
              <span className="fc-face">{icon}</span>
            </span>
            <i className="fc-pin" />
            <i className="fc-pin" />
            <span className="fc-band">
              <i />
            </span>
          </span>
        )}
      </span>
      <span className="sr-only">{L.title ? `${L.title}: ${said}` : said}</span>
      {hero && (
        <>
          {/* the words swap: a new line arrives a beat later, never over the old one */}
          <p className="fc-line" aria-live="polite">
            <span key={line}>{line}</span>
          </p>
          <p className="fc-note">
            <span key={note}>{note}</span>
          </p>
        </>
      )}
    </div>
  );
}
