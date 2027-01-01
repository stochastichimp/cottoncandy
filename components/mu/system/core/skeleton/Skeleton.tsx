"use client";
// @mu-release 1.0.0

/* ══ Skeleton ══════════════════════════════════════════════
   The shape of a list, row or card while it loads, in a reserved box, so
   nothing moves when the content lands. Bones are ink 7% (8% by night),
   shaped like what comes: a 10 pill in a 14/20 line, an 8 in a 13/18 line,
   a circle for a face, the plate's or the key's corner. One band, half the
   region's width, crosses the whole region and every bone reads the same
   band: ink +4% over 1.8s at calm, +8% over 1.4s at the expressive level,
   none at the still level or under reduced motion (bones only). It loops
   only while loading, and pauses off screen.

   No flash: a load that lands within --mu-wait-show (150ms) shows no
   skeleton; once shown it stays --mu-wait-hold (300ms) at least. delay
   and hold only lengthen them; a token set lower is the one way to
   shorten both, for every skeleton at once. The shape and the content share one grid cell,
   so the box is the taller of the two from the first frame. On landing the
   content's rows rise 3px and fade in, 22ms apart, in the same box. The
   region is aria-busy while it loads, named "Loading {label}", and says
   "{label} loaded" once, politely, through the block's announcer (never
   when it mounts loaded). It draws no light: a component that shows work
   over time draws its own.

   A load that fails (`failed`) never stays a skeleton: the shape holds its
   box, empty, and one line on the card's surface sits on its centre, "Couldn't load {label}", with a 24 Try again key
   (`onRetry`) after it. It is said once, politely; focus is not moved. */

import "../tokens.css";
import "./skeleton.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { announce } from "../announcer/Announcer";
import { Key } from "../key/Key";
import { fill, type SomeOf, useWords } from "../language";

export const BONES = ["line", "line-sm", "circle", "plate", "key", "block"] as const;
export type BoneKind = (typeof BONES)[number];

export type BoneProps = Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  /** line (a 10 pill in a 14/20 line, the default), line-sm (8 in 13/18), circle, plate, key or block. */
  kind?: BoneKind;
  /** Its length (a line, a block) or its side (a circle, a plate, a key): a CSS length or px. */
  width?: number | string;
  /** A block's or a key's height. */
  height?: number | string;
};

const px = (v?: number | string) => (typeof v === "number" ? `${v}px` : v);

/** One bone of a loading shape, the size of what it stands for. Hidden from a screen reader. */
export const Bone = forwardRef<HTMLSpanElement, BoneProps>(function Bone(
  { kind = "line", width, height, className, style, ...rest },
  ref,
) {
  return (
    <span
      data-slot="bone"
      aria-hidden
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-kind={kind}
      style={{ "--mu-bone-w": px(width), "--mu-bone-h": px(height), ...style } as CSSProperties}
      className={cn("mu-bone", className)}
    >
      <i />
    </span>
  );
});

/** Its own words, each with `{label}`, what loads; `retry` the key's. */
export type SkeletonLabels = { loading: string; loaded: string; failed: string; retry: string };
export const SKELETON_LABELS: SkeletonLabels = {
  loading: "Loading {label}",
  loaded: "{label} loaded",
  failed: "Couldn't load {label}",
  retry: "Try again",
};

export type SkeletonProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  /** false draws the shape; true lands the content in its place. */
  ready: boolean;
  /** What loads, for a screen reader: "{label} loaded" is said once. */
  label: string;
  /** The shape the content will have, drawn with Bone. */
  shape: ReactNode;
  children?: ReactNode;
  /** How long a load may take before the shape shows at all (ms): never less than --mu-wait-show (150). */
  delay?: number;
  /** The content comes over the shape, which goes under it, in place of a shape that is gone before it comes: for a
   * shape as tall as what it stands for. */
  over?: boolean;
  /** How long a shape stays once shown (ms): never less than --mu-wait-hold (300). */
  hold?: number;
  /** The load failed: the shape holds its box, still and stepped back, with "Couldn't load {label}" on it. */
  failed?: boolean;
  /** Try again on a failed load: a 24 key after the words (without it, the failure is only said). */
  onRetry?: () => void;
  /** Its words: `loading` ("Loading {label}", its name while it loads), `loaded` ("{label} loaded"), `failed`
      ("Couldn't load {label}") and `retry` ("Try again"). */
  labels?: SomeOf<SkeletonLabels>;
};

/* ms: what lands is there, its last row too */
const LANDS = 400;
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

