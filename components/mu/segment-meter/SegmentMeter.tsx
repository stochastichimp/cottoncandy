"use client";

/* ══ Segment meter · Meter family ════════════════════════════════
   Counted units as a row of lamps in a pill groove: credits by week,
   seats, password strength. Each segment is a lamp that warms up one
   after the other when the value rises; point at one (or focus it) and
   its detail shows above it.

   Geometry (the meter family's): one pill body
   in three sizes, lg 50 (--mu-control-lg), md 16, sm 8. Lamps sit inset
   4 (lg) or 2, with gap = inset, so the end lamps' outer radius is
   h/2 − inset (concentric with the groove) and inner corners are 6 (lg)
   or 2. Lamp widths are whole pixels: the bar's width is read once per
   resize and split into floor((w − 2i − (n−1)g) / n), the remainder one
   pixel each to the first lamps, so every edge lands on a device pixel.

   Light, not fill: a lamp's light is its opacity (the share of the unit
   it holds, so 7,420 of 10,000 lights seven lamps and the eighth at
   0.42); it never overshoots. Only light may: a flash of white over a
   lamp as it comes on (CSS, segment-meter.css). One colour for every lit
   lamp, chosen by the tone's band, crossfades over --mu-morph.

   Motion: lamps warm in order, STEP apart, from the last lit one, so a
   small change answers at once and a big one walks. The figure is an
   odometer driven by one motion value on a spring as long as the walk
   (each place rolls, a higher place only while the one below passes 9).
   At rest nothing runs. Hover reveal waits OPEN and leaves after CLOSE
   (LOG hover-intent); focus and touch show it at once. */

