"use client";

/* ══ Plasma slider ═════════════════════════════════════════════
   A soft-rubber slider whose insert is plasma light: drag it and its
   colour runs from ember to amber to mint with the value. The meter
   family's free input (column 3, "Slider", of the locked meter family): a moulded
   rubber pill groove, a milky silicone insert filled with turbulent
   light whose temperature follows the value, and a rubber nub that
   squashes while it is held.

   Geometry (the family's, by `size`): the groove is a pill, lg 50
   (--mu-control-lg), md 16, sm 8; the insert sits inset 4 (lg) or 2
   with radius h/2 − inset, so every curve is concentric. The nub is
   20 wide at lg (10 below) and overhangs the groove by 6 (lg) or 3
   top and bottom; its centre runs from the insert's left end to its
   right end, kept inside the item's box (from max(inset, nub / 2) at
   each end, so the nub never scrolls a page sideways). The box is at least
   --mu-hit tall, and the native range input fills it: that is the 44px
   target, the keyboard stop and the form value.

   One value, two writers: `pos` (0–100, MOTION: springs in 0–100) is
   what the hand and the springs write; the nub, the window over the
   insert and the light are painted from its change events, never from
   a render. The value is decided under the finger (snapped to `step`)
   while the nub tracks the finger exactly; on release it glides to the
   step on spring.glide (no overshoot: the fill shows a value). A drag
   moves by the hand's travel from where the nub is, so it never jumps
   on the first move; a press that travels under SLOP is a click, and
   glides the nub to the press. Keys step within --mu-press.

   The fill without paint per frame: the insert's light is a canvas in
   the groove's own coordinates, seen through a window (the insert's
   rounded clip) that slides right by the fill while the canvas slides
   back by the same amount: two transforms, crisp ends at any density
   (LOG still-lining). The canvas is drawn at 1 px per CSS px at lg and
   2 at md and sm: it is all soft light, and 9× fewer pixels at 3× keeps
   a phone at 60 fps (FOUNDATION Canvas: no filter, gradients only).

   Plasma: SPRITES soft ellipses of light (screen) and as many smoke
   streaks (multiply), each riding value noise of one phase `t`, laid
   along the fill, over a base ramp from tone(0.3·f) to tone(f), with
   the family's hot leading edge and specular strip (inset 18% of the
   fill, 18% of the height, the shine at 32%). The phase runs only while
   the value moves; when it stops, the speed falls linearly to 0 over
   COAST frames (1.2 s, ART "motion with mass") and the frame loop ends.
   Off screen, under reduced motion, or at rest, nothing runs: the
   picture holds still. The glow (floor light under the groove, the
   halo round the insert, light bled into the rubber walls) is a second
   half-resolution canvas drawn only when the value changes.

   Colours are the --plasma-slider-* stops in the CSS, read once per
   theme by painting each into one pixel, so any CSS colour works. */

