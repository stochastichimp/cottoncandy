"use client";

/* ══ Reactions ═══════════════════════════════════════════════
   Press and hold a message: reaction beads bud out in an arc, and the one you pick drips into a count.

   The message is one soft body. Held, it buds a bead for each reaction
   out of its top, and they travel on an arc above it, joined to it by
   goo as they leave; slide across them and the one under the finger
   swells; let go on one and it drips down into its count, a small pill
   hanging from the body's lower corner. Shapes are plain divs inside one
   wrapper whose SVG filter blurs and thresholds them into one liquid; the
   emoji, counts and words ride a layer above with the same values.

   Numbers:
   - Every length below is at scale 1. A display may set
     --react-bubble-scale (2 on the showcase stage): the CSS draws the type
     and geometry at that size in whole pixels, and the script reads the
     bead it drew (k = bead / 44) and scales the arc, the goo and the drip.
   - BLUR 9: the prototype's, for a 44-tall body; the beads (44) pass
     through the goo's reach as they leave, so they bud rather than appear.
   - The arc: bead i sits at angle π(0.86 − 0.72 i/(n − 1)) on an ellipse
     RX = min(150, half the message) wide and RX × 70/150 tall, 18 above
     the body; its ends sit 26 clear of the body (past the goo), its middle
     64 above. The ends may touch each other: the film's look.
   - The cascade: bead i leaves at 6% of the open per step (STAGGER), all
     within the open's own spring, so the arc unrolls from the first.
   - SWELL 52 under the finger (44 at rest): the pick reads before you let go.
   - OPEN: 0.4s, bounce 0.15 (family: at most 0.2); SHUT: a glide, 0.2s.
   - DRIP: the picked bead falls to its count on a glide (0.45s, no
     overshoot) and shrinks to the pill's 28, so the count lands exactly.
   - HOLD 350: long enough that a tap or a scroll never opens it, short
     enough that a hold answers before the finger wonders.
   - The counts are one planned row of chips outside the goo (the goo
     merged them with the body and each other into lumpy necks): 28 tall,
     8 apart, starting on the words' column (16 in), lapping the body's
     bottom edge by 8 (4 clear of the words) with a 2px cut of the page
     round each, so the overlap reads as placed. The item holds the 20
     they hang below and a
     16 status line (8 under them, on the same column) from the start, so
     nothing moves. The drip falls to its chip and the chip lands.
   - Each key's emoji is centred by its own ink, measured when the arc
     opens: an emoji font's ascent, descent and side bearings put its
     bitmap off the line box's centre by a different amount on every
     platform (Apple's sits 0.5 high and right, Noto's 1 low and 0.5
     right), so centring the box alone can't land it. */

