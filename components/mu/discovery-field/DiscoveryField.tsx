"use client";

/* ══ Discovery field ═════════════════════════════════════════════
   A field of dots: waves roll out from you, and the dots gather into
   the people and devices found.

   One idea: you are a stone dropped in still water. While `scanning`,
   a wave leaves you every 2.5s and rolls across a field of fine dots;
   whatever your discovery reports waits, unseen, until a wave reaches
   it, and there the dots it passes gather into a face. The wave is
   light after dark and ink by day; nothing else moves.

   ── THE WAVE ─────────────────────────────────────────────
   One front every WAVE (2.53s, the board's 76 frames) at SPEED px a
   second (108 in the hero, 90 in the strip): a 440px field holds about
   one ring at a time. The crest is a Gaussian SIGMA px wide and loses
   energy as it travels (e^(−age / 3s)), like a real ripple. A dot on
   the crest swells from 1 to 1.8px and brightens, warming toward amber
   after dark. An item is found when a front that left after it was
   reported reaches its distance, so it surfaces exactly under the wave.

   ── GATHERING ────────────────────────────────────────────
   The dots within 2.2 pitches of a find draw 70% of the way in toward
   it and fade over GATHER (0.87s, ease-out), leaving a clean hole the
   face arrives in. Dots never leave their own neighbourhood, so the
   field stays a field.

   ── THE LOOP ENDS ─────────────────────────────────────────
   One frame loop draws the canvas, and only while there is something
   to move: while scanning, then for COAST (1.2s) after it stops, while
   the last waves fade out under an even envelope. Then it stops and
   the field rests, drawn once. Off screen the loop stops (and starts
   again on return); reduced motion sends no waves at all. The canvas
   is redrawn once when the theme changes, so a still field follows
   day and night. */

import "../foundation.css";
import "./discovery-field.css";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { ease, useLatest, useStill } from "../motion";

/** One thing your discovery found. */
export type NearbyItem = {
  id: string;
  name: string;
  /** Metres away: how far from you it sits. */
  distance?: number;
  /** "person" shows the photo (or initials); "device" a device glyph. */
  kind?: "person" | "device";
  /** A square face crop, 144px or more. */
  photo?: string;
  /** Degrees clockwise from the top, if your radio knows it; otherwise seeded from `id`. */
  bearing?: number;
  /** A device's own glyph (20px, drawn in currentColor); a laptop by default. */
  icon?: ReactNode;
};

export type DiscoveryFieldLabels = {
  scanning: string;
  empty: string;
  /** The word after the count. */
  unit: string;
};

export type DiscoveryFieldProps = Omit<ComponentProps<"div">, "children"> & {
  /** What your discovery has found so far. Each surfaces when a wave reaches it. */
  items?: NearbyItem[];
  /** Waves roll out only while true; false lets the last ones fade and shows every item. */
  scanning?: boolean;
  /** `lg` a 300px field with names and the count; `md` an 80px strip for a share sheet. */
  size?: "md" | "lg";
  /** Metres at the edge of the field. */
  range?: number;
  /** The chosen item's id, controlled. */
  selected?: string | null;
  defaultSelected?: string | null;
  /** Fires when a person picks a face, or picks it again to let it go (`null`). */
  onSelectedChange?: (id: string | null, item: NearbyItem | null) => void;
  /** Fires with the item when a person picks a face (not when they let it go): send, pair, invite. */
  onPick?: (item: NearbyItem) => void;
  /** Seconds of finding nothing before the quiet "No one nearby yet". */
  emptyAfter?: number;
  /** The words. */
  labels?: Partial<DiscoveryFieldLabels>;
  /** Your own control at the end of the count row, such as "Share with all" (`lg` only). */
  action?: ReactNode;
};