import "../foundation.css";
import "./plasma-slider.css";
import {
  type AnimationPlaybackControls,
  animate,
  cancelFrame,
  domAnimation,
  frame,
  LazyMotion,
  useInView,
  useMotionValue,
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
import { ease, settle, spring, time, useLatest, useStill } from "../motion";

export type PlasmaSliderSize = "sm" | "md" | "lg";
/** status: ember, amber, mint (full is good, as with charge); heat: ember, amber, warm white */
export type PlasmaSliderTone = "status" | "heat";
export type PlasmaSliderMark = number | { value: number; label: string };

export type PlasmaSliderProps = Omit<ComponentProps<"div">, "children" | "defaultValue"> & {
  /** the value, controlled; pair with onValueChange */
  value?: number;
  defaultValue?: number;
  /** every change a person makes, as it is made (each step crossed in a drag) */
  onValueChange?: (value: number) => void;
  /** the value a person settled on: on release, a click or a key (save here; the host shows the save's state) */
  onValueCommit?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  size?: PlasmaSliderSize;
  tone?: PlasmaSliderTone;
  /** dots in the groove: a count spread from min to max, or the values (with labels); labels show on hover and focus */
  marks?: number | PlasmaSliderMark[];
  /** labels always printed 12px under the groove */
  scale?: PlasmaSliderMark[];
  /** the words for a value: a template ("{value}%") or a function; aria-valuetext and the labels */
  format?: string | ((value: number) => string);
  /** the accessible name */
  label?: string;
  name?: string;
  disabled?: boolean;
};

/* h, inset, nub width (FOUNDATION geometry; the family's lg / md / sm) */
const GEO = { lg: [50, 4], md: [16, 2], sm: [8, 2] } as const;
const SLOP = 3; // px a press may travel and still be a click
const COAST = 72; // frames at 60 fps: the turbulence coasts to still in 1.2 s
const SPRITES = 7; // light sprites along a full insert: one per 60px of the locked 400px hero
const GLOW_K = 0.5; // glow canvas px per CSS px: it is all blur
/* palette order: the stops' names in the CSS */
const NAMES = ["ember", "amber", "straw", "mint", "sea", "cream", "white", "smoke", "shine"];
/* [at, palette index]: status ember 0 → amber .35 → straw .62 → mint .82 → sea 1 (the locked film's ramp);
   heat ember → amber → cream → warm white in even thirds */
const RAMPS = {
  status: [
    [0, 0],
    [0.35, 1],
    [0.62, 2],
    [0.82, 3],
    [1, 4],
  ],
  heat: [
    [0, 0],
    [0.33, 1],
    [0.67, 5],
    [1, 6],
  ],
};

const nth = (a: number[] | undefined, n: number) => a?.[n] ?? 0;
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const hash = (i: number) => {
  const s = Math.sin(i * 127.1) * 43758.5453;
  return s - Math.floor(s);
};
/* value noise in −1..1, smooth between whole steps */
const noise = (x: number) => {
  const i = Math.floor(x);
  const u = x - i;
  const s = u * u * (3 - 2 * u);
  return (hash(i) * (1 - s) + hash(i + 1) * s) * 2 - 1;
};
/* a colour for the canvas from 0–255 channels; alpha scales the stop's own */
const hex = (c: number[], a = 1) =>
  `#${[...c.slice(0, 3), a * (c[3] ?? 255)].map((n) => Math.round(n).toString(16).padStart(2, "0")).join("")}`;
type Ctx = CanvasRenderingContext2D;
const ellipse = (x: Ctx, cx: number, cy: number, rx: number, ry: number, turn: number, c: string, c0: string) => {
  x.save();
  x.translate(cx, cy);
  x.rotate(turn);
  x.scale(rx, ry);
  const g = x.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, c);
  g.addColorStop(1, c0);
  x.fillStyle = g;
  x.fillRect(-1, -1, 2, 2);
  x.restore();
};