import "../foundation.css";
import "./react-bubble.css";
import { animate, useMotionValue, useMotionValueEvent } from "motion/react";
import {
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { spring, useStill } from "../motion";
import { useSound } from "../sounds";

export type ReactBubbleReaction = { emoji: string; count: number; mine?: boolean };
export type ReactBubbleLabels = {
  react: string;
  hint: string;
  keys: string;
  /** "{n}" is how many others reacted */
  you: string;
  youAnd: string;
  others: string;
  failed: string;
};
export type ReactBubbleProps = Omit<ComponentProps<"div">, "children"> & {
  /** The message: its words, styled however you like. */
  children: ReactNode;
  /** The reactions on offer, in arc order. */
  options?: string[];
  /** The counts so far, and which are yours. */
  reactions?: ReactBubbleReaction[];
  /** Called when you add (on) or take back (off) a reaction; may return a promise. A refusal puts the count back. */
  onReact?: (emoji: string, on: boolean) => unknown;
  /** Whether the arc is open. */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Words, for translation. */
  labels?: Partial<ReactBubbleLabels>;
  disabled?: boolean;
  /** A peel as the beads bud and a stick as the pick lands: true, or a volume 0–1. Off by default. */
  sound?: boolean | number;
};

const NONE: ReactBubbleReaction[] = []; // one list for every draw: a new one each time would start the counts again
const OPTIONS = ["❤️", "😂", "🔥", "👏", "😮", "🚀"];
const LABELS: ReactBubbleLabels = {
  react: "React to this message",
  hint: "Slide to pick, let go to send",
  keys: "Arrows to choose, Enter to send",
  you: "You reacted",
  youAnd: "You and {n} more reacted",
  others: "{n} reacted",
  failed: "Couldn't send that. Try again.",
};
const BLUR = 9;
const BEAD = 44;
const SWELL = 52;
const STAGGER = 0.06;
const HOLD = 350;
const OPEN = { type: "spring", visualDuration: 0.4, bounce: 0.15 } as const;
const SHUT = { ...spring.glide, visualDuration: 0.2 };
const DRIP = { ...spring.glide, visualDuration: 0.45 };
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const fill = (s: string, n: number) => s.replace("{n}", String(n));
/* the counts with yours on one of them, or off it (`at`: where one that had gone stood) */
const withMine = (list: ReactBubbleReaction[], emoji: string, mine: boolean, at = -1): ReactBubbleReaction[] => {
  const had = list.find((r) => r.emoji === emoji);
  if (!!had?.mine === mine) return list;
  if (!had) return list.toSpliced(at < 0 ? list.length : at, 0, { emoji, count: 1, mine });
  return list.map((r) => (r === had ? { ...r, count: r.count + (mine ? 1 : -1), mine } : r)).filter((r) => r.count > 0);
};

export function ReactBubble({
  children,
  options = OPTIONS,
  reactions = NONE,
  onReact,
  open,
  defaultOpen = false,
  onOpenChange,
  labels,
  disabled,
  sound,
  className,
  ref,
  ...rest
}: ReactBubbleProps) {
  const still = useStill();
  const sfx = useSound(sound);
  const words = { ...LABELS, ...labels };
  const root = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const filter = `${useId().replace(/:/g, "")}-goo`;
  const menu = useId();

  /* the counts: the buyer's, with your pending change on top until it settles */
  const [list, setList] = useState(reactions);
  const [given, setGiven] = useState(reactions);
  if (given !== reactions) {
    setGiven(reactions);
    setList(reactions);
  }
  const turns = useRef(new Map<string, number>()); // the presses of each, for an answer that comes late
  const [fresh, setFresh] = useState("");
  const [error, setError] = useState(false);

  const [own, setOwn] = useState(defaultOpen);
  const shown = !disabled && (open ?? own);
  const [keyed, setKeyed] = useState(false);
  const want = (next: boolean) => {
    if (next === (open ?? own)) return;
    setOwn(next);
    onOpenChange?.(next);
  };

  /* o: the arc's open, 0→1; dp: the drip's fall, 0→1 */
  const o = useMotionValue(defaultOpen ? 1 : 0);
  const dp = useMotionValue(0);
  const beads = useRef<(HTMLElement | null)[]>([]);
  const keys = useRef<(HTMLButtonElement | null)[]>([]);
  const drop = useRef<HTMLElement | null>(null);
  const geo = useRef({ w: 240, b: BEAD, at: [] as { x: number; y: number }[] });
  /* the display's scale, read from the bead the CSS drew (whole pixels at any scale) */
  const [k, setK] = useState(1);
  useLayoutEffect(() => {
    const read = () => setK((beads.current[0]?.offsetWidth || BEAD) / BEAD);
    read();
    const ro = new ResizeObserver(read);
    if (root.current) ro.observe(root.current);
    return () => ro.disconnect();
  }, []);
  const over = useRef(-1);
  const live = useRef(false); // the keys are reachable from the moment it opens, so focus can land
  const drip = useRef({ x0: 0, y0: 0, x1: 0, y1: 0, s1: 28 / BEAD });
  const held = useRef<{ id: number; timer: number; slid: boolean } | null>(null);

  const measure = () => {
    const w = body.current?.offsetWidth ?? 240;
    const b = beads.current[0]?.offsetWidth || BEAD;
    const u = b / BEAD;
    const n = options.length;
    const rx = Math.min(150 * u, w / 2);
    const ry = (rx * 70) / 150;
    geo.current = {
      w,
      b,
      at: options.map((_, i) => {
        const a = Math.PI * (n > 1 ? 0.86 - (i / (n - 1)) * 0.72 : 0.5);
        return { x: w / 2 + Math.cos(a) * rx, y: -18 * u - Math.sin(a) * ry };
      }),
    };
    /* the glyph's ink box onto its advance and its line box's centre, in this font at this size */
    const pen = document.createElement("canvas").getContext("2d");
    for (const key of keys.current) {
      const g = key?.firstElementChild as HTMLElement | null;
      if (!key || !g || !pen) continue;
      const cs = getComputedStyle(key);
      pen.font = `${cs.fontSize} ${cs.fontFamily}`;
      const m = pen.measureText(g.textContent ?? "");
      const x = m.width - m.actualBoundingBoxRight + m.actualBoundingBoxLeft;
      const y =
        m.actualBoundingBoxAscent - m.actualBoundingBoxDescent - m.fontBoundingBoxAscent + m.fontBoundingBoxDescent;
      g.style.translate = `${x / 2}px ${y / 2}px`;
    }
  };

  /* written straight to the beads each frame of the open: a position, not a render */
  const paint = (v: number) => {
    const { w, b, at } = geo.current;
    at.forEach((p, i) => {
      const t = clamp(v * 1.3 - i * STAGGER);
      const s = ((over.current === i ? SWELL : BEAD) / BEAD) * (still ? 1 : 0.7 + 0.3 * t);
      /* whole pixels, so a key at rest sits on the device grid; reduced motion has no travel */
      const k1 = still ? (v > 0 ? 1 : 0) : t;
      const x = Math.round(lerp(w / 2, p.x, k1) - b / 2);
      const y = Math.round(lerp(b / 2, p.y, k1) - b / 2);
      const tf = `translate(${x}px, ${y}px) scale(${s})`;
      const g = beads.current[i];
      const k = keys.current[i];
      if (g) {
        g.style.transform = tf;
        g.style.opacity = still ? String(t) : v > 0.01 ? "1" : "0";
      }
      if (k) {
        k.style.transform = tf;
        k.style.opacity = String(clamp((t - 0.2) / 0.6));
        k.style.visibility = live.current || v > 0.01 ? "visible" : "hidden";
      }
    });
  };
  useMotionValueEvent(o, "change", paint);
  const paintDrip = (t: number) => {
    const d = drip.current;
    const el = drop.current;
    const h = geo.current.b / 2;
    if (!el) return;
    el.style.transform = `translate(${lerp(d.x0, d.x1, t) - h}px, ${lerp(d.y0, d.y1, t) - h}px) scale(${lerp(1, d.s1, t)})`;
    el.style.opacity = t > 0 && t < 1 ? "1" : "0";
  };
  useMotionValueEvent(dp, "change", paintDrip);

  /* open and shut follow the state, so an owned `open` moves it too */
  // biome-ignore lint/correctness/useExhaustiveDependencies: the open's only causes are the state and the motion setting
  useLayoutEffect(() => {
    live.current = shown;
    if (shown) measure();
    paint(o.get());
    const run = animate(o, shown ? 1 : 0, still ? { duration: 0 } : shown ? OPEN : SHUT);
    if (still) paint(o.get());
    return () => run.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown, still]);

  /* the keyboard opens onto the first bead; a pointer leaves focus where it is */
  useEffect(() => {
    if (shown && keyed) keys.current[0]?.focus();
  }, [shown, keyed]);

  /* a press outside, or Escape from anywhere, shuts it */
  useEffect(() => {
    if (!shown) return;
    const away = (e: Event) => {
      if (!root.current?.contains(e.target as Node)) want(false);
    };
    const esc = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      want(false);
      if (root.current?.contains(document.activeElement)) opener.current?.focus();
    };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  });

  const pick = (i: number) => {
    const emoji = options[i];
    if (emoji === undefined) return;
    const had = list.find((r) => r.emoji === emoji);
    const on = !had?.mine;
    const next = withMine(list, emoji, on);
    const turn = (turns.current.get(emoji) ?? 0) + 1;
    turns.current.set(emoji, turn);
    const from = geo.current.at[i] ?? { x: 0, y: 0 };
    over.current = -1;
    setList(next);
    setError(false);
    setFresh(on ? emoji : "");
    want(false);
    if (keyed) opener.current?.focus();
    setKeyed(false);
    /* the drip falls to where its pill will be once it has rendered */
    requestAnimationFrame(() => {
      const pill = root.current?.querySelector<HTMLElement>(`.rb-pills [data-emoji="${CSS.escape(emoji)}"]`);
      const box = body.current;
      if (!on || !pill || !box || still) {
        if (on) sfx("stick");
        return;
      }
      drip.current = {
        x0: from.x,
        y0: from.y,
        x1: pill.offsetLeft + pill.offsetWidth / 2 + (pill.offsetParent as HTMLElement).offsetLeft,
        y1: box.offsetHeight + 0,
        s1: 28 / BEAD,
      };
      dp.set(0);
      animate(dp, 1, DRIP).then(() => {
        if (drop.current) drop.current.style.transform = "";
        sfx("stick");
      });
    });
    Promise.resolve(onReact?.(emoji, on)).catch(() => {
      // only this one goes back, and only if it wasn't pressed again: the others are as they are by now
      if (turns.current.get(emoji) === turn) setList((now) => withMine(now, emoji, !on, had ? list.indexOf(had) : -1));
      setFresh("");
      setError(true);
    });
  };

  const down = (e: globalThis.PointerEvent) => {
    if (disabled || e.button !== 0) return;
    const id = e.pointerId;
    body.current?.setPointerCapture(id);
    held.current = {
      id,
      slid: false,
      timer: window.setTimeout(() => {
        sfx("peel");
        setKeyed(false);
        want(true);
      }, HOLD),
    };
  };
  const slide = (e: globalThis.PointerEvent) => {
    const h = held.current;
    if (!h || h.id !== e.pointerId || !shown) return;
    const box = body.current?.getBoundingClientRect();
    if (!box) return;
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    let hit = -1;
    geo.current.at.forEach((p, i) => {
      if (Math.hypot(p.x - x, p.y - y) < (SWELL / 2 + 4) * k) hit = i;
    });
    if (hit !== over.current) {
      over.current = hit;
      h.slid = true;
      paint(o.get());
    }
  };
  const up = (e: globalThis.PointerEvent) => {
    const h = held.current;
    if (!h || h.id !== e.pointerId) return;
    clearTimeout(h.timer);
    held.current = null;
    /* let go on a bead: that's the pick; let go anywhere else and the arc stays for a tap */
    if (over.current >= 0 && e.type === "pointerup") pick(over.current);
  };

  /* the message itself takes the hold: listened to natively, since it is words, not a control */
  useEffect(() => {
    const el = body.current;
    if (!el) return;
    const menu = (e: MouseEvent) => {
      e.preventDefault();
      if (disabled || shown) return;
      sfx("peel");
      want(true);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", slide);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("contextmenu", menu);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", slide);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("contextmenu", menu);
    };
  });

  const step = (e: KeyboardEvent<HTMLDivElement>) => {
    const n = options.length;
    const at = keys.current.indexOf(document.activeElement as HTMLButtonElement);
    const go = (i: number) => {
      e.preventDefault();
      keys.current[(i + n) % n]?.focus();
    };
    if (e.key === "ArrowRight" || e.key === "ArrowDown") go(at + 1);
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") go(at - 1);
    else if (e.key === "Home") go(0);
    else if (e.key === "End") go(n - 1);
    else if (e.key === "Tab") want(false);
  };

  const mine = list.find((r) => r.mine);
  // yours are left out of the others, however many you gave
  const yours = list.filter((r) => r.mine).length;
  const total = list.reduce((a, r) => a + r.count, 0);
  const status = error
    ? words.failed
    : shown
      ? keyed
        ? words.keys
        : words.hint
      : mine
        ? total > yours
          ? fill(words.youAnd, total - yours)
          : words.you
        : total
          ? fill(words.others, total)
          : "";
  const pills = (ink: boolean) => (
    <span className="rb-pills" aria-hidden={!ink || undefined}>
      {list.map((r) => (
        <span
          key={r.emoji}
          className="rb-pill"
          data-emoji={r.emoji}
          data-mine={r.mine || undefined}
          data-fresh={r.emoji === fresh || undefined}
        >
          {ink ? (
            <>
              <span className="rb-emoji">{r.emoji}</span>
              <span key={r.count} className="rb-n">
                {r.count}
              </span>
            </>
          ) : (
            `${r.emoji} ${r.count}`
          )}
        </span>
      ))}
    </span>
  );

  return (
    <div
      {...rest}
      ref={root}
      data-mu
      data-slot="react-bubble"
      data-open={shown || undefined}
      data-mine={mine?.emoji}
      data-error={error || undefined}
      data-disabled={disabled || undefined}
      className={cn("react-bubble", className)}
    >
      <svg className="rb-defs" aria-hidden="true">
        <filter id={filter} filterUnits="userSpaceOnUse" x={-300 * k} y={-220 * k} width={1000 * k} height={480 * k}>
          <feGaussianBlur in="SourceGraphic" stdDeviation={BLUR * k} result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 22 -9" result="g" />
          <feComposite in="SourceGraphic" in2="g" operator="atop" result="s" />
          <feOffset in="g" dy="1" result="o" />
          <feComposite in="g" in2="o" operator="out" result="e" />
          <feFlood className="rb-rim" />
          <feComposite in2="e" operator="in" result="r" />
          <feMerge>
            <feMergeNode in="s" />
            <feMergeNode in="r" />
          </feMerge>
        </filter>
      </svg>
      <div className="rb-bubble">
        <div className="rb-goo" style={{ filter: `url(#${filter}) var(--react-bubble-drop)` }} aria-hidden="true">
          <i className="rb-body" />
          {options.map((e, i) => (
            <i
              key={e}
              ref={(el) => {
                beads.current[i] = el;
              }}
              className="rb-bead"
            />
          ))}
          <i ref={drop} className="rb-bead rb-drop" />
        </div>
        <div ref={body} className="rb-text">
          {children}
        </div>
        <button
          ref={opener}
          type="button"
          className="rb-open"
          /* it sits 8 past the message's far edge, and the message is as wide as its words, so its x is fractional */
          data-optical="pixel"
          aria-label={words.react}
          aria-haspopup="menu"
          aria-expanded={shown}
          aria-controls={menu}
          aria-disabled={disabled || undefined}
          onClick={(e) => {
            if (disabled) return;
            /* a key's click has no pointer behind it (detail 0): only then does focus move into the menu and back */
            setKeyed(e.detail === 0);
            sfx("peel");
            want(!shown);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="12" cy="12" r="8.5" />
            <path d="M8.8 14.2a4 4 0 0 0 6.4 0M9.5 10h.01M14.5 10h.01" />
          </svg>
        </button>
        <div id={menu} role="menu" aria-label={words.react} className="rb-menu" onKeyDown={step}>
          {options.map((e, i) => (
            <button
              key={e}
              ref={(el) => {
                keys.current[i] = el;
              }}
              type="button"
              role="menuitem"
              tabIndex={i === 0 ? 0 : -1}
              className="rb-key"
              data-mine={list.find((r) => r.emoji === e)?.mine || undefined}
              onClick={() => pick(i)}
            >
              <span>{e}</span>
            </button>
          ))}
        </div>
        {pills(true)}
      </div>
      <span className="rb-status" role="status">
        <span key={status} className="rb-words">
          {status}
        </span>
      </span>
    </div>
  );
}
