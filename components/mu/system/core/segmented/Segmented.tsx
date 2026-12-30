"use client";
// @mu-release 1.0.0

/* ══ Segmented ═════════════════════════════════════════════
   Two to five views of the same thing (Day | Week | Month), one always
   chosen. A well track at a 2 inset, 28, 32 (the default) or 36 tall
   (outer corners 8, 8 and 10, the thumb's 6, 6 and 8), 36 and full width
   to a finger. The thumb is the raised key, the one highlight, and it
   travels to the chosen option on spring.glide (placed without travel on
   first show; under reduced motion it moves at once). Words 13 at 500,
   ink-3, ink-2 under a pointer, ink when chosen; options are as wide as
   their words. An icon, or an icon and words. The arrows move and
   choose, round the ends, and pass over an option that is off (0.45,
   its reason its description and in the core tooltip, on a rest or a
   tap, as touch has no hover). A press under a pointer that hovers sinks
   the option's words 1px (the core press). An option may carry a count
   after its words (12, tabular, ink-3, on their baseline; the words cut
   first). On Base UI RadioGroup: `value` / `defaultValue` /
   `onValueChange`; a form sends `name`.

   SegmentedThumb is the raised key that travels, for any well whose
   chosen part is measured into --mu-seg-l and --mu-seg-r (tabs reuse it). */

import "../tokens.css";
import "./segmented.css";
import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  type ForwardedRef,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  type RefAttributes,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { useValue } from "../float";
import { composing, focusBy, pinInput } from "../input";
import type { Step } from "../key/Key";
import { OffReason } from "../tooltip/tip";
import { Unseen } from "../unseen";

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
/* an input method's keys belong to its composition: Base UI's own key handlers never see them */
const quiet = (e: KeyboardEvent) => {
  if (composing(e)) e.stopPropagation();
};
/* Home and End: the first and the last option the arrows reach (they pass over one that is off), chosen as an
   arrow chooses */
const ends = (e: KeyboardEvent<HTMLElement>) => {
  if (composing(e) || (e.key !== "Home" && e.key !== "End")) return;
  if (!(e.target as HTMLElement).matches("[role=radio]")) return;
  const on = e.currentTarget.querySelectorAll<HTMLElement>('[role=radio]:not([aria-disabled="true"])');
  const to = on[e.key === "Home" ? 0 : on.length - 1];
  if (!to) return;
  e.preventDefault();
  focusBy(to, { preventScroll: false });
  to.click();
};

/** How large a box is drawn against how it is laid out: 1 at rest, less while a float it stands in scales in. A place
    measured on screen is divided by it, so it lands where the box will rest. */
const drawnAt = (el: HTMLElement) => {
  const laid = Number.parseFloat(getComputedStyle(el).width);
  return laid ? el.getBoundingClientRect().width / laid || 1 : 1;
};

/** Options that share a finger's full-width track (CSS gives them a flex-grow), or that give way in a narrow one
    (their words really overflow, read from the words themselves, never from a fractional width, which an engine
    without calc-size gives every option), land on whole pixels, as the key does: each edge of the shares the track
    gave them rounds, so they still add up to the track. A share can still give way, so the track narrows with its
    column (a phone turned upright) and the shares are measured again. Elsewhere it clears. */
export function snapShares(items: HTMLElement[]) {
  for (const i of items) i.style.removeProperty("flex");
  const first = items[0];
  const parent = first?.parentElement;
  const cut = items.some((i) => {
    if (!i.matches(".mu-seg-opt")) return false;
    // the words' own line, or (words that aren't plain text) the words' box
    const t = i.querySelector<HTMLElement>(".mu-seg-text") ?? i.querySelector<HTMLElement>(".mu-seg-words");
    return !!t && t.scrollWidth > t.clientWidth;
  });
  if (!first || !parent) return;
  const shared = getComputedStyle(first).flexGrow !== "0";
  if (!shared && !cut) return;
  // equal shares that cut a word: each has its own words' width first, and they share what is left
  if (shared && cut) for (const i of items) i.style.flex = "1 1 auto";
  const k = drawnAt(parent);
  const at = parent.getBoundingClientRect().left;
  const edges = items.map((i) => {
    const r = i.getBoundingClientRect();
    return [Math.round((r.left - at) / k), Math.round((r.right - at) / k)];
  });
  items.forEach((i, n) => {
    const [l, r] = edges[n] as [number, number];
    i.style.setProperty("flex", `0 1 ${r - l}px`);
  });
}

