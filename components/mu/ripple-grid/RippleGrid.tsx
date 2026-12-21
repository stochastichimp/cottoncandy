"use client";

/* ══ Ripple grid ═════════════════════════════════════════════
   Version 2026-11-28: wired to the host (see the README's Changelog).
   A field of fine plus marks breathes outward from its centre while something loads.

   One idea: a ripple on still water, drawn in plus marks. A single
   wave leaves the centre and spreads ring by ring; marks swell and
   brighten on its crest and sink and dim in its trough, and the crest
   loses a little energy as it travels. It never rests, and never
   hitches: it is one continuous wave.

   ── CENTRE AND RINGS ─────────────────────────────────────
   The centre is the geometric centre of the field, not a mark: with an
   even count it lies between the middle four. Each mark's delay is its
   straight-line distance from that point, in pitches, minus the
   nearest mark's distance (so the middle starts at once). Marks at the
   same distance share a phase exactly, which quantises the field into
   rings: 6 for the default 6×6, and the front is round, not square.

   ── SEAMLESS LOOP ────────────────────────────────────────
   Every mark is one CSS keyframe loop with the same period, beginning
   and ending on the trough, offset by its delay. The field is periodic
   by construction: there is no loop point to hide. The delays are
   positive, so a mark holds the trough until its first beat, and the
   first crest is born at the centre on mount. The wave runs on the
   compositor (transform and opacity), with no JavaScript per frame
   and no colour animated, `accent` included (see LIGHT AFTER DARK).

   ── NUMBERS ──────────────────────────────────────────────
   Period 1.5s and a step of 0.5s per pitch: a wavelength of 3 pitches,
   so a 6×6 field shows one ring of light at a time. Trough 0.78 / 22%,
   crest 1.28 / 100% at the centre falling to 1.10 / 70% at the corners.
   The timings live in ripple-grid.css.

   ── SIZES (the shared loader scale) ───────────────────────
   xs 1em of the text snapped to 4px (12 / 16 / 20), sm 16 (a
   button's icon slot), md 32 (a card), lg 64 (a section), xl 160 (a
   hero): the same px per step as every loader. Each size has its
   own whole-pixel field, mark and stroke sharing parity so every
   bar sits centred on a pixel: xs/sm 3×3 (pitch 6, mark 3; 4/3 at
   12px, 7/5 at 20px), md 4×4 (9, 5), lg 6×6 (11, 5), xl 6×6 (28,
   14, stroke 2). Small sizes get fewer, larger marks so the wave
   still reads. The field is centred in the box; at md and up the
   inset is whole pixels, at the inline sizes half a pixel, and the
   field nudges itself (under one device pixel) onto the device grid.

   ── LIGHT AFTER DARK ─────────────────────────────────────
   On a dark ground the crest gives off a faint light: each mark
   carries one soft copy of itself behind its ink (its bars with a
   box-shadow halo, painted once), whose opacity runs the mark's own
   loop but stays dark until the crest, so only the moving ring
   glows. Compositor only: no filter, no paint per frame. By day
   paper does not glow, so the copy is not drawn, nor at xs/sm. `accent`
   tints the crest only: its ink by day (resting marks stay pure ink),
   its light after dark (the ink stays white-hot, as a lit filament does).
   By day that tint is three copies of the mark, in the ink, the
   half-way colour and the accent, cross-fading by opacity on the
   mark's clock and added as light (plus-lighter), so the weights sum
   to one at every edge: no colour animates, so nothing restyles or
   repaints per frame.

   ── ARRIVE AND LEAVE ──────────────────────────────────────
   It arrives from a 4px blur over --mu-enter, with no travel. On
   `done` the wave keeps travelling for --mu-morph (its coast) while the
   field leaves over its last --mu-fast, then the loop stops and `onExited` fires,
   so the host removes it with no jump. Its box is reserved from the
   first frame, so it never shifts the layout.

   ── IN A SENTENCE, A BUTTON, A CARD ───────────────────────
   The root is a <span> (inline-flex) and everything in it is phrasing
   content (spans, i and b), so it is valid HTML inside a <p>, a
   <button> or a <label>. A <div> root there is closed out of the <p>
   by the HTML parser, and the server's markup no longer matches the
   client's (React #418). In a line of text the field is centred on it
   (vertical-align: middle) and stays inside a body line (14/20,
   16/24); a line set tighter than about 1.3 grows a little, as it would
   for any 1em box. With a caption the caption carries the baseline.

   ── QUIET BY DESIGN ──────────────────────────────────────
   Pauses (holding its phase) while out of view. Reduced motion keeps
   no travel and no swell: the whole field breathes its opacity
   together. A loader is heard for its whole wait, so it has no sound. */

import "../foundation.css";
import "./ripple-grid.css";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { durationOf, useLatest } from "../motion";