const WORDS: DiscoveryFieldLabels = { scanning: "Looking nearby…", empty: "No one nearby yet", unit: "nearby" };
/* per size: dot pitch, wave speed (px/s), crest width (px), face (px), field height (px) */
const GRID = { lg: [16, 108, 14, 48, 300], md: [12, 90, 10, 36, 80] } as const;
const WAVE = 2533; // ms between fronts: the board's 76 frames
const FIRST = 270; // ms from the start to the first front: the board's 8 frames
const FADE = 3000; // ms: a crest's energy falls by e every 3s of travel
const GATHER = 870; // ms: the dots near a find draw in and fade
const COAST = 1200; // ms: the last waves fade out after the scan stops
const RAD = Math.PI / 180;

const seed = (s: string) => {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return (h >>> 0) / 2 ** 32;
};

/* where each item sits: on an ellipse inside the field, its radius its distance, nudged clear of earlier ones */
function place(items: NearbyItem[], w: number, h: number, lg: boolean, range: number) {
  const out = new Map<string, { x: number; y: number; d: number }>();
  const [rx, ry, clear] = lg ? [w / 2 - 44, h / 2 - 48, 72] : [w / 2 - 22, 0, 40];
  for (const it of items) {
    let b = it.bearing ?? seed(it.id) * 360;
    const r = it.distance == null ? 0.45 + 0.45 * seed(`${it.id}r`) : 0.3 + 0.7 * Math.min(1, it.distance / range);
    if (!lg) {
      /* the strip is one row on its centre line: the bearing gives the side, the distance how far out; a
         crowded face takes the free place along the row nearest its own (either side), clear of you */
      const x0 = (Math.sin(b * RAD) < 0 ? -1 : 1) * r * rx;
      let dx = x0;
      let miss = Number.POSITIVE_INFINITY;
      for (let c = -Math.floor(rx); c <= rx; c += 2)
        if (
          Math.abs(c) >= 26 &&
          Math.abs(c - x0) < miss &&
          ![...out.values()].some((o) => Math.abs(o.x - (w / 2 + c)) < clear)
        ) {
          dx = c;
          miss = Math.abs(c - x0);
        }
      out.set(it.id, { x: Math.round(w / 2 + dx), y: Math.round(h / 2), d: Math.abs(dx) });
      continue;
    }
    let x = 0;
    let y = 0;
    for (let k = 0; k < 12; k++) {
      x = w / 2 + r * rx * Math.sin(b * RAD);
      y = h / 2 - (lg ? 8 : 0) - r * ry * Math.cos(b * RAD);
      if (![...out.values()].some((o) => Math.hypot(o.x - x, o.y - y) < clear)) break;
      b += 29; // off any round number, so a crowded face never lands back on itself
    }
    out.set(it.id, { x: Math.round(x), y: Math.round(y), d: Math.hypot(x - w / 2, y - h / 2) });
  }
  return out;
}

/* ── the count rolls (POLISH, Number roll) ──
   One shown value travels to the count in ROLL on ease.out, retargeted from where it is, and each place is a wheel
   read from it: the ones turn with it, a place to their left only through the last unit below it, so a carry runs
   leftward after its neighbour. A wheel's strip is 0–9 and 0 again (9 → 0 turns forward), it blurs with its own
   speed (at most 3px, none under 0.15px a frame), and a leading place opens and closes its width on the same clock. */
const ROLL = 420; // ms: a figure's roll
const LINE = 48; // px: the count's line, one cell of a wheel
const WHEEL = "0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0";
/* x → y on the cubic-bezier (x1, y1, x2, y2): Newton on x(t), then y(t) */
const curve = ([x1, y1, x2, y2]: readonly [number, number, number, number]) => {
  const at = (a: number, b: number, t: number) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  return (x: number) => {
    let t = x;
    for (let i = 0; i < 6; i++) {
      const d = (3 * (1 - 3 * x2 + 3 * x1) * t + 2 * (3 * x2 - 6 * x1)) * t + 3 * x1;
      if (Math.abs(d) < 1e-6) break;
      t -= (at(x1, x2, t) - x) / d;
    }
    return at(y1, y2, Math.min(1, Math.max(0, t)));
  };
};
const easeOut = curve(ease.out);
const turnOf = (v: number, p: number) => (p === 1 ? v % 10 : (Math.floor(v / p) % 10) + Math.max(0, (v % p) - (p - 1)));
const lenOf = (n: number) => String(Math.max(0, Math.round(n))).length;

