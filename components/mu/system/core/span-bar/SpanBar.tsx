"use client";
// @mu-release 1.0.0

/* ══ Span bar ══════════════════════════════════════════════
   A thin line cut into named parts: an hour by subject, a day by meeting,
   a talk by who spoke. Each part is as long as its size and takes a
   calendar colour (core/shade), or the quiet ground when it has none yet.

   Alone it is a list, read as "The date, mostly Owen". With `value` it is
   filled up to a marker, and the rest of each part stands at a third of
   its colour, so what is behind and what is ahead are one part (`lit`
   turns the two about, for a day). With `onValueChange` the whole line is
   the core slider, never a row of small keys: its press, its drag, a finger's 44, its arrows and right to left
   are that part's own. Only its rail and thumb are drawn here, and Page Up
   and Page Down go to the next and the last part.

   The line is one straight scale: the 4 between two parts is taken out of
   the first one's end, so a place is the same share of the line for the
   marker, the pointer and the parts.

   `names` writes each part's name and note over it. One with no room is
   left out whole, never cut: a reader still hears it, and the pointer resting there has it in a tip, whether the line
   can be moved or is only read. */

import "../tokens.css";
import "./span-bar.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type KeyboardEvent,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { composing } from "../input";
import { type ShadeColor, shadeOf } from "../shade";
import { Slider } from "../slider/Slider";
import { UNSEEN } from "../unseen";

export type BarSpan = {
  id: string;
  /** How long it is, in the line's own unit (ms, minutes, a count). */
  size: number;
  /** Left empty, the part has only its note. */
  name: string;
  /** A quieter word after its name: "mostly Owen", "15 min". */
  note?: string;
  /** Its colour: a calendar's, by its number, or your own. Left out, the quiet ground: not known yet. */
  color?: ShadeColor;
};

export type SpanBarProps = Omit<ComponentPropsWithoutRef<"div">, "children" | "defaultValue"> & {
  spans: readonly BarSpan[];
  /** What the line is, to a reader: "The recording". */
  label: string;
  /** Where the marker stands, in the same unit; left out, every part is whole. */
  value?: number;
  /** Which side of the marker has the full colour: what is over (`before`, a recording), or what is to come (`ahead`, a
   *  day). The other side stands at a third. */
  lit?: "before" | "ahead";
  /** Every move. With it, the line is a slider. */
  onValueChange?: (value: number) => void;
  /** Let go, or a key pressed: the value to act on. */
  onCommit?: (value: number) => void;
  /** One arrow's move, and what a press lands on; Shift+arrow moves ten. */
  step?: number;
  /** Writes the names over the parts. */
  names?: boolean;
  /** A place in words: "17:42". */
  format?: (value: number) => string;
};

