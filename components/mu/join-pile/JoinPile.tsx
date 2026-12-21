"use client";

/* ══ Join pile ═════════════════════════════════════════════
   New members land on a pile of instant photos, each with its own tilt, and the count rolls.

   One idea: a print dropped on a table. A new member's instant photo arrives
   large and lifted, under a soft wide shadow, and lands on the pile with a small
   settle as the shadow tightens to contact; it keeps its own tilt. Then the
   count rolls to the new figure, one place at a time, and the welcome arrives.

   Who is new: the people that were not in the last `people` (newest last), found
   while rendering, never from a timer; a print mounts already lifted only when it
   is new, so a first render, a server render and reduced motion show the pile at
   rest.

   Every print's place is seeded from who it is (its id, or photo and name), so
   the pile is the same on every render and every reload: a tilt within ±TILT_MAX
   degrees, an offset within ±OFF_X of the print's width across and ±OFF_Y down,
   and a paper tone (`--join-pile-age` at 0–1) for the slightly different ages of
   the stock. The statics sit on a still slot; the drop moves the print inside it.

   Numbers:
   - The drop is one value, `lift` 1 → 0 on LAND (0.55s, bounce 0.1: a print has
     little give, so the settle is a single small dip, MOTION 9). Lifted, the
     print is DROP_Y 40px higher, DROP_S 18% larger and DROP_T 8° further turned;
     it is fully there by a third of the fall.
   - The shadow says the height: two static shadows, the wide one faded in by
     `lift` and the tight one by 1 − `lift`; no blur is animated.
   - The count rides ROLL (420ms ease-out, 0.25s after the drop starts, so the
     print leads): each place is an odometer strip whose higher place moves only
     while the one below passes 9, blurred by its own speed (min 3px, none under
     0.15px a frame). FIG 56px per digit.
   - MAX 4 prints on the pile; the one beneath them fades as a new one lands.

   Sound (off unless `sound`): `stick`, a soft pat, as a print lands; only when a
   person's press brought the member in, never from data that arrived on its own. */

import "../foundation.css";
import "./join-pile.css";
import {
  animate,
  domAnimation,
  LazyMotion,
  type MotionValue,
  useMotionValue,
  useTransform,
  useVelocity,
} from "motion/react";
import * as m from "motion/react-m";
import { type ComponentProps, type CSSProperties, useEffect, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { ease, useLatest, useStill } from "../motion";
import { inGesture, useSound } from "../sounds";

export type JoinPilePerson = {
  /** The portrait's URL: a face, square or taller. */
  photo: string;
  name: string;
  role?: string;
  /** Describes the photograph; left empty, the caption says who it is. */
  alt?: string;
  /** A stable key; without it, photo and name are the key (and seed the tilt). */
  id?: string;
};

export type JoinPileLabels = {
  title: string;
  /** Takes {name} (shown in bold) and {count}; a line break is a new line. */
  welcome: string;
  idle: string;
  empty: string;
  /** The ink on the print: {name} and {role}. */
  caption: string;
};

const LABELS: JoinPileLabels = {
  title: "Members",
  welcome: "Welcome, {name}.\nYou’re #{count}.",
  idle: "Who’s next?",
  empty: "Be the first",
  caption: "{name} · {role}",
};

export type JoinPileProps = Omit<ComponentProps<"div">, "children"> & {
  /** The members on the pile, newest last; a new one at the end drops in. */
  people?: JoinPilePerson[];
  /** The member count to show; `people.length` when left out. */
  count?: number;
  /** Prints on the pile, 1–8. */
  max?: number;
  /** While the members load: a blank print and no count. */
  loading?: boolean;
  /** Words, for translation. */
  labels?: Partial<JoinPileLabels>;
  /** A soft pat as a print lands, when a person's press brought it: true, or a volume 0–1. Off by default. */
  sound?: boolean | number;
};

const TILT_MAX = 11;
const OFF_X = 0.17;
const OFF_Y = 0.08;
const DROP_Y = 40;
const DROP_S = 0.18;
const DROP_T = 8;
const LAND = { type: "spring", visualDuration: 0.55, bounce: 0.1 } as const;
const LAND_AT = 0.3;
const ROLL = { duration: 0.42, ease: ease.out, delay: 0.25 } as const;
const FIG = 56;
const MAX = 4;
const DIGITS = "0\n1\n2\n3\n4\n5\n6\n7\n8\n9\n0";

const keyOf = (p: JoinPilePerson) => p.id ?? `${p.photo}|${p.name}`;
/* a small string hash, one stream per k: the same person always lands the same way */
const seed = (s: string, k: number) => {
  let h = 2166136261 ^ k;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  return ((h ^ (h >>> 13)) >>> 0) / 4294967296;
};
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));

/* One place of the figure: an odometer strip 0–9 and 0 again. It moves only while
   every place below it passes 9, so 129 → 130 turns the tens once, never back. */
function Place({ v, p }: { v: MotionValue<number>; p: number }) {
  const y = useTransform(v, (n) => {
    const q = Math.max(0, n);
    const pow = 10 ** p;
    const low = q % pow;
    const carry = p === 0 ? q % 1 : Math.max(0, low - (pow - 1));
    return -((Math.floor(q / pow) % 10) + carry) * FIG;
  });
  /* a moving strip blurs with its own speed in px a frame; a still one is sharp */
  const speed = useVelocity(y);
  const filter = useTransform(speed, (s) => {
    const px = Math.abs(s) / 60;
    return px < 0.15 ? "none" : `blur(${Math.min(3, px).toFixed(2)}px)`;
  });
  return (
    <span className="join-pile-place">
      <m.span style={{ y, filter }}>{DIGITS}</m.span>
    </span>
  );
}