/** Calls `fn` at once when the page restyles: an attribute on the root (a class, a theme, a text size, dir), a
    stylesheet in the head, or the page's web fonts landing. A ResizeObserver waits for the next frame, and a starved or
    background page may draw none for a second (WebKit on Linux), so a thumb read in between sat where the old type put
    it; and a face that lands narrower than the fallback resizes nothing a snapped share holds. Returns the stop. */
export function onRestyle(fn: () => void) {
  const mo = new MutationObserver(fn);
  mo.observe(document.documentElement, { attributes: true });
  mo.observe(document.head, { childList: true, subtree: true, characterData: true });
  // the page's faces still loading: read again once, when they have all landed (WebKit says no loadingdone, so ready
  // is read); once only, so a busy page is never measured again on every face it loads later
  let live = true;
  const fonts = document.fonts;
  if (fonts?.status === "loading") void fonts.ready.then(() => live && fn());
  return () => {
    live = false;
    mo.disconnect();
  };
}

/** The raised key that travels: its rim, paint and drop, each clipped to --mu-seg-l / --mu-seg-r (paint only). The
    fills are on the layers' pseudo-elements, so a contrast reader that takes a layer's whole box as the words' ground
    (it can't see a clip) reads the options on the well, where they are, not on a rim the size of the track. */
export function SegmentedThumb({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <span aria-hidden="true" className={cn("mu-seg-thumb", className)} style={style}>
      <span className="mu-seg-drop">
        <span />
      </span>
      <span className="mu-seg-key">
        <span />
      </span>
    </span>
  );
}

const words = (n: ReactNode) => (typeof n === "string" ? <span className="mu-seg-text">{n}</span> : n);
/* an option's count: drawn as the figure, said after the words, set apart ("Inbox, 4"), or as its label */
function Count({ count, label }: { count: ReactNode; label?: string }) {
  const said = label ?? (typeof count === "string" || typeof count === "number" ? count : undefined);
  return (
    <span className="mu-seg-count">
      {said != null ? (
        <>
          <span aria-hidden="true">{count}</span>
          <Unseen>{`, ${said}`}</Unseen>
        </>
      ) : (
        count
      )}
    </span>
  );
}

export type SegmentedOption<V extends string = string> = {
  value: V;
  /** The option's words (or its icon, with `label` for its name). */
  children: ReactNode;
  /** An icon-only option's name. */
  label?: string;
  /** An icon before the words. */
  icon?: ReactNode;
  /** A figure after the words, as a key's count (12, tabular, ink-3, on their baseline; the words cut first). */
  count?: ReactNode;
  /** What the count says to a reader ("4 unread"); left out, the figure itself, set apart from the words. */
  countLabel?: string;
  /** Can't be chosen now: give a `reason`. */
  disabled?: boolean;
  reason?: string;
};

/** The steps of the ladder a track is drawn at. */
export const SEGMENTED_SIZES = [28, 32, 36] as const satisfies readonly Step[];

export type SegmentedProps<V extends string = string> = Omit<
  ComponentPropsWithoutRef<"div">,
  "defaultValue" | "onChange" | "children"
> & {
  /** The views, in order (two to five). */
  options: SegmentedOption<V>[];
  /** The chosen view (controlled, with onValueChange). */
  value?: V;
  /** The view chosen at first (uncontrolled); the first without one. */
  defaultValue?: V;
  /** Every choice, as it is made. */
  onValueChange?: (value: V) => void;
  /** What the views are, for a screen reader ("Range"). */
  label: string;
  /** Its height on the ladder: 28, 32 (the default) or 36; 36 to a finger. */
  size?: (typeof SEGMENTED_SIZES)[number];
  /** The form field's name. */
  name?: string;
  /** Fill the column: the options share it evenly and never cut their words; with more words than room the track
      grows past the column, so give it a scroller. Left out, the options are as wide as their words. */
  fill?: boolean;
};