// a wait token on the region (150ms, 0.3s), in ms; its own fallback where the tokens are missing
const wait = (el: Element | null, name: string, or: number) => {
  const v = el ? getComputedStyle(el).getPropertyValue(name).trim() : "";
  const n = Number.parseFloat(v);
  return Number.isFinite(n) ? (v.endsWith("ms") ? n : n * 1000) : or;
};

export const Skeleton = forwardRef<HTMLDivElement, SkeletonProps>(function Skeleton(
  { ready, label, shape, children, delay = 0, hold = 0, over, failed, onRetry, labels, className, ...rest },
  ref,
) {
  const L = useWords("core-skeleton", SKELETON_LABELS, labels);
  const el = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLDivElement);
  // wait (reserved, nothing drawn) → shape (bones) → landed (content); a region that mounts ready starts landed
  const [phase, setPhase] = useState(ready ? "content" : "wait");
  const since = useRef(0);
  const mounted = useRef(false);
  // what the timers read when they fire: the latest props and phase, never a stale render's
  const now = useRef({ phase, delay, hold, label, L });
  now.current = { phase, delay, hold, label, L };
  useEffect(() => {
    const first = !mounted.current;
    mounted.current = true;
    const at = now.current;
    const box = el.current;
    if (!ready) {
      setPhase("wait");
      const t = setTimeout(
        () => {
          since.current = performance.now();
          setPhase("shape");
        },
        Math.max(at.delay, wait(box, "--mu-wait-show", 150)),
      );
      return () => clearTimeout(t);
    }
    if (first) return;
    const t = setTimeout(
      () => {
        const { label: what, L: words } = now.current;
        setPhase("landed");
        announce(el.current, fill(words.loaded, { label: what }));
      },
      at.phase === "shape"
        ? Math.max(0, Math.max(at.hold, wait(box, "--mu-wait-hold", 300)) - (performance.now() - since.current))
        : 0,
    );
    return () => clearTimeout(t);
  }, [ready]);

  // one band across the region: each bone reads it at its own offset from the region's start
  useIso(() => {
    const box = el.current;
    if (phase !== "shape" || !box) return;
    const place = () => {
      const r = box.getBoundingClientRect();
      box.style.setProperty("--mu-skeleton-w", `${r.width}px`);
      for (const b of box.querySelectorAll<HTMLElement>(".mu-bone > i"))
        b.style.setProperty("--mu-bone-x", `${b.getBoundingClientRect().left - r.left}px`);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(box);
    // the band stops while the region is off screen
    const io = new IntersectionObserver(([e]) => box.toggleAttribute("data-away", !e?.isIntersecting));
    io.observe(box);
    return () => {
      ro.disconnect();
      io.disconnect();
    };
  }, [phase]);

  // landing: each row of the content rises in its turn
  useIso(() => {
    if (phase !== "landed") return;
    el.current?.querySelectorAll<HTMLElement>(":scope > .mu-skeleton-content > *").forEach((row, i) => {
      row.style.setProperty("--mu-skeleton-i", String(i));
    });
  }, [phase]);

  // a failed load: said once, politely, when it fails after the first render (never on mount); focus stays put
  const down = !!failed && !ready;
  const said = fill(L.failed, { label });
  const wasDown = useRef(down);
  useEffect(() => {
    if (down && !wasDown.current) announce(el.current, said);
    wasDown.current = down;
  }, [down, said]);

  const loading = phase === "wait" || phase === "shape";
  // `over`: the shape stays until the content is there
  useEffect(() => {
    if (!over || phase !== "landed") return;
    const t = setTimeout(() => setPhase("content"), LANDS);
    return () => clearTimeout(t);
  }, [over, phase]);
  const busy = loading && !down;
  return (
    <div
      data-slot="skeleton"
      {...rest}
      ref={el}
      data-mu-system="core"
      data-phase={phase}
      data-failed={down || undefined}
      data-over={over || undefined}
      // while it loads it is a group named for what loads, so a reader landing in it hears "Loading Agents"
      {...(busy && { role: "group", "aria-label": fill(L.loading, { label }) })}
      aria-busy={busy || undefined}
      className={cn("mu-skeleton", className)}
    >
      {(loading || down || (over && phase === "landed")) && (
        <div className="mu-skeleton-shape" aria-hidden>
          {shape}
        </div>
      )}
      <div
        data-slot="skeleton-content"
        className="mu-skeleton-content"
        aria-hidden={loading || down || undefined}
        inert={down || undefined}
      >
        {children}
      </div>
      {down && (
        <div className="mu-skeleton-failed">
          <p className="mu-skeleton-failed-line">
            <span>{said}</span>
            {onRetry && (
              <Key size={24} onClick={onRetry}>
                {L.retry}
              </Key>
            )}
          </p>
        </div>
      )}
    </div>
  );
});