function Count({ n, still }: { n: number; still: boolean }) {
  const box = useRef<HTMLSpanElement>(null);
  const at = useRef(n);
  /* the places on show: as many as the count has, or the figure still rolling down from more */
  const [wide, setWide] = useState(lenOf(n));
  const places = Math.max(wide, lenOf(n));
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const ys = new Map<HTMLElement, number>();
    const paint = (v: number) => {
      for (const w of el.querySelectorAll<HTMLElement>("[data-p]")) {
        const y = -turnOf(v, Number(w.dataset.p)) * LINE;
        const px = Math.abs(y - (ys.get(w) ?? y));
        ys.set(w, y);
        w.style.transform = `translateY(${y}px)`;
        w.style.filter = px < 0.15 ? "" : `blur(${Math.min(3, px).toFixed(2)}px)`;
      }
    };
    const from = at.current;
    if (still || from === n) {
      at.current = n;
      paint(n);
      paint(n); // twice, so no speed is left on the wheels
      setWide(lenOf(n));
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - t0) / ROLL);
      at.current = from + (n - from) * easeOut(k);
      paint(at.current);
      if (k < 1) raf = requestAnimationFrame(step);
      else {
        paint(n);
        setWide(lenOf(n));
      }
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [n, still]);
  return (
    <span className="discovery-field-count">
      <span className="discovery-field-sr">{n}</span>
      <span ref={box} className="discovery-field-wheels" aria-hidden>
        {Array.from({ length: places }, (_, i) => 10 ** (places - 1 - i)).map((p) => (
          <span key={p} className="discovery-field-place" data-on={p === 1 || n >= p || undefined}>
            <span data-p={p}>{WHEEL}</span>
          </span>
        ))}
      </span>
    </span>
  );
}

function Face({ item }: { item: NearbyItem }) {
  return (
    <span className="discovery-field-face">
      {item.kind === "device" ? (
        (item.icon ?? (
          <svg viewBox="0 0 24 24" aria-hidden>
            <path d="M5.5 6.5h13v9h-13zM3.5 18.5h17" />
          </svg>
        ))
      ) : item.photo ? (
        <img src={item.photo} alt="" draggable={false} />
      ) : (
        item.name
          .split(/\s+/)
          .map((w) => w[0])
          .join("")
          .slice(0, 2)
      )}
    </span>
  );
}

