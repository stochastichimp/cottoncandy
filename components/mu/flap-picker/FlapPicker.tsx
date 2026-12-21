"use client";

/* ══ Flap picker ═════════════════════════════════════════════
   Who's buying coffee? Photo flaps spin through the team and land on someone.

   One idea: a roulette on a split flap. A press sets one big photo tile
   flipping through the team, fast and then slowing like a wheel losing
   speed, until it lands on someone; the name row riffles in under it
   and one band of light crosses the tiles. It is the flap counter's own
   cell (imported, never re-made), with photos as faces.

   The wait is the spin. `onPick(person)` runs as the spin starts and may
   return a promise (save the round, ask the server): the tile keeps
   flipping at full speed until it settles, then slows and lands. A
   server can overrule the pick: resolve with a person's id, or pass
   `pick`, and it lands there instead.

   Why the numbers:
   - FAST 100ms a flip while it spins (each flip as long as its gap, so
     every leaf finishes), for at least SPIN 900ms.
   - TAIL 10 flips to land, the gap growing by (k / TAIL)³ × SLOW 420ms:
     coarse friction near the end, about 2.2s. In the last three flips
     it never passes the winner, so the wheel never seems to skip them.
   - The names riffle in NAME_LEAD 520ms before the photo lands (60ms a
     tile), so the name and the face arrive together.
   - Photo tile 196 × 236 (radius 16, a 5px case), 144 × 172 under 440px
     of width: a photo is 512px, which covers 236 at 2× and 172 at 3×
     (the walk's image check); name tiles 34 × 46.
   - Reduced motion: no roulette; the line says it is picking while it
     waits, then the face and name swap in place. */