function SegmentedInner<V extends string>(
  {
    options,
    value,
    defaultValue,
    onValueChange,
    label,
    size = 32,
    name,
    fill,
    className,
    style,
    ...rest
  }: SegmentedProps<V>,
  ref: ForwardedRef<HTMLDivElement>,
) {
  // the choice: held by the host (with onValueChange) or by itself, through the core's useValue
  const [chosen, choose] = useValue<V | undefined>(value, defaultValue ?? options[0]?.value, (v) =>
    onValueChange?.(v as V),
  );
  const box = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => box.current as HTMLDivElement);
  const [ready, setReady] = useState(false);
  // under dir="rtl" the arrows mirror: Base UI takes the side from its DirectionProvider, so it is told the page's
  const [dir, setDir] = useState<"ltr" | "rtl">("ltr");
  // said only when it is another one: beside a picture that moves, a word every frame never lets the page rest
  const turnTo = () => {
    const now = box.current && getComputedStyle(box.current).direction === "rtl" ? "rtl" : "ltr";
    if (now !== dir) setDir(now);
  };
  useIso(turnTo, []);
  // later ones are read when the page has been laid out: never in the middle of a change
  useEffect(turnTo);
  // the thumb's edges: the chosen option's box, measured within the track (whole, once a finger's shares snap), again
  // on a resize and at once on a restyle
  useIso(() => {
    const el = box.current;
    if (!el) return;
    const place = () => {
      snapShares([...el.querySelectorAll<HTMLElement>(":scope > .mu-seg-opt")]);
      const on = el.querySelector<HTMLElement>("[data-checked]");
      // nothing chosen (a host that clears it): no thumb is left under the last one
      if (!on) {
        for (const p of ["--mu-seg-l", "--mu-seg-r"]) el.style.removeProperty(p);
        return;
      }
      const k = drawnAt(el);
      const b = el.getBoundingClientRect();
      const o = on.getBoundingClientRect();
      el.style.setProperty("--mu-seg-l", `${(o.left - b.left) / k - el.clientLeft}px`);
      el.style.setProperty("--mu-seg-r", `${(b.right - o.right) / k - el.clientLeft}px`);
    };
    place();
    const ro = new ResizeObserver(place);
    ro.observe(el);
    for (const c of el.children) ro.observe(c);
    const stop = onRestyle(place);
    return () => {
      ro.disconnect();
      stop();
    };
  }, [chosen, options.length, size, fill]);
  // placed, then it may travel: the first show never slides in from the start
  useEffect(() => {
    const id = requestAnimationFrame(() => setReady(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <DirectionProvider direction={dir}>
      <RadioGroup
        data-slot="segmented"
        {...(rest as object)}
        ref={box}
        data-mu-system="core"
        data-size={size}
        data-fill={fill || undefined}
        data-ready={ready || undefined}
        aria-label={label}
        name={name}
        value={chosen}
        onValueChange={(v: unknown) => choose(v as V)}
        className={cn("mu-seg", className)}
        style={style}
        onKeyDownCapture={quiet}
        onKeyDown={ends}
      >
        <SegmentedThumb />
        {options.map((o) => (
          // off with a reason: its description, and the core tooltip on a rest or a tap (OffReason)
          <OffReason key={o.value} reason={o.disabled ? o.reason : undefined}>
            <Radio.Root
              value={o.value}
              readOnly={o.disabled}
              aria-disabled={o.disabled || undefined}
              data-disabled={o.disabled || undefined}
              nativeButton
              render={<button type="button" />}
              inputRef={pinInput()}
              data-slot="segmented-option"
              className="mu-seg-opt mu-hit mu-press"
              data-icon={(o.label != null && o.icon == null) || undefined}
              aria-label={o.label}
            >
              <span className="mu-seg-words">
                {o.icon}
                {o.count != null ? (
                  <span className="mu-seg-said">
                    {words(o.children)}
                    <Count count={o.count} label={o.countLabel} />
                  </span>
                ) : (
                  words(o.children)
                )}
              </span>
            </Radio.Root>
          </OffReason>
        ))}
      </RadioGroup>
    </DirectionProvider>
  );
}

/* generic over its values, so forwardRef's result is typed back to the generic signature */
export const Segmented = forwardRef(SegmentedInner) as <V extends string = string>(
  props: SegmentedProps<V> & RefAttributes<HTMLDivElement>,
) => ReactElement | null;