export function DiscoveryField({
  items = [],
  scanning = true,
  size = "lg",
  range = 10,
  selected,
  defaultSelected = null,
  onSelectedChange,
  onPick,
  emptyAfter = 6,
  labels,
  action,
  className,
  ref,
  ...rest
}: DiscoveryFieldProps) {
  const L = { ...WORDS, ...labels };
  const still = useStill();
  const lg = size === "lg";
  const [step, speed, sigma, face, height] = GRID[size];
  const root = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);

  const [w, setW] = useState(0);
  const spots = useMemo(() => place(items, w, height, lg, range), [items, w, height, lg, range]);
  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const [found, setFound] = useState<string[]>([]);
  const shown = found.filter((id) => byId.has(id));
  const [own, setOwn] = useState(defaultSelected);
  const pick = selected === undefined ? own : selected;
  const [quiet, setQuiet] = useState(false);

  /* the engine lives outside React: wave start times, when each item was reported and found */
  const S = useRef({
    waves: [] as number[],
    next: 0,
    seen: new Map<string, number>(),
    at: new Map<string, number>(),
    stop: 0,
    moving: false,
    raf: 0,
    away: false,
    ink: ["", ""],
  });
  const live = useLatest({ spots, speed, step, sigma });

  /* one frame: the field, the waves on it, and anything a front reached */
  const paint = (now: number) => {
    const c = cv.current;
    const s = S.current;
    const L2 = live.current;
    if (!c?.width) return false;
    const x2 = c.getContext("2d") as CanvasRenderingContext2D;
    const dpr = c.width / c.clientWidth;
    const cw = c.clientWidth;
    const ch = c.clientHeight;
    const env = s.moving ? 1 : Math.max(0, 1 - (now - s.stop) / COAST);
    if (s.moving && now >= s.next) {
      s.waves.push(s.next);
      s.next += WAVE;
    }
    s.waves = s.waves.filter((t) => now - t < 3 * FADE);
    /* a front that left after the report reaches the item: found, here and now */
    const hit: string[] = [];
    for (const [id, t] of s.seen)
      if (!s.at.has(id)) {
        const d = L2.spots.get(id)?.d ?? 0;
        if (s.waves.some((t0) => t0 + (d / L2.speed) * 1000 >= t && now >= t0 + (d / L2.speed) * 1000)) {
          s.at.set(id, now);
          hit.push(id);
        }
      }
    if (hit.length) queueMicrotask(() => setFound((f) => [...new Set([...f, ...hit])]));
    x2.setTransform(dpr, 0, 0, dpr, 0, 0);
    x2.clearRect(0, 0, cw, ch);
    const near = [...s.at].map(([id, t]) => [L2.spots.get(id), Math.min(1, (now - t) / GATHER)] as const);
    for (let y = L2.step / 2; y < ch; y += L2.step)
      for (let x = L2.step / 2; x < cw; x += L2.step) {
        const d = Math.hypot(x - cw / 2, y - ch / 2);
        let crest = 0;
        for (const t0 of s.waves) {
          const age = now - t0;
          if (age > 0)
            crest = Math.max(crest, Math.exp(-(((d - (age / 1000) * L2.speed) / L2.sigma) ** 2) - age / FADE));
        }
        crest *= env;
        let gx = x;
        let gy = y;
        let fade = 1;
        for (const [p, k] of near)
          if (p && Math.hypot(x - p.x, y - p.y) < L2.step * 2.2) {
            const g = 1 - (1 - k) ** 3;
            gx = x + (p.x + (x - p.x) * 0.3 - x) * g;
            gy = y + (p.y + (y - p.y) * 0.3 - y) * g;
            fade = 1 - g;
          }
        if (fade <= 0) continue;
        x2.beginPath();
        x2.arc(gx, gy, 1 + crest * 0.8, 0, 7);
        x2.globalAlpha = (0.16 + crest * 0.4) * fade;
        x2.fillStyle = s.ink[0] as string;
        x2.fill();
        if (crest > 0.04) {
          x2.globalAlpha = crest * 0.6 * fade;
          x2.fillStyle = s.ink[1] as string;
          x2.fill();
        }
      }
    return s.moving || env > 0 || near.some(([, k]) => k < 1);
  };
  const run = () => {
    const s = S.current;
    if (s.raf || s.away) return;
    const tick = (now: number) => {
      s.raf = paint(now) ? requestAnimationFrame(tick) : 0;
    };
    s.raf = requestAnimationFrame(tick);
  };

  /* the latest paint and run, for effects and observers that outlive a render */
  const fx = useLatest({ paint, run });

  /* size the canvas to its box in device pixels, read the colours, and redraw on a theme change */
  useEffect(() => {
    const el = root.current;
    const c = cv.current;
    if (!el || !c) return;
    const s = S.current;
    const read = () => {
      const cs = getComputedStyle(el);
      s.ink = [cs.getPropertyValue("--discovery-field-dot"), cs.getPropertyValue("--discovery-field-crest")];
      fx.current.paint(performance.now());
    };
    const fit = () => {
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.round(c.clientWidth * dpr);
      c.height = Math.round(c.clientHeight * dpr);
      setW(c.clientWidth);
      read();
    };
    const ro = new ResizeObserver(fit);
    ro.observe(c);
    const io = new IntersectionObserver(([e]) => {
      s.away = !e?.isIntersecting;
      if (s.away) {
        cancelAnimationFrame(s.raf);
        s.raf = 0;
      } else fx.current.run();
    });
    io.observe(el);
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    const mq = matchMedia("(prefers-color-scheme: dark)");
    mq.addEventListener("change", read);
    return () => {
      ro.disconnect();
      io.disconnect();
      mo.disconnect();
      mq.removeEventListener("change", read);
      cancelAnimationFrame(s.raf);
      s.raf = 0;
    };
  }, [fx]);

  /* scanning starts the waves; stopping lets them fade; reported items are noted, or shown at once when stopped */
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new width `w` is a trigger too: the field repaints at its new size
  useEffect(() => {
    const s = S.current;
    const now = performance.now();
    const moving = scanning && !still;
    if (moving && !s.moving) s.next = now + FIRST;
    if (!moving && s.moving) s.stop = now;
    s.moving = moving;
    const show: string[] = [];
    for (const i of items) {
      if (!s.seen.has(i.id)) s.seen.set(i.id, now);
      if (!moving && !s.at.has(i.id)) {
        s.at.set(i.id, s.raf ? now : Number.NEGATIVE_INFINITY); // gather only while the loop still runs
        show.push(i.id);
      }
    }
    const t = show.length ? window.setTimeout(() => setFound((f) => [...new Set([...f, ...show])])) : 0;
    if (moving) fx.current.run();
    else fx.current.paint(now);
    return () => window.clearTimeout(t);
  }, [items, scanning, still, w, fx]);

  /* nothing yet: after `emptyAfter` seconds say so, quietly */
  const none = shown.length === 0;
  useEffect(() => {
    if (!none || !scanning) return;
    const t = window.setTimeout(() => setQuiet(true), emptyAfter * 1000);
    return () => {
      window.clearTimeout(t);
      setQuiet(false);
    };
  }, [none, scanning, emptyAfter]);

  const choose = (id: string) => {
    const next = pick === id ? null : id;
    const item = next ? (byId.get(next) ?? null) : null;
    setOwn(next);
    onSelectedChange?.(next, item);
    if (item) onPick?.(item);
  };

  return (
    <div
      {...rest}
      ref={root}
      data-mu
      data-slot="discovery-field"
      data-size={size}
      data-state={scanning ? "scanning" : "idle"}
      data-found={shown.length}
      data-selected={pick ?? undefined}
      data-empty={(none && (quiet || !scanning)) || undefined}
      className={cn("discovery-field", className)}
      style={
        { "--discovery-field-h": `${height}px`, "--discovery-field-face": `${face}px`, ...rest.style } as CSSProperties
      }
    >
      <div className="discovery-field-pool">
        <canvas ref={cv} aria-hidden className="discovery-field-dots" />
        <i aria-hidden className="discovery-field-you" />
        {shown.map((id) => {
          const it = byId.get(id) as NearbyItem;
          const p = spots.get(id);
          return (
            <button
              key={id}
              type="button"
              className="discovery-field-spot"
              style={{ left: p?.x, top: p?.y }}
              aria-pressed={pick === id}
              aria-label={lg ? undefined : it.name}
              onClick={() => choose(id)}
            >
              <Face item={it} />
              {lg && <span className="discovery-field-name">{it.name}</span>}
            </button>
          );
        })}
      </div>
      <div className="discovery-field-read" role="status">
        <Count n={shown.length} still={still} />
        <span>{L.unit}</span>
        {none && <span className="discovery-field-note">{quiet || !scanning ? L.empty : L.scanning}</span>}
        {lg && action && <span className="discovery-field-action">{action}</span>}
      </div>
    </div>
  );
}