import "../foundation.css";
import "./flap-picker.css";
import { useInView } from "motion/react";
import {
  type ComponentProps,
  createRef,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { FLIP, type Flap, FlapCell, RIFFLE, seeded, sweep, sweepRow } from "../flap-counter/FlapCounter";
import { useLatest, useStill } from "../motion";
import { useSound } from "../sounds";

const FAST = 100;
const SPIN = 900;
const TAIL = 10;
const SLOW = 420;
const NAME_LEAD = 520;
const NAME_STEP = 60;
const MAX_NAME = 8;
const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; // what a name's tiles riffle through: letters, never digits or marks

export type FlapPerson = { id: string; name: string; photo: string };
export type FlapPickerState = "idle" | "spinning" | "picked" | "failed" | "empty" | "loading";
export type FlapPickerLabels = {
  title?: string;
  spin?: string;
  again?: string;
  retry?: string;
  /** under the tiles once someone is picked; {name} */
  picked?: string;
  picking?: string;
  failed?: string;
  empty?: string;
  loading?: string;
};

export type FlapPickerProps = Omit<ComponentProps<"div">, "children"> & {
  /** the team: an id, a name (on the flaps, up to 8 letters) and a face photo's URL */
  people?: FlapPerson[];
  /** the picked person's id, to force a result (from your server); a change spins to it */
  pick?: string;
  /** who is shown picked on first render, uncontrolled */
  defaultPick?: string;
  /** fires when the spin lands on someone the item chose, never as an echo of `pick` */
  onPickChange?: (id: string) => void;
  /** runs as a spin starts, with the person it means to land on; a promise keeps it spinning until it settles, and resolving with an id lands there instead */
  onPick?: (person: FlapPerson) => unknown;
  /** the team is still loading */
  loading?: boolean;
  /** a tick on each flip and a chime on the landing, after a press: true, or a volume 0–1 */
  sound?: boolean | number;
  labels?: FlapPickerLabels;
};

const LABELS: Required<FlapPickerLabels> = {
  title: "Who’s buying coffee?",
  spin: "Spin",
  again: "Spin again",
  retry: "Try again",
  picked: "{name}’s round.",
  picking: "Picking…",
  failed: "Couldn’t pick. Try again.",
  empty: "Add people to spin",
  loading: "Loading the team",
};

export function FlapPicker({
  people = [],
  pick,
  defaultPick,
  onPickChange,
  onPick,
  loading,
  sound,
  labels,
  className,
  ref,
  ...rest
}: FlapPickerProps) {
  const still = useStill();
  const sfx = useSound(sound);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const inView = useInView(root);
  const L = { ...LABELS, ...labels };
  const len = Math.min(MAX_NAME, Math.max(4, ...people.map((p) => p.name.length)));
  const [photo] = useState(() => createRef<Flap>() as RefObject<Flap | null>);
  const [names] = useState(() => Array.from({ length: MAX_NAME }, () => createRef<Flap>()) as RefObject<Flap | null>[]);
  const [shown, setShown] = useState<string | undefined>(pick ?? defaultPick);
  const [state, setState] = useState<"idle" | "spinning" | "picked" | "failed">(shown ? "picked" : "idle");
  const busy = useRef(false);
  const timers = useRef<number[]>([]);
  const latest = useLatest({ people, pick, onPick, onPickChange, still, sfx, len, shown });
  const person = people.find((p) => p.id === shown);
  const s: FlapPickerState = loading ? "loading" : !people.length ? "empty" : state;

  /* the faces for a person, or a question: set at once, or flipped to */
  const faceOf = (p: FlapPerson | undefined, flip = false) => {
    const n = latest.current.len;
    const word = (p?.name ?? "").toUpperCase().slice(0, n).padEnd(MAX_NAME);
    const at = performance.now();
    const to = (f: Flap | null, face: string, i: number) => {
      /* a tile already showing its face stays still */
      if (flip) {
        if (f && f.face !== face) f.flip(face, at + i * NAME_STEP);
      } else f?.set(face);
    };
    to(photo.current, p ? p.photo : "?", 0);
    names.forEach((c, i) => {
      to(c.current, word[i] ?? " ", i);
    });
  };

  /* draw the resting faces on mount and when the team or size changes */
  // biome-ignore lint/correctness/useExhaustiveDependencies: faceOf reads refs only
  useEffect(() => {
    if (!busy.current) faceOf(latest.current.people.find((p) => p.id === latest.current.shown));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [people, len]);

  /* warm the photos once it is in view, so a flip never waits on a decode */
  useEffect(() => {
    if (!inView) return;
    for (const p of people) {
      const img = new Image();
      img.src = p.photo;
      img.decode().catch(() => {});
    }
  }, [inView, people]);

  /* off screen nothing runs: every tile lands where it was going */
  useEffect(() => {
    if (inView) return;
    photo.current?.finish();
    for (const n of names) n.current?.finish();
  }, [inView, photo, names]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  /* spin until `winner` settles, then slow down and land on it */
  const spin = (winner: Promise<string | undefined>, echo: boolean) => {
    const { people: team, still: calm, len: n } = latest.current;
    /* a spin a prop started is silent (FOUNDATION, Sound) */
    const play: typeof sfx = echo ? () => ({ stop() {} }) : latest.current.sfx;
    const flap = photo.current;
    if (!flap || busy.current || !team.length) return;
    busy.current = true;
    setState("spinning");
    const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));
    const t0 = performance.now();
    let idx = Math.max(
      0,
      team.findIndex((p) => p.id === latest.current.shown),
    );
    let next = t0;
    /* blank the name row, left to right */
    if (!calm)
      names.slice(0, n).forEach((c, i) => {
        /* a tile that is already blank stays still */
        if (c.current && c.current.face !== " ") c.current.flip(" ", t0 + i * NAME_STEP, RIFFLE);
      });
    const fast = () => {
      if (calm) return;
      while (next < performance.now() + 2 * FAST) {
        idx = (idx + 1) % team.length;
        flap.flip(team[idx]?.photo ?? "?", next, FAST, () => play("key", { volume: 0.3 }));
        next += FAST;
      }
      later(fast, FAST);
    };
    fast();
    const land = (id: string | null) => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
      const { people: now, pick: forced } = latest.current;
      const who = id === null ? undefined : (now.find((p) => p.id === id) ?? now.find((p) => p.id === forced));
      const done = () => {
        busy.current = false;
        if (!who) {
          setState("failed");
          play("failed");
          return;
        }
        setShown(who.id);
        setState("picked");
        play("saved");
        if (!echo) latest.current.onPickChange?.(who.id);
      };
      if (calm || !who) {
        flap.cut();
        for (const c of names) c.current?.cut();
        /* a failure flips back to who was there; reduced motion swaps in place */
        faceOf(who ?? now.find((p) => p.id === latest.current.shown), !calm);
        done();
        return;
      }
      /* the tail: slowing flips that end on the winner */
      flap.cut();
      const w = now.indexOf(who);
      let t = Math.max(next, performance.now() + FAST);
      for (let k = 1; k <= TAIL; k++) {
        idx = (idx + 1) % now.length;
        if (k > TAIL - 3 && k < TAIL && idx === w) idx = (idx + 1) % now.length;
        const face = k === TAIL ? who.photo : (now[idx]?.photo ?? "?");
        const gap = FAST + (k / TAIL) ** 3 * SLOW;
        flap.flip(face, t, k === TAIL ? FLIP : Math.min(FLIP, gap), () =>
          play("key", { volume: 0.3, pitch: 1 - k / 40 }),
        );
        if (k < TAIL) t += gap;
      }
      /* only the name's own letters riffle: the tiles past its end were blanked as the spin began and stay
         still, so the row settles with its last letter, never on a trailing blank still turning. A riffle
         shows letters only (a name has no digits or marks: DISPLAY-RULES, a riffle shows only what belongs
         to its value) */
      const word = who.name.toUpperCase().slice(0, n);
      names.slice(0, word.length).forEach((c, i) => {
        let at = t + FLIP - NAME_LEAD + i * NAME_STEP;
        for (let j = 0; j < 3; j++, at += RIFFLE)
          c.current?.flip(LETTERS[Math.floor(seeded(i * 7 + j + n) * 26)] ?? " ", at, RIFFLE);
        c.current?.flip(word[i] ?? " ", at);
      });
      const end = t + FLIP + (word.length - 1) * NAME_STEP + 3 * RIFFLE - NAME_LEAD + FLIP;
      later(
        () => {
          sweep(flap.el);
          later(() => sweepRow(names.slice(0, word.length).flatMap((c) => (c.current ? [c.current.el] : []))), 120);
        },
        t + FLIP - performance.now(),
      );
      later(done, Math.max(t + FLIP, end) - performance.now());
    };
    const min = new Promise((r) => setTimeout(r, calm ? 0 : SPIN));
    Promise.all([winner, min]).then(
      ([id]) => land(id ?? null),
      () => land(null),
    );
  };

  const press = () => {
    const { people: team, onPick: run, pick: forced, shown: was } = latest.current;
    if (busy.current || !team.length || loading) return;
    const others = team.filter((p) => p.id !== was);
    const pool = others.length ? others : team;
    const chosen = team.find((p) => p.id === forced) ?? pool[Math.floor(Math.random() * pool.length)];
    if (!chosen) return;
    let out: unknown;
    try {
      out = run?.(chosen);
    } catch (e) {
      out = Promise.reject(e);
    }
    spin(
      Promise.resolve(out).then((r) => (typeof r === "string" ? r : chosen.id)),
      false,
    );
  };

  /* a new `pick` from outside spins to it, without echoing it back */
  // biome-ignore lint/correctness/useExhaustiveDependencies: spin reads the latest props
  useEffect(() => {
    if (pick == null || pick === latest.current.shown || busy.current) return;
    spin(Promise.resolve(pick), true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pick]);

  const line =
    s === "loading"
      ? L.loading
      : s === "empty"
        ? L.empty
        : s === "failed"
          ? L.failed
          : s === "spinning"
            ? L.picking
            : person && s === "picked"
              ? L.picked.replace("{name}", person.name)
              : "";
  const word = s === "failed" ? L.retry : shown ? L.again : L.spin;

  return (
    <div
      {...rest}
      ref={root}
      data-mu
      data-slot="flap-picker"
      data-state={s}
      data-pick={shown}
      data-error={s === "failed" || undefined}
      aria-busy={s === "spinning" || s === "loading" || undefined}
      className={cn("flap-picker", className)}
    >
      <p className="fp-title">{L.title}</p>
      <FlapCell flap={photo} images className="fp-photo" />
      <span className="fp-names">
        {names.slice(0, len).map((c, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a tile is its place in the row
          <FlapCell key={i} flap={c} className="fp-name" />
        ))}
      </span>
      <p className="fp-line" aria-live="polite">
        <span key={line}>{line}</span>
      </p>
      <button
        type="button"
        className="fp-spin"
        aria-disabled={s === "spinning" || s === "empty" || s === "loading" || undefined}
        onClick={press}
      >
        {/* every word in one cell, so the button never changes size */}
        {[L.spin, L.again, L.retry].map((w) => (
          <span key={w} aria-hidden={w !== word || undefined} data-on={w === word || undefined}>
            {w}
          </span>
        ))}
      </button>
    </div>
  );
}