type PrintProps = {
  p?: JoinPilePerson;
  arriving?: boolean;
  leaving?: boolean;
  caption?: string;
  z: number;
  /** the print on top: only its caption shows (a lower one's would peek as a cut word) */
  top?: boolean;
  land?: () => void;
};

/* One instant photo: the seeded slot holds its place; the print inside drops. */
function Print({ p, arriving, leaving, caption, z, top, land }: PrintProps) {
  const k = p ? keyOf(p) : "";
  const lift = useMotionValue(arriving ? 1 : 0);
  const y = useTransform(lift, (l) => -l * DROP_Y);
  const scale = useTransform(lift, (l) => 1 + l * DROP_S);
  const rotate = useTransform(lift, (l) => -l * DROP_T);
  const opacity = useTransform(lift, (l) => Math.min(1, Math.max(0, (1 - l) * 3)));
  const wide = useTransform(lift, (l) => Math.min(1, Math.max(0, l)));
  const tight = useTransform(lift, (l) => Math.min(1, Math.max(0, 1 - l)));
  const onLand = useLatest(land);
  useEffect(() => {
    if (!lift.get()) return;
    const a = animate(lift, 0, LAND);
    onLand.current?.();
    return () => a.stop();
  }, [lift, onLand]);
  const slot = {
    "--x": p ? (seed(k, 1) - 0.5) * 2 * OFF_X : 0,
    "--y": p ? (seed(k, 2) - 0.5) * 2 * OFF_Y : 0,
    "--t": `${p ? (seed(k, 3) - 0.5) * 2 * TILT_MAX : -3}deg`,
    "--tone": p ? seed(k, 4) : 0.3,
    zIndex: z,
  } as CSSProperties;
  return (
    <div className="join-pile-slot" style={slot} data-leaving={leaving || undefined} data-top={top || undefined}>
      <m.div className="join-pile-print" style={{ y, scale, rotate, opacity }}>
        <m.i className="join-pile-wide" style={{ opacity: wide }} />
        <m.i className="join-pile-tight" style={{ opacity: tight }} />
        <div className="join-pile-paper">
          <div className="join-pile-window">{p && <img src={p.photo} alt={p.alt ?? ""} decoding="async" />}</div>
          <div className="join-pile-caption">{caption}</div>
        </div>
      </m.div>
    </div>
  );
}

export function JoinPile({
  people = [],
  count,
  max = MAX,
  loading,
  labels: words,
  sound,
  className,
  ref,
  ...rest
}: JoinPileProps) {
  const still = useStill();
  /* only for a member a person's press brought in (FOUNDATION, Sound) */
  const sfx = useSound(sound);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const L = { ...LABELS, ...words };
  const total = Math.max(0, Math.round(count ?? people.length));
  const keep = Math.min(8, Math.max(1, Math.round(max)));

  /* who is new: found while rendering, against the last list (React's pattern for
     state that follows a prop), so nothing waits on an effect */
  const [prev, setPrev] = useState(people);
  const [fresh, setFresh] = useState<string[]>([]);
  if (people !== prev) {
    const old = new Set(prev.map(keyOf));
    const add = people.filter((p) => !old.has(keyOf(p))).map(keyOf);
    setPrev(people);
    if (add.length) setFresh(add);
  }
  const newest = fresh.length ? people.findLast((p) => keyOf(p) === fresh.at(-1)) : undefined;

  /* the figure: one value, rolled to the count once the print is falling */
  const v = useMotionValue(total);
  useEffect(() => {
    if (still) v.jump(total);
    else animate(v, total, ROLL);
  }, [total, still, v]);

  const shown = people.slice(-(keep + 1));
  const state = loading ? "loading" : people.length ? "ready" : "empty";
  const places = String(total).length;
  const say = (name: string) => {
    const t = L.welcome.split("{name}").map((part) => fill(part, { count: total }));
    return t.flatMap((part, i) => (i ? [<b key={`b${part}`}>{name}</b>, part] : [part]));
  };
  const pat = () => {
    if (inGesture()) sfx("stick", { delay: LAND_AT });
  };

  return (
    <LazyMotion features={domAnimation} strict>
      <div
        {...rest}
        ref={root}
        data-mu
        data-slot="join-pile"
        data-state={state}
        data-count={loading ? undefined : total}
        aria-busy={loading || undefined}
        className={cn("join-pile", className)}
      >
        <div className="join-pile-inner">
          <div className="join-pile-table">
            {state === "ready" ? (
              shown.map((p, i) => (
                <Print
                  key={keyOf(p)}
                  p={p}
                  z={i + 1}
                  top={i === shown.length - 1}
                  arriving={!still && fresh.includes(keyOf(p))}
                  leaving={shown.length > keep && i === 0}
                  caption={fill(p.role ? L.caption : "{name}", { name: p.name, role: p.role ?? "" })}
                  land={pat}
                />
              ))
            ) : (
              <Print z={1} top caption={loading ? "" : L.empty} />
            )}
          </div>
          <div className="join-pile-side">
            <div className="join-pile-title">
              {L.title}
              {!loading && <span className="join-pile-sr"> {total}</span>}
            </div>
            <div className="join-pile-figure" aria-hidden data-hidden={loading || undefined}>
              {Array.from({ length: places }, (_, i) => places - 1 - i).map((p) => (
                <Place key={p} v={v} p={p} />
              ))}
            </div>
            <div className="join-pile-said" aria-live="polite">
              {state !== "ready" ? null : newest ? (
                <span key={keyOf(newest)} className="join-pile-welcome">
                  {say(newest.name)}
                </span>
              ) : (
                L.idle
              )}
            </div>
          </div>
        </div>
      </div>
    </LazyMotion>
  );
}