export type RippleGridProps = Omit<ComponentProps<"span">, "children" | "role"> & {
  /** The shared loader scale: xs 1em of the text (16px in body text), sm 16 (a button), md 32 (a card), lg 64 (a section), xl 160 (a hero). */
  size?: "xs" | "sm" | "md" | "lg" | "xl";
  /** True when the work is finished: the field fades as its wave travels on, then `onExited` fires. */
  done?: boolean;
  /** Tint the crest with the accent (`--mu-signal`): its ink by day, its light after dark. The rest stays in the text colour. */
  accent?: boolean;
  /** Visible text: beside the marks at xs/sm, below them (muted) at md and up. It is also what a screen reader hears. */
  caption?: ReactNode;
  /** What a screen reader hears while it runs, when there is no caption. */
  label?: string;
  /** What a screen reader hears once `done`. */
  doneLabel?: string;
  /** Called once the exit has finished, so the host can remove it. */
  onExited?: () => void;
};

/* marks per side, by size: fewer, larger marks when small */
const COUNT = { xs: 3, sm: 3, md: 4, lg: 6, xl: 6 } as const;

export function RippleGrid({
  size = "md",
  done = false,
  accent = false,
  caption,
  label = "Loading",
  doneLabel = "Loaded",
  onExited,
  className,
  ref,
  ...rest
}: RippleGridProps) {
  const n = COUNT[size] ?? 4;

  const marks = useMemo(() => {
    const c = (n - 1) / 2; // the geometric centre, in pitches
    const off = c % 1; // 0.5 when n is even: the middle four sit half a pitch away on each axis
    const near = Math.hypot(off, off);
    const far = Math.hypot(c, c);
    const out: CSSProperties[] = [];
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        const d = Math.hypot(x - c, y - c) - near;
        out.push({
          "--ripple-grid-x": x,
          "--ripple-grid-y": y,
          "--ripple-grid-d": +d.toFixed(3),
          "--ripple-grid-fall": +(d / (far - near)).toFixed(3),
        } as CSSProperties);
      }
    return out;
  }, [n]);

  /* out of view, the loop holds its phase and costs nothing */
  const root = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLSpanElement, []);
  const field = useRef<HTMLSpanElement>(null);
  const [away, setAway] = useState(false);
  useEffect(() => {
    const el = root.current;
    const box = field.current;
    if (!el || !box) return;
    /* whole device pixels wherever the host puts it, and at xs the
       field that fits the text's size (12, 16 or 20px) */
    const snap = () => {
      const r = box.getBoundingClientRect();
      const d = window.devicePixelRatio || 1;
      /* the first mark's corner, inset included (half a pixel at the inline sizes), without the old nudge */
      const m = box.firstElementChild;
      const cs = m ? getComputedStyle(m) : null;
      const nx = Number.parseFloat(box.style.getPropertyValue("--ripple-grid-nx")) || 0;
      const ny = Number.parseFloat(box.style.getPropertyValue("--ripple-grid-ny")) || 0;
      const x = r.left + (cs ? Number.parseFloat(cs.left) - nx : 0);
      const y = r.top + (cs ? Number.parseFloat(cs.top) - ny : 0);
      box.style.setProperty("--ripple-grid-nx", `${(Math.round(x * d) - x * d) / d}px`);
      box.style.setProperty("--ripple-grid-ny", `${(Math.round(y * d) - y * d) / d}px`);
      const fit = box.offsetWidth; // the layout box: a rect would include a scaled ancestor
      if (fit === 12 || fit === 20) el.setAttribute("data-fit", String(fit));
      else el.removeAttribute("data-fit");
    };
    const io = new IntersectionObserver(([e]) => {
      if (!e) return;
      setAway(!e.isIntersecting);
      if (e.isIntersecting) snap();
    });
    const ro = new ResizeObserver(snap);
    io.observe(el);
    ro.observe(box);
    if (el.parentElement) ro.observe(el.parentElement);
    /* a reflow of the page can move it by a fraction without resizing it or its parent */
    ro.observe(document.body);
    window.addEventListener("resize", snap);
    document.fonts?.ready.then(snap);
    return () => {
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("resize", snap);
    };
  }, []);

  /* done: the wave runs on for --mu-morph, the field leaving over its last --mu-fast; then the loop stops */
  const exited = useLatest(onExited);
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    if (!done) {
      el.removeAttribute("data-idle");
      return;
    }
    const t = window.setTimeout(
      () => {
        el.setAttribute("data-idle", "");
        exited.current?.();
      },
      durationOf(el, "--mu-morph", 300),
    );
    return () => window.clearTimeout(t);
  }, [done, exited]);

  return (
    <span
      {...rest}
      ref={root}
      data-mu
      data-slot="ripple-grid"
      data-size={size}
      data-accent={accent || undefined}
      data-caption={caption != null || undefined}
      data-paused={away || undefined}
      data-done={done || undefined}
      role="status"
      aria-live="polite"
      className={cn("ripple-grid", className)}
    >
      <span ref={field} aria-hidden className="ripple-grid-field" style={{ "--ripple-grid-count": n } as CSSProperties}>
        {marks.map((style, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: the field is a fixed grid; a mark's index is its place
          <i key={i} className="ripple-grid-mark" style={style}>
            <b className="ripple-grid-glow" />
            {accent && <b className="ripple-grid-tint" data-ink />}
            {accent && <b className="ripple-grid-tint" data-half />}
            {accent && <b className="ripple-grid-tint" />}
          </i>
        ))}
      </span>
      {caption != null && <span className="ripple-grid-caption">{caption}</span>}
      {(done || caption == null) && <span className="sr-only">{done ? doneLabel : label}</span>}
    </span>
  );
}