import "../foundation.css";
import "./segment-meter.css";
import { animate, useInView, useMotionValue, useMotionValueEvent } from "motion/react";
import {
  type ComponentProps,
  type CSSProperties,
  type PointerEvent,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { useStill } from "../motion";

export type SegmentTone = "heat" | "status" | "usage";
export type SegmentSize = "lg" | "md" | "sm";

export type SegmentMeterProps = Omit<ComponentProps<"div">, "children" | "role"> & {
  /** The count shown, 0–max. */
  value: number;
  /** The full count. */
  max?: number;
  /** How many lamps. */
  segments?: number;
  /** lg 50px (a hero), md 16px (a settings row), sm 8px (a table cell). */
  size?: SegmentSize;
  /** The light ramp: heat (ember, amber, warm white), status (full is good: ember, amber, mint), usage (full is bad). */
  tone?: SegmentTone;
  /** Detail for a lamp, shown on hover or focus ("Week 5 · 1,060 used"). Lamps are focusable only with it. */
  describe?: (index: number) => string;
  /** The lamp whose detail shows (controlled); null for none. */
  active?: number | null;
  onActiveChange?: (active: number | null) => void;
  /** The label above the figure; with it the meter shows its reading (label, figure, unit, status). */
  label?: string;
  /** Words after the figure ("/ 10k"). */
  unit?: string;
  /** The line under the figure, in words ("Resets in 9 days"). */
  status?: string;
  /** The 0 · 25 · 50 · 75 · 100 scale under the body. */
  scale?: boolean;
  /** What a screen reader hears: "{value} of {max}". */
  valueText?: string;
  locale?: string;
};

const LINE = 72; // the figure's line: 64px numerals on a whole-pixel line (1.1 would land on a half)
const STEP = 90; // ms between lamps warming up: ten lamps walk in under a second
const OPEN = 120; // ms a pointer rests before the detail shows
const CLOSE = 200; // ms the detail stays after the pointer leaves, so crossing a gap never closes it
const INSET = { lg: 4, md: 2, sm: 2 } as const; // inset of the lamps, and the gap between them

export function SegmentMeter({
  value,
  max = 100,
  segments = 10,
  size = "lg",
  tone = "heat",
  describe,
  active,
  onActiveChange,
  label,
  unit,
  status,
  scale,
  valueText = "{value} of {max}",
  locale,
  className,
  style,
  ref,
  ...rest
}: SegmentMeterProps) {
  const still = useStill();
  const root = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const fig = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const tip = useId();
  const n = Math.max(1, Math.round(segments));
  const top = Math.max(1, max);
  const v = Math.min(top, Math.max(0, Number.isFinite(value) ? value : 0));
  /* the idea plays once, when half in view; until then the lamps are dark */
  const seen = useInView(root, { once: true, amount: 0.5 });
  const shown = seen ? v : 0;
  /* the last two values shown, so the walk starts from the last lit lamp */
  const [pair, setPair] = useState<[number, number]>([shown, shown]);
  if (pair[1] !== shown) setPair([pair[1], shown]);
  const from = (pair[0] / top) * n;
  const to = (shown / top) * n;
  const f = shown / top;
  const band = f < 0.35 ? 0 : f < 1 ? 1 : 2;

  /* whole-pixel lamp widths */
  const [cols, setCols] = useState<string>();
  const inset = INSET[size];
  useEffect(() => {
    const el = bar.current;
    if (!el) return;
    const fit = () => {
      const room = el.offsetWidth - (n + 1) * inset;
      const w = Math.floor(room / n);
      const extra = room - w * n;
      setCols(Array.from({ length: n }, (_, k) => `${w + (k < extra ? 1 : 0)}px`).join(" "));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [n, inset]);

  /* the figure: one value, on a spring as long as the lamps' walk */
  const mv = useMotionValue(shown);
  useEffect(() => {
    const walk = Math.max(1, Math.abs(to - from)) * STEP;
    const run = animate(
      mv,
      shown,
      still ? { duration: 0 } : { type: "spring", visualDuration: walk / 1000, bounce: 0 },
    );
    return () => run.stop();
  }, [mv, shown, still, from, to]);
  const places = Math.max(String(Math.round(top)).length, 1);
  const sep = (1000).toLocaleString(locale).replace(/\d/g, "");
  const roll = (x: number) => {
    fig.current?.querySelectorAll<HTMLElement>("[data-p]").forEach((s) => {
      const p = Number(s.dataset.p);
      const u = 10 ** p;
      const carry = p ? Math.max(0, (x % u) - (u - 1)) : x - Math.floor(x);
      s.hidden = p > 0 && x < u;
      (s.firstChild as HTMLElement).style.transform = `translateY(${-((Math.floor(x / u) % 10) + carry) * LINE}px)`;
    });
  };
  useMotionValueEvent(mv, "change", roll);
  useEffect(() => roll(mv.get()));

  /* the detail: controlled or the item's own */
  const [own, setOwn] = useState<number | null>(null);
  const act = active !== undefined ? active : own;
  const timer = useRef(0);
  const pick = (k: number | null) => {
    clearTimeout(timer.current);
    if (k === act) return;
    setOwn(k);
    onActiveChange?.(k);
  };
  const later = (k: number | null, ms: number) => {
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => pick(k), ms);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  const words = valueText
    .replace("{value}", Math.round(v).toLocaleString(locale))
    .replace("{max}", top.toLocaleString(locale));
  const Lamp = describe ? "button" : "span";

  return (
    <div
      {...rest}
      ref={root}
      data-mu
      data-slot="segment-meter"
      data-size={size}
      data-tone={tone}
      data-band={band}
      data-full={v >= top || undefined}
      className={cn("segment-meter", className)}
      style={style}
    >
      {label && (
        <div className="sgm-head">
          <div className="sgm-label">{label}</div>
          <div className="sgm-reading" aria-hidden>
            <span ref={fig} className="sgm-fig">
              {Array.from({ length: places }, (_, i) => {
                const p = places - 1 - i;
                return (
                  <span key={p} data-p={p} className="sgm-place">
                    <span className="sgm-strip">
                      {"01234567890".split("").map((d, j) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: the strip's rows never reorder
                        <span key={j}>{d}</span>
                      ))}
                    </span>
                    {p > 0 && p % 3 === 0 && <span className="sgm-sep">{sep}</span>}
                  </span>
                );
              })}
            </span>
            {unit && <span className="sgm-unit">{unit}</span>}
          </div>
          {status && <div className="sgm-status">{status}</div>}
        </div>
      )}
      {/* biome-ignore lint/a11y/noStaticElementInteractions: the lamps inside are the controls; the bar only roves between them and closes the detail */}
      <div
        ref={bar}
        className="sgm-bar"
        data-active={act ?? undefined}
        style={cols ? { gridTemplateColumns: cols } : undefined}
        onPointerLeave={describe ? () => later(null, CLOSE) : undefined}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) pick(null);
        }}
        onKeyDown={(e) => {
          const to = { ArrowRight: (act ?? 0) + 1, ArrowLeft: (act ?? 0) - 1, Home: 0, End: n - 1 }[e.key];
          if (!describe || to === undefined) return;
          e.preventDefault();
          e.currentTarget.querySelectorAll("button")[(to + n) % n]?.focus();
        }}
      >
        {/* biome-ignore lint/a11y/useSemanticElements: a native <meter> can't be the drawn groove; the lamps are its picture */}
        <i
          className="sgm-groove"
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={top}
          aria-valuenow={v}
          aria-valuetext={words}
        />
        <i className="sgm-floor" aria-hidden style={{ "--f": f } as CSSProperties} />
        {Array.from({ length: n }, (_, k) => {
          const b = Math.min(1, Math.max(0, to - k));
          const was = Math.min(1, Math.max(0, from - k));
          const d =
            still || b === was ? 0 : to > from ? (k - Math.floor(from)) * STEP : (Math.ceil(from) - 1 - k) * (STEP / 2);
          const own = describe
            ? {
                type: "button" as const,
                tabIndex: k === (act ?? 0) ? 0 : -1,
                "aria-label": describe(k),
                onFocus: () => pick(k),
                onPointerEnter: (e: PointerEvent) => {
                  if (e.pointerType === "touch") return;
                  if (act == null) later(k, OPEN);
                  else pick(k);
                },
                onPointerDown: (e: PointerEvent) => {
                  if (e.pointerType === "touch") pick(act === k ? null : k);
                },
              }
            : { "aria-hidden": true };
          return (
            <Lamp
              // biome-ignore lint/suspicious/noArrayIndexKey: lamps are places, they never reorder
              key={k}
              {...own}
              className="sgm-seg"
              data-on={b > 0 || undefined}
              data-pick={act === k || undefined}
              style={{ "--b": b, "--d": `${Math.max(0, d)}ms` } as CSSProperties}
            >
              <i />
            </Lamp>
          );
        })}
        {describe && act != null && (
          <span
            id={tip}
            aria-hidden
            className="sgm-tip"
            style={
              {
                /* the lamp's centre: inset + k lamps and gaps + half a lamp */
                left: `calc(${inset * (act + 1)}px + (100% - ${(n + 1) * inset}px) * ${(act + 0.5) / n})`,
                "--x": (act + 0.5) / n,
              } as CSSProperties
            }
          >
            {describe(act)}
          </span>
        )}
      </div>
      {scale && (
        <div className="sgm-scale" aria-hidden>
          {[0, 25, 50, 75, 100].map((s) => (
            <span key={s} style={{ "--s": s / 100 } as CSSProperties}>
              {s}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
