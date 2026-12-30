"use client";
// @mu-release 1.0.0

/* ══ A line of figures ══════════════════════════════════════
   One reading a version, a round or a week, few enough that every figure is printed over its dot: a line with no axis,
   a bar it has to clear (`goal`), and a column behind the one or two that matter.

   Numbers. 290 high: 30 at the foot for the names, 34 over the highest figure. Each point has a column as wide as its
   neighbours'; a tinted one is 59, or 8 less than its room. A figure is 14, 24 in a tinted column, 18 in a grey one.

   Movement: one trip of --mu-change carries the whole line when points come, go or change: what left goes out at the
   start, what is new comes in at the end, and the line is drawn up to a figure that has just come in, out of the ring
   that opens there. A note that goes to another point ("Live") takes its column along.

   It has no card of its own: it stands in one. MuLineChart is the chart for many readings, with an axis. */

import "../core/tokens.css";
import "./mu-line-chart.css";
import {
  type ComponentProps,
  type CSSProperties,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { nearX, useIso, useReading, useWidth } from "../core/chart";
import { DATA, type DataHue, dataHue } from "../core/data-hue";
import { type Glides, glides, LONG } from "../core/glide";
import { stillAt } from "../core/motion";
import { TINT, type Tint, tintOf } from "../core/tints";

export type FigurePoint = {
  id: string;
  /** Under its dot ("v23"). */
  name: string;
  /** After the name, where there is room ("Live"). */
  note?: string;
  /** Null: nothing yet. */
  value: number | null;
  /** Its own colour: its figure, its dot and, in a column, the line up to it when it is the newest. */
  tint?: Extract<Tint, DataHue>;
  /** Stands in a column of its colour, or a grey one. */
  column?: boolean;
  /** Still being measured: a ring that fills (0 to 1), and how far it is in words. */
  busy?: { share: number; words: string };
};
export type LineFiguresProps = Omit<ComponentProps<"div">, "children"> & {
  /** What the line shows, to a screen reader. */
  label: string;
  points: readonly FigurePoint[];
  /** The figure to clear, and what it is for ("90 to ship"). */
  goal?: { at: number; words: string; mark?: ReactNode };
  /** The figures at the foot and under the top; fitted to the points, left out. */
  from?: number;
  to?: number;
  hue?: DataHue;
  /** 290: the whole of it, its names too. */
  height?: number;
  /** A point pressed, or Enter on the one the arrow keys stand on. */
  onPick?: (id: string) => void;
};

const FOOT = 30;
const HEAD = 34;
const COLUMN = 59;
const RING = 17;
const ROUND = 2 * Math.PI * RING;
/* the least a figure and a name need to stand beside the next */
const FIGURE = 22;
const NAME = 30;

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const px = (v: number) => +v.toFixed(2);

type Spot = { x: number; y: number };
type Frame = { points: readonly FigurePoint[]; w: number; height: number; y: (v: number) => number; goal?: number };
const pitchOf = ({ w, points }: Frame) => w / Math.max(1, points.length);

/* where a point of `other` stands on the measure of `on`, by the nearest neighbour both have */
const placed = (id: string, other: Frame, on: Frame) => {
  const at = other.points.findIndex((p) => p.id === id);
  let best: { i: number; away: number } | undefined;
  for (const [i, p] of on.points.entries()) {
    const there = other.points.findIndex((q) => q.id === p.id);
    if (there >= 0 && (!best || Math.abs(at - there) < Math.abs(best.away))) best = { i, away: at - there };
  }
  return best && (best.i + best.away + 0.5) * pitchOf(on);
};

/* the curve from `a` to `b`: it leaves each point in the direction of its neighbours, or level (`flat`, 0 to 1) where
   the newest one falls */
type On = Spot & { flat: number };
const bend = (o: On, a: On, b: On, c: On) => {
  const mix = (x: number, y: number, k: number) => x + (y - x) * k;
  const far = { x: mix(c.x, b.x, c.flat), y: mix(c.y, b.y, c.flat) };
  const lean = (b.x - a.x) * 0.45;
  const [x1, y1] = [mix(a.x + (b.x - o.x) / 6, a.x + lean, b.flat), mix(a.y + (b.y - o.y) / 6, a.y, b.flat)];
  const [x2, y2] = [mix(b.x - (far.x - a.x) / 6, b.x - lean, b.flat), mix(b.y - (far.y - a.y) / 6, b.y, b.flat)];
  return `C${px(x1)} ${px(y1)} ${px(x2)} ${px(y2)} ${px(b.x)} ${px(b.y)}`;
};

/** Whose column goes to whom, or came from there: the note they both had says so. */
type Went = Map<string, string>;
const follow = (went: Went, was: Frame, now: Frame) => {
  for (const [a, b] of [
    [was, now],
    [now, was],
  ] as const)
    for (const p of a.points) {
      if (!p.column || !p.note || b.points.find((q) => q.id === p.id)?.column) continue;
      const to = b.points.find((q) => q.note === p.note);
      if (to && to.id !== p.id && b.points.some((q) => q.id === p.id)) went.set(p.id, to.id);
    }
};

type Parts = { ids: Map<string, Element[]>; one: Map<string, Element> };
const partsOf = (root: Element): Parts => {
  const [ids, one] = [new Map<string, Element[]>(), new Map<string, Element>()];
  for (const el of root.querySelectorAll("[data-id]")) {
    const id = el.getAttribute("data-id") ?? "";
    ids.set(id, [...(ids.get(id) ?? []), el]);
  }
  for (const el of root.querySelectorAll("[data-one]")) one.set(el.getAttribute("data-one") ?? "", el);
  return { ids, one };
};
const set = (el: Element | undefined, o: Record<string, number | string>) => {
  for (const [k, v] of Object.entries(o)) el?.setAttribute(k, `${typeof v === "number" ? px(v) : v}`);
};

/* draws one frame: every part where its trip has brought it */
function draw(parts: Parts, g: Glides, f: Frame, all: readonly FigurePoint[], went: Went, was?: Frame) {
  const pitch = pitchOf(f);
  const go = (key: string, to: number, from?: number) => g.go(key, to, LONG.change, from);
  const [left, right] = [go("left", pitch / 2), go("right", f.w - pitch / 2)];
  const [base, wide] = [f.height - FOOT, go("wide", Math.min(COLUMN, pitch - (pitch < 40 ? 4 : 8)))];
  // a narrow column takes its figure and its dot a little smaller
  const fit = go("fit", clamp((pitch - 20) / 24));
  const goal = f.goal === undefined ? undefined : f.y(f.goal);
  const round = Math.min(RING, Math.max(4, pitch / 2 - 3));
  const newest = f.points.findLast((p) => p.value !== null);
  const line: (On & { id: string; turn: number; come: number })[] = [];
  for (const p of all) {
    const i = f.points.indexOf(p);
    const to = i < 0 ? ((was && placed(p.id, was, f)) ?? -pitch) : (i + 0.5) * pitch;
    const x = go(`${p.id}/x`, to, was && placed(p.id, f, was));
    const y = p.value === null ? (goal ?? f.y(0)) : go(`${p.id}/y`, f.y(p.value));
    const tinted = p.column && p.tint ? 1 : 0;
    const big = go(`${p.id}/big`, p.column ? 1 : 0);
    const own = go(`${p.id}/own`, tinted);
    const fell = i > 0 && !!p.tint && p.value !== null && p.value < (f.points[i - 1]?.value ?? p.value);
    const under = go(`${p.id}/under`, fell ? 1 : 0);
    // a figure that has just come in is there once the line has been drawn up to it
    const come = go(`${p.id}/come`, p.value === null ? 0 : 1);
    const there = clamp(come * 4 - 3);
    // a run that is given up keeps the ring where it was, and it goes; one that is done fills it
    const ring = go(`${p.id}/ring`, p.busy || p.value !== null ? 1 : 0);
    const share = go(`${p.id}/share`, p.busy?.share ?? (p.value === null ? g.at(`${p.id}/share`) : 1));
    // a column that goes to another point, or comes from there: it stands until it has arrived
    const other = f.points.findIndex((q) => q.id === went.get(p.id));
    const away = other < 0 ? 0 : go(`${p.id}/away`, p.column ? 0 : 1, p.column ? 1 : 0);
    const seen = clamp(Math.min(x - left, right - x) / (pitch / 2) + 1);
    for (const el of parts.ids.get(p.id) ?? []) {
      set(el, { transform: `translate(${px(x)} 0)`, opacity: seen });
      for (const part of el.children)
        switch (part.getAttribute("data-part")) {
          case "column":
            set(part, {
              x: away * ((other + 0.5) * pitch - x) - wide / 2,
              width: Math.max(0, wide),
              opacity: other < 0 ? big : clamp((1 - away) * 5),
            });
            break;
          case "gap":
            // the dashes make way for a figure that stands on them
            set(part, {
              opacity: goal !== undefined && big < 0.5 && under < 0.5 && goal < y - 10 && goal > y - 28 ? 1 : 0,
            });
            break;
          case "dot":
            set(part, { cy: y, r: 5 + (big * 2 + own * 2) * fit, "stroke-width": 3 + own, opacity: there });
            break;
          case "figure":
            set(part, {
              y: y + (1 - under) * (-14 - (big * 2 + own * 4) * fit) + under * (24 + (big * 4 + own * 10) * fit),
              "font-size": 14 + (big * 4 + own * 6) * fit,
              opacity: there,
            });
            break;
          case "ring":
            // done, it opens and lets the figure through
            set(part, { opacity: ring * clamp(1.4 - come * 2) });
            for (const arc of part.querySelectorAll(".mu-line-figures-arc")) set(arc, { r: round * (1 + come * 0.7) });
            for (const arc of part.querySelectorAll("[data-share]"))
              set(arc, {
                "stroke-dasharray": `${px(2 * Math.PI * round * (1 + come * 0.7) * share)} ${px(ROUND * 2)}`,
              });
        }
    }
    const turn = go(`${p.id}/turn`, tinted && p === newest ? 1 : 0);
    const flat = go(`${p.id}/flat`, tinted && fell && p === newest ? 1 : 0);
    if (p.value !== null) line.push({ id: p.id, x, y, flat, turn, come });
  }
  line.sort((a, b) => a.x - b.x);
  // the line, and the newest one's stretch of it, which is its own when it stands in a column of its colour
  const [first, end, before] = [line[0], line.at(-1), line.at(-2)];
  if (!first || !end) return;
  const leg = (i: number) => {
    const [a, b] = [line[i - 1], line[i]];
    return a && b ? bend(line[i - 2] ?? a, a, b, line[i + 1] ?? { ...b, flat: 0 }) : "";
  };
  const path = `M${px(first.x)} ${px(first.y)}${line.map((_, i) => leg(i)).join("")}`;
  const edge = before?.x ?? end.x;
  const last = `M${px(edge)} ${px((before ?? end).y)}${leg(line.length - 1)}`;
  const at = f.points.findIndex((p) => p.id === end.id);
  const stop = go("stop", at < 0 ? end.x : (at + 0.5) * pitch);
  const over = stop + Math.min(wide / 2, f.w - end.x) * clamp(end.come * 4 - 3);
  const to = (name: string, o: Record<string, number | string>) => set(parts.one.get(name), o);
  const area = `${path}V${base}H${px(first.x)}Z`;
  to("area", { d: area });
  to("area-last", { d: area, opacity: 1 - end.turn });
  to("line", { d: path });
  to("turn", { d: last, opacity: end.turn });
  to("turn-area", { d: `${last}H${px(end.x + wide / 2)}V${base}H${px(edge)}Z`, opacity: end.turn });
  // it shows from where the first point stands to where it has been drawn
  to("clip-line", { x: left - 4, width: Math.max(0, stop - left + 8) });
  to("clip-area", { x: left, width: Math.max(0, Math.min(edge, stop) - left) });
  to("clip-last", { x: edge, width: Math.max(0, stop - edge) });
  to("clip-turn", { x: edge, width: Math.max(0, over - edge) });
  to("blend", { x1: edge, x2: Math.max(end.x, edge + 1) });
  to("blend-from", { "stop-opacity": end.flat });
}

/* a point's own colours: its tint, and the data hue of the same name */
const paint = (p?: FigurePoint) =>
  ({
    ...tintOf(p?.tint ?? "grey"),
    ...(p?.tint && { "--mu-line-figures-own": dataHue(p.tint) }),
  }) as CSSProperties;
/* "104 of 260" on two lines, its last word alone */
const cut = (words: string) => {
  const at = words.lastIndexOf(" ");
  return at < 0 ? [words] : [words.slice(0, at), words.slice(at + 1)];
};

type Rings = Record<string, FigurePoint["busy"]>;
const NONE: readonly FigurePoint[] = [];

export function LineFigures({
  label,
  points,
  goal,
  from,
  to,
  hue = "blue",
  height = 290,
  onPick,
  className,
  style,
  ref,
  ...rest
}: LineFiguresProps) {
  const own = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => own.current as HTMLDivElement, []);
  const svg = useRef<SVGSVGElement>(null);
  const w = useWidth(own);
  const uid = useId().replace(/[^\w-]/g, "");
  const n = points.length;
  const goalAt = goal?.at;
  const frame = useMemo<Frame>(() => {
    const all = points.flatMap((p) => (p.value === null ? [] : [p.value]));
    if (goalAt !== undefined) all.push(goalAt);
    const [min, max] = all.length ? [Math.min(...all), Math.max(...all)] : [0, 1];
    const [lo, hi] = [from ?? min - (max - min || 1) * 0.3, to ?? max];
    const y = (v: number) => HEAD + ((height - FOOT - HEAD) * (hi - v)) / (hi - lo || 1);
    return { points, w, height, goal: goalAt, y };
  }, [points, w, height, goalAt, from, to]);

  // the points that have left stay until they are out, and so does the ring of one whose figure has come in
  const [kept, keep] = useState<{ points: readonly FigurePoint[]; gone: readonly FigurePoint[]; rings: Rings }>({
    points,
    gone: NONE,
    rings: {},
  });
  if (kept.points !== points) {
    const now = new Set(points.map((p) => p.id));
    const rings = {
      ...kept.rings,
      ...Object.fromEntries(kept.points.flatMap((p) => (p.busy ? [[p.id, p.busy]] : []))),
    };
    keep({ points, gone: [...kept.points, ...kept.gone].filter((p) => !now.has(p.id)), rings });
  }
  const { gone, rings } = kept;
  const shown = useMemo(() => [...points, ...gone], [points, gone]);

  const move = useRef<Glides>(undefined);
  const drawn = useRef<Frame>(undefined);
  const went = useRef<Went>(new Map());
  useIso(() => {
    const root = svg.current;
    if (!root || !w) return;
    const was = drawn.current;
    drawn.current = frame;
    move.current ??= glides();
    const [g, parts] = [move.current, partsOf(root)];
    if (was && was !== frame) follow(went.current, was, frame);
    let id = 0;
    const step = (dt: number) => {
      g.frame(dt);
      draw(parts, g, frame, shown, went.current, was);
      if (!g.landed()) id = requestAnimationFrame(tick);
      else if (gone.length || Object.keys(rings).length) keep({ points: frame.points, gone: NONE, rings: {} });
    };
    let then = performance.now();
    const tick = (now: number) => {
      const dt = Math.max(0, now - then);
      then = now;
      step(dt);
    };
    step(!was || was.w !== w || stillAt(root) ? Number.POSITIVE_INFINITY : 0);
    return () => cancelAnimationFrame(id);
  }, [frame, shown, gone, rings, w]);

  const [read, setRead] = useState<number | null>(null);
  const near = nearX(n, (i) => (w * (i + 0.5)) / n);
  const surface = useReading(n, near, read, setRead, (key, c) => {
    const p = key === "Enter" ? points[c] : undefined;
    if (!p) return undefined;
    onPick?.(p.id);
    return c;
  });
  const press = {
    onClick: (e: MouseEvent<HTMLElement>) => {
      const p = points[near(e as PointerEvent<HTMLElement>) ?? -1];
      if (p) onPick?.(p.id);
    },
  };
  const said = ({ name, note, value, busy }: FigurePoint) =>
    `${note ? `${name} ${note}` : name}: ${value ?? busy?.words ?? ""}`;
  const pitch = w / Math.max(1, n);
  // names and figures stand apart: every one, or every second or third, counted from the newest; one with a colour or a
  // column always, and then not its neighbours
  const marked = (p?: FigurePoint) => !!p && (!!p.column || !!p.tint);
  const told = (i: number, room: number) => {
    const every = Math.max(1, Math.ceil(room / (pitch || room)));
    if (every === 1 || i < 0) return true;
    // two columns side by side in less than a name's width: the later one is told, and a colour gives way to a column
    if (marked(points[i])) return room !== NAME || pitch * 1.3 > NAME || !points[i + 1]?.column;
    return (n - 1 - i) % every === 0 && !marked(points[i - 1]) && !marked(points[i + 1]);
  };
  const goalY = goal ? Math.round(frame.y(goal.at)) : 0;
  const reading = read === null ? undefined : points[read];
  const each = (part: (i: number, p: FigurePoint) => ReactNode) =>
    shown.map((p) => (
      <g key={p.id} data-id={p.id} data-tint={p.tint} data-column={p.column || undefined} style={paint(p)}>
        {part(points.indexOf(p), p)}
      </g>
    ));
  return (
    <div
      data-slot="line-figures"
      {...(!onPick && { role: "img", "aria-label": `${label}. ${points.map(said).join(", ")}` })}
      {...rest}
      ref={own}
      data-mu-system
      className={cn(DATA, TINT, "mu-line-figures", className)}
      style={
        { blockSize: height, "--mu-line-figures-hue": dataHue(hue), ...tintOf("amber"), ...style } as CSSProperties
      }
    >
      <svg ref={svg} width="100%" height={height} aria-hidden="true">
        <defs>
          {["line", "own"].map((ink) => (
            <linearGradient
              key={ink}
              id={`${uid}${ink}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
              style={ink === "own" ? paint(points.findLast((p) => p.value !== null)) : undefined}
            >
              <stop offset="0" data-ink={ink} data-at="top" />
              <stop offset="1" data-ink={ink} data-at="foot" />
            </linearGradient>
          ))}
          <linearGradient
            id={`${uid}blend`}
            data-one="blend"
            y1="0"
            y2="0"
            gradientUnits="userSpaceOnUse"
            style={paint(points.findLast((p) => p.value !== null))}
          >
            <stop offset="0" data-ink="own" data-one="blend-from" />
            <stop offset="1" data-ink="own" />
          </linearGradient>
          {["line", "area", "last", "turn"].map((c) => (
            <clipPath key={c} id={`${uid}c${c}`}>
              <rect data-one={`clip-${c}`} height={height} />
            </clipPath>
          ))}
        </defs>
        {each((i) => (
          <>
            <rect data-part="column" height={height} rx={Math.min(14, pitch / 4)} />
            {onPick && (
              <rect
                className="mu-line-figures-read"
                x={-pitch / 2 + 4}
                width={Math.max(0, pitch - 8)}
                height={height}
                rx={Math.min(14, pitch / 4)}
                data-on={(i >= 0 && i === read) || undefined}
              />
            )}
          </>
        ))}
        <path data-one="area" fill={`url(#${uid}line)`} clipPath={`url(#${uid}carea)`} />
        <path data-one="area-last" fill={`url(#${uid}line)`} clipPath={`url(#${uid}clast)`} />
        <path data-one="turn-area" fill={`url(#${uid}own)`} clipPath={`url(#${uid}cturn)`} />
        {goal && <path className="mu-line-figures-goal" d={`M0 ${goalY}H${w}`} />}
        {goal && each(() => <rect data-part="gap" x={-13} width={26} y={goalY - 3} height={6} />)}
        <g clipPath={`url(#${uid}cline)`}>
          <path data-one="line" className="mu-line-figures-line" />
          <path data-one="turn" className="mu-line-figures-line" stroke={`url(#${uid}blend)`} />
        </g>
        {each((i, p) => (
          <>
            {(p.busy ?? rings[p.id]) && (
              <g data-part="ring">
                <circle className="mu-line-figures-hole" cy={goalY} r={Math.min(24, pitch / 2 + 2)} />
                <circle className="mu-line-figures-arc" cy={goalY} r={RING} />
                <circle
                  className="mu-line-figures-arc"
                  data-share=""
                  cy={goalY}
                  r={RING}
                  transform={`rotate(-90 0 ${goalY})`}
                />
                {pitch >= COLUMN &&
                  cut((p.busy ?? rings[p.id])?.words ?? "").map((words, k) => (
                    <text key={words} y={goalY + 50 + 16 * k}>
                      {words}
                    </text>
                  ))}
              </g>
            )}
            <circle data-part="dot" />
            <text data-part="figure">{told(i, FIGURE) ? p.value : null}</text>
            <text className="mu-line-figures-name" y={height - 11}>
              {told(i, NAME) && (p.note && pitch >= COLUMN - 1 ? `${p.name} ${p.note}` : p.name)}
            </text>
          </>
        ))}
      </svg>
      {goal && (
        <span className="mu-line-figures-words" aria-hidden="true" style={{ insetBlockStart: goalY - 26 }}>
          {goal.mark}
          {goal.words}
        </span>
      )}
      {onPick && (
        <div
          className="mu-chart-hit"
          role="slider"
          tabIndex={0}
          aria-label={label}
          aria-valuenow={read ?? 0}
          aria-valuetext={reading ? said(reading) : label}
          {...surface}
          {...press}
        />
      )}
    </div>
  );
}