export function PlasmaSlider({
  value,
  defaultValue,
  onValueChange,
  onValueCommit,
  min = 0,
  max = 100,
  step = 1,
  size = "lg",
  tone = "status",
  marks,
  scale,
  format = "{value}",
  label,
  name,
  disabled,
  className,
  ref,
  ...rest
}: PlasmaSliderProps) {
  const still = useStill();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const track = useRef<HTMLSpanElement>(null);
  const win = useRef<HTMLSpanElement>(null);
  const plasma = useRef<HTMLCanvasElement>(null);
  const glow = useRef<HTMLCanvasElement>(null);
  const car = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const inView = useInView(root);

  const span = max - min || 1;
  const stp = step > 0 ? step : span / 100;
  const toF = (v: number) => clamp((v - min) / span);
  const snap = (f: number) => +Math.min(max, min + Math.round((clamp(f) * span) / stp) * stp).toFixed(10);
  const fmt = (v: number) => (typeof format === "function" ? format(v) : format.replace("{value}", `${v}`));
  const [h, inset] = GEO[size];
  const ih = h - 2 * inset;

  const [own, setOwn] = useState(defaultValue ?? min);
  const val = value ?? own;
  const [held, setHeld] = useState(false);
  const cur = useRef(val);
  const pos = useMotionValue(toF(val) * 100);
  const anim = useRef<AnimationPlaybackControls>(null);
  const drag = useRef<{ x: number; f: number; v: number; l: number; w: number; moved?: boolean } | null>(null);
  const run = useRef({ e: 0, t: 0, on: false, moved: false, dirty: true });
  const pal = useRef<number[][]>([]);
  const live = useLatest({ still, inView, tone, onValueChange, onValueCommit });
  /* the first paint's transforms, from the first value; afterwards only place() writes them */
  const [f0] = useState(() => toF(val) * 100);

  const set = (v: number, commit?: boolean) => {
    if (v !== cur.current) {
      cur.current = v;
      setOwn(v);
      live.current.onValueChange?.(v);
    }
    if (commit) live.current.onValueCommit?.(v);
  };
  const glide = (v: number, how: object = spring.glide) => {
    anim.current?.stop();
    anim.current = animate(pos, toF(v) * 100, settle(live.current.still, how as typeof spring.glide));
  };

  /* ── light ── */
  const ramp = (x: number, a = 1) => {
    const s = RAMPS[live.current.tone];
    let j = 1;
    while (j < s.length - 1 && x > nth(s[j], 0)) j++;
    const p = nth(s[j - 1], 0);
    const u = clamp((x - p) / (nth(s[j], 0) - p));
    const A = pal.current[nth(s[j - 1], 1)];
    const B = pal.current[nth(s[j], 1)];
    return hex(
      [0, 1, 2].map((n) => nth(A, n) + (nth(B, n) - nth(A, n)) * u),
      a,
    );
  };
  const drawPlasma = (f: number) => {
    const c = plasma.current;
    const x = c?.getContext("2d");
    if (!c || !x) return;
    const { width: W, height: H } = c;
    const F = Math.max(H, f * W);
    const t = run.current.t;
    const [, , , , , , , smoke = [], shine = []] = pal.current;
    x.globalCompositeOperation = "source-over";
    const g = x.createLinearGradient(0, 0, F, 0);
    g.addColorStop(0, ramp(f * 0.3));
    g.addColorStop(1, ramp(f));
    x.fillStyle = g;
    x.fillRect(0, 0, W, H);
    if (H < 6) return; // sm: a thread of light, no weather
    x.globalCompositeOperation = "screen";
    for (let k = 0; k < SPRITES; k++) {
      const r = H * (0.7 + hash(k * 7.31 + 1.7) * 0.4);
      const at = clamp(f * (0.4 + (k / SPRITES) * 0.7));
      ellipse(
        x,
        (0.06 + (k / SPRITES) * 0.95 + noise(t / 50 + k * 3) * 0.06) * F,
        H / 2 + noise(t / 22 + k * 7) * H * 0.3,
        r,
        r * 0.5,
        noise(t / 40 + k) * 0.6,
        ramp(at, 0.85),
        ramp(at, 0),
      );
    }
    x.globalCompositeOperation = "multiply";
    for (let k = 0; k < SPRITES; k++)
      ellipse(
        x,
        (0.1 + (k / SPRITES) * 0.85) * F + noise(t / 30 + k * 2) * H * 0.5 + H * 0.6,
        H / 2 + noise(t / 25 + k * 4) * H * 0.3,
        H * 0.7,
        H * 0.22,
        noise(t / 35 + k * 6) * 0.5,
        hex(smoke),
        hex(smoke, 0),
      );
    /* the hot leading edge, and the key light's specular strip */
    x.globalCompositeOperation = "screen";
    const e = x.createLinearGradient(F - H * 0.4, 0, F, 0);
    e.addColorStop(0, hex(shine, 0));
    e.addColorStop(1, hex(shine, 0.8));
    x.fillStyle = e;
    x.fillRect(F - H * 0.4, H * 0.12, H * 0.4, H * 0.76);
    /* the specular is a soft ellipse that fades at every edge, never a bar */
    x.save();
    x.translate(F / 2, H * 0.18);
    x.scale(F * 0.34, H * 0.13);
    const sp = x.createRadialGradient(0, 0, 0, 0, 0, 1);
    sp.addColorStop(0, hex(shine, 0.32));
    sp.addColorStop(1, hex(shine, 0));
    x.fillStyle = sp;
    x.fillRect(-1, -1, 2, 2);
    x.restore();
  };
  const drawGlow = (f: number) => {
    const c = glow.current;
    const x = c?.getContext("2d");
    if (!c?.offsetWidth || !x) return;
    const k = c.width / c.offsetWidth;
    const my = h;
    const w = c.offsetWidth;
    const fw = Math.max(ih, f * (w - 2 * inset));
    const col = ramp(f);
    x.setTransform(1, 0, 0, 1, 0, 0);
    x.clearRect(0, 0, c.width, c.height);
    x.setTransform(k, 0, 0, k, 0, 0);
    /* the canvas spans the groove's width (a glow past the item's box would scroll a page sideways), h above and below.
       The floor: light thrown on the surface under the groove */
    ellipse(x, inset + fw / 2, my + h * 1.25, fw * 0.45 + h * 0.5, h * 0.75, 0, ramp(f, 0.3), ramp(f, 0));
    /* the halo round the insert (a shadow is the only blur Safari's canvas has) */
    x.shadowColor = col;
    x.shadowBlur = ih * 0.5 * k;
    x.fillStyle = col;
    x.beginPath();
    x.roundRect(inset + ih / 2, my + inset, fw - ih / 2, ih, ih / 2);
    x.fill();
    x.shadowBlur = 0;
    /* light bled into the rubber walls */
    const g = x.createLinearGradient(0, 0, fw + ih, 0);
    g.addColorStop(0, ramp(f * 0.3, 0.22));
    g.addColorStop(fw / (fw + ih), ramp(f, 0.22));
    g.addColorStop(1, ramp(f, 0));
    x.fillStyle = g;
    x.beginPath();
    x.roundRect(0, my, w, h, h / 2);
    x.fill();
  };

  /* ── one frame on motion's render step, so the light lands with the nub (LOG paint-in-render-step) ── */
  const tick = ({ delta }: { delta: number }) => {
    const s = run.current;
    const L = live.current;
    const dt = Math.min(2.5, delta / 16.67);
    s.e = L.still ? 0 : s.moved ? 1 : Math.max(0, s.e - dt / COAST);
    s.moved = false;
    s.t += s.e * dt * 0.5;
    if (pal.current.length) {
      const f = pos.get() / 100;
      drawPlasma(f);
      if (s.dirty) drawGlow(f);
      s.dirty = false;
    }
    if (!s.e || !L.inView) {
      cancelFrame(tick);
      s.on = false;
    }
  };
  const kick = (moved = true) => {
    const s = run.current;
    s.moved ||= moved;
    s.dirty = true;
    if (!s.on) {
      s.on = true;
      frame.render(tick, true);
    }
  };
  const place = (p: number) => {
    const fill = `max(${p}%, ${ih}px)`;
    if (win.current) win.current.style.transform = `translateX(calc(${fill} - 100%))`;
    if (plasma.current) plasma.current.style.transform = `translateX(calc(100% - ${fill}))`;
    if (car.current) car.current.style.transform = `translateX(${p - 100}%)`;
  };

  // biome-ignore lint/correctness/useExhaustiveDependencies: subscribed once; it reads the latest through refs
  useEffect(
    () =>
      pos.on("change", (p) => {
        place(p);
        kick();
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- subscribed once per size; kick and the frame it runs read the latest through refs
    [pos, ih],
  );

  /* the stops, read once per theme by painting each into a pixel; the canvases sized to their boxes */
  // biome-ignore lint/correctness/useExhaustiveDependencies: once per size; colours and handlers come through refs
  useEffect(() => {
    const el = root.current;
    const s = run.current;
    if (!el) return;
    const px = document.createElement("canvas");
    px.width = px.height = 1;
    const p = px.getContext("2d", { willReadFrequently: true });
    const read = () => {
      const cs = getComputedStyle(el);
      pal.current = NAMES.map((n) => {
        if (!p) return [0, 0, 0, 0];
        p.clearRect(0, 0, 1, 1);
        p.fillStyle = cs.getPropertyValue(`--plasma-slider-${n}`);
        p.fillRect(0, 0, 1, 1);
        return [...p.getImageData(0, 0, 1, 1).data];
      });
      kick(false);
    };
    const fit = () => {
      for (const [c, k] of [
        [plasma.current, ih >= 24 ? 1 : 2],
        [glow.current, GLOW_K],
      ] as const) {
        if (!c) continue;
        const d = Math.min(k, devicePixelRatio);
        const w = Math.round(c.offsetWidth * d);
        const hh = Math.round(c.offsetHeight * d);
        /* assign only on a real change: setting width clears the canvas (LOG canvas-resize-clears) */
        if (c.width !== w || c.height !== hh) [c.width, c.height] = [w, hh];
      }
      kick(false);
    };
    read();
    fit();
    const sizes = new ResizeObserver(fit);
    if (track.current) sizes.observe(track.current);
    const theme = new MutationObserver(read);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme", "style"] });
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    scheme.addEventListener("change", read);
    return () => {
      sizes.disconnect();
      theme.disconnect();
      scheme.removeEventListener("change", read);
      cancelFrame(tick);
      s.on = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per size; colours and handlers come through refs
  }, [ih]);
  // biome-ignore lint/correctness/useExhaustiveDependencies: repaint when the tone changes
  useEffect(() => kick(false), [tone]); // eslint-disable-line react-hooks/exhaustive-deps -- repaint when the tone changes

  /* a host's value lands on the glide; its own echo does nothing (FOUNDATION Wiring 2) */
  // biome-ignore lint/correctness/useExhaustiveDependencies: only a new value prop moves it
  useEffect(() => {
    if (value === undefined || value === cur.current) return;
    cur.current = value;
    glide(value);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new value prop moves it
  }, [value]);

  /* ── the hand ── */
  const down = (e: PointerEvent<HTMLSpanElement>) => {
    const r = track.current?.getBoundingClientRect();
    if (disabled || e.button || !r) return;
    anim.current?.stop();
    drag.current = { x: e.clientX, f: pos.get() / 100, v: cur.current, l: r.left, w: r.width };
    e.currentTarget.setPointerCapture(e.pointerId);
    /* focus from the hand: a scripted focus matches :focus-visible, so the input is marked and the
       ring waits for a key (owner, 1 Dec: a ring on the thumb after a mouse press) */
    input.current?.setAttribute("data-hand", "");
    input.current?.focus({ preventScroll: true });
    setHeld(true);
    e.preventDefault();
  };
  const move = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) < SLOP) return;
    d.moved = true;
    const f = clamp(d.f + dx / d.w);
    pos.jump(f * 100);
    set(snap(f));
  };
  const up = (e: PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setHeld(false);
    const v = snap(d.moved ? pos.get() / 100 : (e.clientX - d.l) / d.w);
    set(v, true);
    glide(v);
  };
  /* Escape, or the page taking the touch for a scroll, puts the value back (LOG decide-cancel) */
  const cancel = () => {
    const d = drag.current;
    if (!d) return;
    drag.current = null;
    setHeld(false);
    set(d.v);
    glide(d.v);
  };
  const key = (e: KeyboardEvent<HTMLInputElement>) => {
    e.currentTarget.removeAttribute("data-hand");
    if (e.key === "Escape") return cancel();
    const big = Math.max(stp, span / 10);
    const by = { ArrowRight: stp, ArrowUp: stp, ArrowLeft: -stp, ArrowDown: -stp, PageUp: big, PageDown: -big }[e.key];
    const to = e.key === "Home" ? min : e.key === "End" ? max : by === undefined ? null : cur.current + by;
    if (to === null) return;
    e.preventDefault();
    const v = snap(toF(to));
    set(v, true);
    glide(v, { duration: time.press, ease: ease.out });
  };

  const list = (ms?: number | PlasmaSliderMark[], bare?: boolean) =>
    (typeof ms === "number"
      ? Array.from({ length: Math.max(2, ms) }, (_, k) => min + (k / (Math.max(2, ms) - 1)) * span)
      : (ms ?? [])
    ).map((mk) => (typeof mk === "number" ? { value: mk, label: bare ? `${mk}` : fmt(+mk.toFixed(10)) } : mk));
  const dots = list(marks);
  const words = scale ? list(scale, true) : dots;
  /* a place on the travel, on whole pixels */
  const at = (v: number) => `round(calc(${inset}px + (100% - ${2 * inset}px) * ${toF(v)}), 1px)`;

  return (
    <LazyMotion features={domAnimation} strict>
      <div
        {...rest}
        ref={root}
        data-mu
        data-slot="plasma-slider"
        data-size={size}
        data-tone={tone}
        data-value={val}
        data-held={held || undefined}
        data-row={words.length ? (scale ? "scale" : "marks") : undefined}
        data-disabled={disabled || undefined}
        className={cn("plasma-slider", className)}
      >
        <span className="ps-body" aria-hidden="true">
          {/* half resolution on purpose: blurred light (header) */}
          <canvas ref={glow} className="ps-glow" data-optical="pixel" />
          <i className="ps-shade" />
          <span ref={track} className="ps-track">
            <span ref={win} className="ps-win" style={{ transform: `translateX(calc(max(${f0}%, ${ih}px) - 100%))` }}>
              <canvas
                ref={plasma}
                className="ps-plasma"
                // 1 px per CSS px at lg, 2 below, on purpose: soft light, 9× fewer pixels at 3× (header)
                data-optical="pixel"
                style={{ transform: `translateX(calc(100% - max(${f0}%, ${ih}px)))` }}
              />
            </span>
          </span>
          {marks !== undefined &&
            dots.map((d) => <i key={d.value} className="ps-dot" style={{ left: `calc(${at(d.value)} - 1px)` }} />)}
          <span className="ps-rail">
            <span ref={car} className="ps-car" style={{ transform: `translateX(${f0 - 100}%)` }}>
              <span className="ps-nub">
                <m.span
                  className="ps-rub"
                  animate={{ scaleX: held ? 1.16 : 1, scaleY: held ? 0.9 : 1 }}
                  transition={settle(still, spring.glide)}
                />
              </span>
            </span>
          </span>
        </span>
        {words.length > 0 && (
          <span className="ps-row" aria-hidden="true">
            {words.map((d) => (
              <span key={d.value} style={{ left: at(d.value) }}>
                {d.label}
              </span>
            ))}
          </span>
        )}
        <span className="ps-pad" onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} />
        <input
          ref={input}
          type="range"
          className="ps-input"
          min={min}
          max={max}
          step={stp}
          value={val}
          name={name}
          disabled={disabled}
          aria-label={label}
          aria-valuetext={fmt(val)}
          onKeyDown={key}
          onBlur={(e) => e.currentTarget.removeAttribute("data-hand")}
          onChange={(e) => {
            const v = snap(toF(+e.target.value));
            set(v, true);
            glide(v);
          }}
        />
      </div>
    </LazyMotion>
  );
}