export const SpanBar = forwardRef<HTMLDivElement, SpanBarProps>(function SpanBar(
  {
    spans,
    label,
    value,
    lit = "before",
    onValueChange,
    onCommit,
    step = 1,
    names,
    format = String,
    className,
    ...rest
  },
  ref,
) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement);
  // a name with no room fell under its line: there it is only said, not drawn
  const written = names ? spans.map((s) => `${s.name} ${s.note ?? ""}`).join() : "";
  useEffect(() => {
    const line = root.current?.firstElementChild;
    if (!written || !line) return;
    const read = () => {
      const all = [...line.querySelectorAll<HTMLElement>(".mu-span-bar-name > *")];
      for (const e of all) e.className = "";
      for (const e of all.filter((x) => x.offsetTop > 0)) e.className = UNSEEN;
    };
    const watch = new ResizeObserver(read);
    for (const part of line.children) watch.observe(part);
    // letters that come late change a name's width, and no part's
    void document.fonts?.ready.then(read);
    return () => watch.disconnect();
  }, [written]);
  // the share of the line under a resting pointer, and which way the line reads
  const [over, setOver] = useState<{ at: number; dir: number }>();
  const starts = spans.map((_, i) => spans.slice(0, i).reduce((n, x) => n + x.size, 0));
  const all = spans.reduce((n, x) => n + x.size, 0);
  const now = Math.max(0, Math.min(all, value ?? all));
  // how much of a part is behind the marker
  const shareOf = (i: number) => Math.max(0, Math.min(1, (now - (starts[i] ?? 0)) / (spans[i]?.size || 1)));
  const ahead = lit === "ahead" && value !== undefined;
  // the part a place is in; where two meet, the next
  const partAt = (v: number) => Math.max(0, starts.filter((s) => s <= v).length - 1);
  const words = (v: number) => {
    const s = spans[partAt(v)];
    return [s?.name, s?.note, onValueChange && format(v)].filter(Boolean).join(", ");
  };
  // before the slider's own ten steps
  const page = (e: KeyboardEvent) => {
    if (composing(e)) return;
    const i = partAt(now);
    const to =
      e.key === "PageUp"
        ? (starts[i + 1] ?? all)
        : e.key === "PageDown" && (starts[now === starts[i] ? i - 1 : i] ?? 0);
    if (to === false) return;
    e.preventDefault();
    e.stopPropagation();
    onValueChange?.(to);
    onCommit?.(to);
  };
  return (
    <div
      data-slot="span-bar"
      {...rest}
      ref={root}
      data-mu-system="core"
      data-names={names || undefined}
      className={cn("mu-span-bar", className)}
    >
      <ul className="mu-span-bar-line" aria-label={label} aria-hidden={!!onValueChange || undefined}>
        {spans.map((s, i) => (
          <li
            key={s.id}
            data-now={(value !== undefined && i === partAt(now)) || undefined}
            style={
              {
                flexGrow: s.size,
                "--mu-span-bar-paint": s.color && shadeOf(s.color, "mark"),
                "--mu-span-bar-from": ahead ? shareOf(i) : 0,
                "--mu-span-bar-to": ahead ? 0 : 1 - shareOf(i),
              } as CSSProperties
            }
          >
            <span className={names ? "mu-span-bar-name" : UNSEEN}>
              {s.name && <b>{s.name}</b>}
              {s.note && <span> {s.note}</span>}
            </span>
          </li>
        ))}
      </ul>
      {value !== undefined && !onValueChange && (
        <span className="mu-span-bar-marker" style={{ "--mu-sl-p": now / (all || 1) } as CSSProperties} />
      )}
      {(onValueChange || names) && (
        <div
          className="mu-span-bar-hand"
          onKeyDownCapture={onValueChange && page}
          onPointerMove={(e) => {
            if (e.pointerType !== "mouse") return;
            const r = e.currentTarget.getBoundingClientRect();
            const x = (e.clientX - r.left) / (r.width || 1);
            const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
            const at = rtl ? 1 - x : x;
            const name = e.currentTarget.parentElement?.querySelectorAll(".mu-span-bar-name")[partAt(at * all)];
            // held, the slider's own tip has it; only read, a name that is all there needs none
            const whole = !onValueChange && !!name?.clientHeight && [...name.children].every((x) => !x.className);
            setOver(e.buttons || whole ? undefined : { at, dir: rtl ? -1 : 1 });
          }}
          onPointerLeave={() => setOver(undefined)}
        >
          {onValueChange && (
            <Slider
              aria-label={label}
              value={now}
              max={all || 1}
              step={step}
              format={words}
              onValueChange={onValueChange}
              onCommit={(v) => onCommit?.(v as number)}
            />
          )}
          {over && (
            <span
              className="mu-sl-tip mu-span-bar-tip"
              aria-hidden="true"
              style={{ "--mu-sl-p": over.at, "--mu-sl-dir": over.dir } as CSSProperties}
            >
              {words(over.at * all)}
            </span>
          )}
        </div>
      )}
    </div>
  );
});
