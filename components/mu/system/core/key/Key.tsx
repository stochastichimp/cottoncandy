"use client";
// @mu-release 1.0.0

/* ══ Key ═══════════════════════════════════════════════════
   The one button of the agent kit: a raised key on the ladder (24, 28,
   32, 36, 40; 32 and up are 44 to a finger, as a field is), its corner
   from the host's --radius by step (6 at 24 and 28, 8 above, at the
   default 10). Raised by default (a 1px rim drawn inside, a lit top, a
   2px contact shadow); ghost for quiet row actions, 4 in from the step's
   padding; solid for the one primary step (the host's --primary, or
   --mu-key-fill if a piece says otherwise); danger rests as red words,
   and `confirm` draws its confirming step solid in cherry. With `href` it
   is a link in the same look; with `render`, any element you hand it.

   Behaviour: a target of 24 to a pointer and 44 to a finger (a centred
   ::after, stopped at half the gap a row names, so neighbours never
   overlap); pressed 0.97 in 90ms and back over 200ms, unless it opens a
   popup; hover only on a fine pointer; a ring on keyboard focus only.
   Disabled stays focusable and says why (`reason`): in the core tooltip on
   a rest, a Tab onto it or a tap (touch has no hover), and as its description
   (aria-describedby, a hidden line a screen reader reads, Safari's too);
   a key a tooltip already wraps leaves the tip to it. Busy holds the widest
   width (its face may take a second line, busySub), waits --mu-wait before it shows, and presses wait. An icon-only
   key is square and its `label` is its name, shown in the core tooltip on a
   rest, a Tab onto it or a tap (with its `shortcut` in a keycap). Words
   that don't fit cut with an ellipsis (a count after them never cuts),
   and the full words show on hover.

   Twice (`confirm="twice"`, danger's): the first press arms it, drawn
   solid in cherry and saying "Confirm"; the second acts. 3s, Escape, a
   press elsewhere or leaving it disarms. A result (`state`, written as
   data-state): done shows a tick in the ok ink and `doneLabel`, failed
   the fail edge, the fail ink and `failLabel`, each a face of its own
   in the one cell, so the width holds.

   Hold to confirm (`confirm="hold"`, a step with no undo): held by a
   pointer, Space or Enter for --mu-hold (or `holdMs`), a flat fill runs
   from the start edge and the key acts once; let go early and it springs
   back and says "Keep holding". The progress is --mu-hold-p (0 to 1) with
   data-holding and data-held, so a piece can draw its own. An assistive
   press (a screen reader's, voice control's) can't hold: it asks once more
   and the second press acts. The hold is announced politely, once. */

import "../tokens.css";
import "./key.css";
import {
  type AnchorHTMLAttributes,
  type ComponentPropsWithoutRef,
  type CSSProperties,
  cloneElement,
  type FocusEvent,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type Ref,
  type SyntheticEvent,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { composing, focusBy, gave } from "../input";
import { useWords } from "../language";
import { InTooltip, OffReason, useNameTip } from "../tooltip/tip";
import { UNSEEN, Unseen } from "../unseen";

/** The ladder: a control's height, 24 to 40. A `size` is a number in px of what the part draws: a core control drawn
 * at these heights takes one of them (or a few, `Extract<Step, …>`); a part off the ladder takes its own drawn size and
 * says so where it is typed (a glyph, a switch's track, a box, a row of 62). A dialog's width alone keeps its words.
 * Every word set: core/tokens.md. */
export const STEPS = [24, 28, 32, 36, 40] as const;
export type Step = (typeof STEPS)[number];
/** What a thing means, the one word set every core `tone` takes: ok (done well), fail, ask (needs a person), work
 * (the model at work), info (a file, a fact); a part may add its own neutral (ink, pink, none). Where a process is
 * is a `RunState` (core/marks). */
export type Tone = "ok" | "fail" | "ask" | "work" | "info";
// the name's tip shows on a focus Tab or an arrow moved there, never on one a script gave (a layer's first key as it
// opens: its first Esc then shuts the layer, not a tip)
let moved = false;
if (typeof document !== "undefined") {
  document.addEventListener("keydown", (e) => (moved = !composing(e) && /^(Tab|Arrow)/.test(e.key)), true);
  document.addEventListener("pointerdown", () => (moved = false), true);
}
export const INTENTS = ["raised", "ghost", "solid", "danger"] as const;
export type KeyIntent = (typeof INTENTS)[number];
/** The key's height: a step of the ladder. */
export type KeySize = Step;

/* a hold acts while the pointer or the key is still down: the rest of that press (its click as it lifts, the key's
   repeats) is spent, so a key that takes this one's place never takes it for a press of its own */
const spend = () => {
  const eat = (e: Event) => {
    const k = (e as KeyboardEvent).key;
    if (!e.isTrusted || (e.type !== "click" && k !== " " && k !== "Enter")) return;
    e.preventDefault();
    e.stopPropagation();
  };
  const eaten = ["click", "keydown", "keyup"];
  const lifts = ["pointerup", "pointercancel", "keyup", "blur"];
  const end = (e: Event) => {
    // the key that takes the focus blurs this one: only the window's own blur ends the press
    if (e.type === "blur" && e.target !== window) return;
    for (const n of lifts) window.removeEventListener(n, end, true);
    // the click of this press comes with its lift
    setTimeout(() => {
      for (const n of eaten) window.removeEventListener(n, eat, true);
    });
  };
  for (const n of eaten) window.addEventListener(n, eat, true);
  for (const n of lifts) window.addEventListener(n, end, true);
};

type Hold = { confirm: "hold"; holdMs?: number };
type NoHold = { holdMs?: never };
/** confirm is danger's alone, but for a hold, which a solid step may take too */
type KeyStep =
  | ({ intent?: "raised" | "ghost"; confirm?: never } & NoHold)
  | ({ intent: "solid" } & (({ confirm?: never } & NoHold) | Hold))
  | ({ intent: "danger" } & (({ confirm?: boolean | "twice" } & NoHold) | Hold));
/** words (with a glyph or not), or a glyph alone, which then needs its name */
type KeyFace = { children: ReactNode; label?: never } | { icon: ReactNode; label: string; children?: never };
/** a button; a link (it never waits, toggles or confirms); or an element you hand it */
type KeyAs =
  | { href?: never; render?: never }
  | ({
      href: string;
      render?: never;
      busy?: never;
      busyLabel?: never;
      busyUnseen?: never;
      busySub?: never;
      pressed?: never;
      confirm?: never;
      type?: never;
    } & Pick<AnchorHTMLAttributes<HTMLAnchorElement>, "target" | "rel" | "download" | "hrefLang" | "referrerPolicy">)
  | { render: ReactElement; href?: never };

export type KeyProps = Omit<ComponentPropsWithoutRef<"button">, "children"> & {
  /** The words. */
  children?: ReactNode;
  /** The height, on the ladder: 28 for an action in a card, 24 for an icon key in a message row. */
  size?: Step;
  intent?: KeyIntent;
  /** With danger: `true` draws the confirming step solid in cherry (a dialog's verb); `"twice"` arms on the first
   * press (solid cherry, "Confirm") and acts on the second; `"hold"` acts only when held (danger or solid). */
  confirm?: boolean | "twice" | "hold";
  /** A hold's length in ms; left out, --mu-hold (1000ms). The approval's shorter hold is --mu-hold-short. */
  holdMs?: number;
  /** A glyph before the words, or alone (then `label` names it). */
  icon?: ReactNode;
  /** A glyph after the words: a chevron turns over while the key's popup is open (aria-expanded). */
  iconEnd?: ReactNode;
  /** An icon-only key's name, shown in the core tooltip too. */
  label?: string;
  /** Where its name's tip (or its `reason`'s) stands; "inline-end" in a column of icon keys, so it lies on none of
   * them. It flips where there is no room. */
  tipSide?: "top" | "bottom" | "inline-start" | "inline-end";
  /** The key that does the same ("⌘K"): in a keycap in the key's tooltip, and its aria-keyshortcuts. */
  shortcut?: string;
  /** Presses wait and the spinner takes the icon's place; the width holds. */
  busy?: boolean;
  /** What it says while busy; left out, its words stay. */
  busyLabel?: ReactNode;
  /** `busyLabel` is said to a reader and never drawn: the busy face is the spinner alone (an icon key's "Copying"). */
  busyUnseen?: boolean;
  /** A second, quieter line while busy, under `busyLabel` (or under the words): a switcher's "Switching…" under the
   * new name. Drawn as `sub` is (12, ink-3, cut on its own); left out, the busy face has none. */
  busySub?: ReactNode;
  /** A figure after the words (12, tabular, ink-3, on the words' baseline, never cut: the words cut first); on an
   * icon-only key, a 16 pill cut out of the surface on the glyph's top-end corner, its meaning in `label`. */
  count?: ReactNode;
  /** What the count says to a reader ("12 unread"), in its place; left out, the figure itself, set apart. */
  countLabel?: string;
  /** Where its last run landed: `done` (a tick and `doneLabel`) or `failed` (the fail edge and `failLabel`), until
   * you clear it. Written as data-state. */
  state?: "done" | "failed";
  /** What a done key says ("Saved"); left out, its words. An icon-only key shows its tick alone and says this. */
  doneLabel?: ReactNode;
  /** What a failed key says ("Not sent"); left out, its words. */
  failLabel?: ReactNode;
  /** A second, quieter line under the words (12, ink-3), cut with an ellipsis: an avatar-led key's email. */
  sub?: ReactNode;
  /** More words after the words, on their line, in their look: they cut first, down to nothing, while the words hold
   * (a picker's " · Work" after its model). Spaces are kept as written. */
  more?: ReactNode;
  /** The words take the room between the glyphs, at the start: the glyph before them at the key's start, the one after
   * at its end (a picker in a set width). */
  fill?: boolean;
  /** Why it can't be pressed now (with `disabled`): it stays focusable, its tip and description say so. */
  reason?: string;
  /** A toggle: on or off (aria-pressed); a raised key sinks, a quiet one holds a wash. */
  pressed?: boolean;
  /** A notice: ink, or a tone, `ask`, `fail`, `info`. `false` keeps its place, so a row never moves when it comes. */
  dot?: boolean | Extract<Tone, "ask" | "fail" | "info">;
  /** A hold's words: `keep` (let go early), `again` (an assistive press), `hold` (announced as it starts); twice's
   * `armed` ("Confirm"). */
  labels?: { keep?: string; again?: string; hold?: string; armed?: string };
  /** A link in the key's look. */
  href?: string;
  /** Any element in the key's look (a router's link): it takes the key's props and words. */
  render?: ReactElement;
} & KeyFace &
  KeyStep &
  KeyAs;

const TONE = { ask: "amber", fail: "cherry", info: "sky" };
// how long a twice key stays armed
const ARM = 3000;
// a shortcut's signs by their names, for aria-keyshortcuts ("⌘K" is Meta+K)
const SIGN: Record<string, string> = { "⌘": "Meta+", "⌥": "Alt+", "⇧": "Shift+", "⌃": "Control+" };
const TICK = (
  <svg className="mu-key-tick" viewBox="0 0 14 14" aria-hidden="true">
    <path d="M3 7.2l2.6 2.6L11 4.4" />
  </svg>
);
// a timing token in ms, read with its unit: shipped (minified) CSS says 1s for 1000ms
const time = (el: Element | null, name: string, v = getComputedStyle(el as Element).getPropertyValue(name)) =>
  parseFloat(v) * (/\ds/.test(v) ? 1e3 : 1);
// one polite voice for every key on the page
let voice: HTMLElement | undefined;
const say = (words: string) => {
  if (!voice) {
    voice = document.createElement("div");
    voice.setAttribute("aria-live", "polite");
    voice.className = UNSEEN; // core Unseen's recipe, fixed so the page never scrolls to it
    voice.style.position = "fixed";
    document.body.append(voice);
  }
  voice.textContent = words;
};
const wrap = (n: ReactNode) =>
  typeof n === "string" || typeof n === "number" ? (
    <span className="mu-key-words" data-slot="key-words">
      {n}
    </span>
  ) : (
    n
  );

// biome-ignore lint/suspicious/noExplicitAny: one handler type for a button, a link or a rendered element
type Ev = SyntheticEvent<any> & Record<string, any>;

/** Its words while it is held or armed, for a language pack ("core-key"). */
export const KEY_LABELS = { keep: "Keep holding", again: "Press again", armed: "Confirm", hold: "Hold for {s} s" };

export const Key = forwardRef<HTMLButtonElement | HTMLAnchorElement, KeyProps>(function Key(props, ref) {
  const {
    children,
    size = 28,
    intent = "raised",
    confirm,
    holdMs,
    icon,
    iconEnd,
    label,
    tipSide,
    shortcut,
    busy,
    busyLabel,
    busyUnseen,
    busySub,
    count,
    countLabel,
    state,
    doneLabel,
    failLabel,
    sub,
    more,
    fill,
    reason,
    pressed,
    dot,
    labels,
    href,
    render,
    disabled,
    title,
    style,
    className,
    ...rest
  } = props as KeyProps & { href?: string; render?: ReactElement; holdMs?: number };
  const el = useRef<HTMLButtonElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLButtonElement);
  // off with a reason: its description, and the core tooltip unless one already names it (OffReason)
  const why = disabled ? reason : undefined;
  const [st, set] = useState("");
  const [tipOn, setTip] = useState(false);
  const given = useRef(false);
  const h = useRef({ x: Number.NaN, y: 0 } as {
    t?: ReturnType<typeof setTimeout>;
    x: number;
    y: number;
    pass?: boolean;
    said?: boolean;
    held?: boolean;
  }).current;
  // aria-disabled from a caller holds it as disabled does: presses, Enter and Space do nothing
  const off = disabled || busy || `${rest["aria-disabled"]}` === "true";
  const hold = confirm === "hold";
  const twice = confirm === true || confirm === "twice";
  // twice arms on the first press: only danger's "twice", never a dialog's confirming verb (true)
  const arms = confirm === "twice" && intent === "danger";
  const armed = st === "armed";
  const L = useWords("core-key", KEY_LABELS, labels);
  // a result: the prop, or the data-state a caller wrote by hand (core/action.md)
  const at = (rest as Record<string, unknown>)["data-state"];
  const result = state ?? (at === "done" || at === "failed" ? at : undefined);
  const results = result != null || doneLabel != null || failLabel != null;
  const later = (f: () => void, ms = time(el.current, "--mu-dwell")) => {
    clearTimeout(h.t);
    h.t = setTimeout(f, ms);
  };
  const stop = (keep: boolean) => {
    if (st !== "holding") return;
    set(keep ? "keep" : "");
    later(() => set(""));
  };
  const start = () => {
    if (off || st === "holding") return;
    const ms = holdMs ?? time(el.current, "--mu-hold");
    set("holding");
    if (!h.said) say((L.hold ?? "").replace("{s}", `${ms / 1000}`));
    h.said = true;
    later(() => {
      set("held");
      // the pass is this click's alone: a key that went off meanwhile keeps none for the next press
      h.pass = true;
      spend();
      el.current?.click();
      h.pass = false;
      later(() => set(""));
    }, ms);
  };
  useEffect(() => {
    if (st !== "holding") return;
    const away = () => document.hidden && stop(false);
    document.addEventListener("visibilitychange", away);
    return () => document.removeEventListener("visibilitychange", away);
  });
  useEffect(() => () => clearTimeout(h.t), [h]);
  // armed: 3s, Escape or a press anywhere else disarms
  useEffect(() => {
    if (!armed) return;
    const t = setTimeout(() => set(""), ARM);
    const away = (e: PointerEvent) => !el.current?.contains(e.target as Node) && set("");
    const esc = (e: KeyboardEvent) => !composing(e) && e.key === "Escape" && set("");
    document.addEventListener("pointerdown", away, true);
    document.addEventListener("keydown", esc);
    return () => {
      clearTimeout(t);
      document.removeEventListener("pointerdown", away, true);
      document.removeEventListener("keydown", esc);
    };
  }, [armed]);
  // a done face is said once as it comes, never on a first show (a failure is said by whoever ran it: core/action)
  const was = useRef(result);
  useEffect(() => {
    if (result === "done" && was.current !== "done" && typeof doneLabel === "string") say(doneLabel);
    was.current = result;
  }, [result, doneLabel]);

  // a handler of the key's own runs after the one you pass
  const on = (name: string, f: (e: Ev) => unknown) => (e: Ev) => {
    (rest as Record<string, (e: Ev) => void>)[name]?.(e);
    f(e);
  };
  const key = (up: boolean) => (e: Ev) => {
    if (composing(e)) return;
    if (e.key === "Escape") stop(false);
    if (e.key !== " " && e.key !== "Enter") return;
    e.preventDefault();
    if (up) stop(true);
    else if (!e.repeat) start();
  };
  const holdOn = hold && {
    onPointerDown: on("onPointerDown", (e) => {
      if (e.button) return;
      h.x = e.clientX;
      h.y = e.clientY;
      start();
    }),
    onPointerMove: on("onPointerMove", (e) => {
      // moved off: a hold is a still press (before a press, no point is kept and nothing moves)
      if (Math.hypot(e.clientX - h.x, e.clientY - h.y) > 10) stop(true);
    }),
    onPointerUp: on("onPointerUp", () => stop(true)),
    onPointerCancel: on("onPointerCancel", () => stop(true)),
    onPointerLeave: on("onPointerLeave", () => stop(true)),
    onKeyDown: on("onKeyDown", key(false)),
    onKeyUp: on("onKeyUp", key(true)),
    onBlur: on("onBlur", () => (st === "again" ? set("") : stop(false))),
  };
  const armOn = arms && { onBlur: on("onBlur", () => armed && set("")) };
  const mine = render?.props as
    | { href?: string; onClick?: (e: Ev) => void; type?: "button"; ref?: Ref<HTMLElement> }
    | undefined;
  // the node goes to the rendered element's own ref too; and a node drawn again in place of the focused one (a router's
  // link gone off) takes the focus it lost
  const theirs = mine?.ref;
  const node = useCallback(
    (n: HTMLButtonElement | null) => {
      if (!n) h.held = !!el.current && el.current === document.activeElement;
      else if (h.held && document.activeElement === document.body) focusBy(n);
      el.current = n;
      if (typeof theirs === "function") theirs(n);
      else if (theirs) theirs.current = n;
    },
    [theirs, h],
  );
  const click = (e: Ev) => {
    if (off) return e.preventDefault();
    if (hold && !h.pass) {
      // a pointer's click after a hold: the timer acts, never the click; an assistive press asks once more
      if (e.detail || st !== "again") {
        e.preventDefault(); // nothing is followed or sent until the hold is kept
        if (!e.detail) {
          set("again");
          say(L.again);
        }
        return;
      }
      set("");
    }
    if (arms && !armed) {
      e.preventDefault(); // a submit key sends nothing until it is confirmed
      set("armed");
      say(L.armed);
      return;
    }
    if (armed) set("");
    h.pass = false;
    // the rendered element's own press, then the key's, unless a router's link was told not to go (a plain element that
    // prevents its default goes its own way, so the key's still runs)
    mine?.onClick?.(e);
    if (mine?.onClick && e.defaultPrevented && typeof render?.type !== "string") return;
    rest.onClick?.(e as never);
  };
  // an icon-only key's name (or a shortcut) in the core tooltip, unless one is round it, it is off with a reason (that
  // tip is the reason's) or it has a title of its own
  const inTip = useContext(InTooltip);
  const named = !why && !inTip && title === undefined && ((icon != null && children == null) || shortcut != null);
  const tip = title ?? why ?? (named ? undefined : label);
  // its name in the core tooltip's look, the layer loaded on its first rest, focus or press
  // a focus opens it only when Tab or an arrow moved it there: a layer's first key, focused as the layer commits (where
  // React's own focus handlers never run), opens none, so the layer's first Esc shuts the layer; nor does the key a
  // layer gave focus as it opened by an arrow (a list's ArrowDown)
  const nameTip = useNameTip(el, {
    on: named,
    side: tipSide,
    open: tipOn,
    onOpenChange: (o, why) => setTip(o && !given.current && (why !== "focus" || (moved && !gave(el.current)))),
  });
  // the full words on hover, wherever they are cut
  const peek = on("onPointerEnter", (e) => {
    const w = e.currentTarget.querySelector(".mu-key-words");
    if (w && !tip && !named) e.currentTarget.title = w.scrollWidth > w.clientWidth ? w.textContent : "";
  });

  // a second line stacks under the words, the two cut on their own; a count follows the words on their baseline, out
  // of their cut, so the words cut first and the figure stays whole (on an icon-only key it is a pill on the glyph's
  // corner, below). Said, it is set apart from the words ("Inbox, 12"), or says its countLabel
  const spoken = countLabel ?? (typeof count === "string" || typeof count === "number" ? count : undefined);
  const tally = count != null && (
    <span className="mu-key-count">
      {children != null && spoken != null ? (
        <>
          <span aria-hidden="true">{count}</span>
          <Unseen>{`, ${spoken}`}</Unseen>
        </>
      ) : (
        count
      )}
    </span>
  );
  // more words after the words: the two on one line, the more cut first
  const own =
    more != null && children != null ? (
      <span className="mu-key-pair" data-slot="key-pair">
        <span className="mu-key-words" data-slot="key-words">
          {children}
        </span>
        <span className="mu-key-more" data-slot="key-more">
          {more}
        </span>
      </span>
    ) : (
      wrap(children)
    );
  const said =
    children != null && tally ? (
      <span className="mu-key-said">
        {own}
        {tally}
      </span>
    ) : (
      own
    );
  // words over a quieter second line: the key's own (sub), or its busy face's (busySub)
  const lines = (top: ReactNode, under: ReactNode) => (
    <span className="mu-key-lines" data-slot="key-lines">
      {top}
      <span className="mu-key-sub" data-slot="key-sub">
        {under}
      </span>
    </span>
  );
  const words = sub != null ? lines(said, sub) : said;
  // the face that is on carries the key's name; the others are hidden from a reader at once, as their visibility
  // turns at once, so the name is never read twice ("Save Saving") while the faces cross
  const face = (on: boolean) => (on ? { "data-on": true } : { "aria-hidden": true });
  const waits = busy !== undefined;
  // an icon-only key has no room for a result's words: its tick, or its glyph on the fail edge, says it (a done one's
  // are still said, above)
  const square = icon != null && children == null;
  const faces = waits || hold || arms || results;
  // the face that shows: busy, then a hold's or twice's words, then a result, else the key's own
  const now = busy ? "busy" : st === "keep" || st === "again" || armed ? st : (result ?? "rest");
  const inner = (
    <>
      {faces ? (
        <span className="mu-key-faces" data-slot="key-faces">
          <span className="mu-key-face" data-slot="key-face" {...face(now === "rest")}>
            {icon}
            {words}
          </span>
          {waits && (
            <span className="mu-key-face" data-slot="key-face" {...face(busy)}>
              <i className="mu-key-spin" />
              {busyLabel ? (
                busyUnseen ? (
                  <Unseen>{busyLabel}</Unseen>
                ) : busySub != null ? (
                  lines(wrap(busyLabel), busySub)
                ) : (
                  wrap(busyLabel)
                )
              ) : busySub != null ? (
                lines(said, busySub)
              ) : (
                words
              )}
            </span>
          )}
          {hold && (
            <>
              <span className="mu-key-face" data-slot="key-face" {...face(st === "keep")}>
                {wrap(L.keep)}
              </span>
              <span className="mu-key-face" data-slot="key-face" {...face(st === "again")}>
                {wrap(L.again)}
              </span>
            </>
          )}
          {arms && (
            <span className="mu-key-face" data-slot="key-face" {...face(armed)}>
              {wrap(L.armed)}
            </span>
          )}
          {results && (
            <>
              <span className="mu-key-face" data-slot="key-face" {...face(now === "done")}>
                {TICK}
                {square ? null : doneLabel != null ? wrap(doneLabel) : words}
              </span>
              <span className="mu-key-face" data-slot="key-face" {...face(now === "failed")}>
                {icon}
                {square ? null : failLabel != null ? wrap(failLabel) : words}
              </span>
            </>
          )}
        </span>
      ) : (
        <>
          {icon}
          {words}
        </>
      )}
      {children == null && tally}
      {iconEnd != null && <span className="mu-key-end">{iconEnd}</span>}
    </>
  );
  // twice armed is drawn solid at danger's quiet padding, so arming never moves its width
  const shown =
    (confirm === true && intent === "danger") || armed ? "solid" : hold && intent === "solid" ? "raised" : intent;
  // a rendered link keeps its own address (yours on the key wins), and is a link here too; an element with none is
  // never handed an empty one
  const to = href ?? mine?.href;
  const link = to != null;
  const all = {
    "data-slot": "key",
    ...rest,
    ...holdOn,
    ...armOn,
    ref: node,
    "data-mu-system": "core",
    type: link || render ? (rest.type ?? mine?.type) : (rest.type ?? "button"),
    ...(link && { href: off ? undefined : to }),
    role: link && off ? "link" : rest.role,
    tabIndex: link && off ? 0 : rest.tabIndex,
    "data-size": size,
    "data-intent": shown,
    "data-quiet": shown === "ghost" || shown === "danger" || arms || undefined,
    "data-confirm": (intent === "danger" && twice && "twice") || (hold && "hold") || undefined,
    "data-square": square || undefined,
    "data-fill": fill || undefined,
    "data-pressed": pressed || undefined,
    "data-holding": st === "holding" || undefined,
    "data-held": st === "held" || undefined,
    "data-armed": armed || undefined,
    "data-state": result ?? (at as string | undefined),
    "aria-keyshortcuts":
      rest["aria-keyshortcuts"] ?? (shortcut ? [...shortcut].map((c) => SIGN[c] ?? c).join("") : undefined),
    "aria-pressed": pressed ?? rest["aria-pressed"],
    "aria-label": label ?? rest["aria-label"],
    "aria-disabled": off || rest["aria-disabled"] || undefined,
    "aria-busy": busy || undefined,
    // an off key's reason: OffReason moves it from a native title into the core tooltip
    title: tip,
    ...nameTip.props,
    style: holdMs ? ({ ...style, "--mu-key-hold": `${holdMs}ms` } as CSSProperties) : style,
    // the core target and, but for a hold (it answers with its fill), the core press
    className: cn("mu-key", "mu-hit", !hold && "mu-press", className),
    onClick: click,
    // a middle press is no click: it opens no address while the key is off, or asks for a hold or a second press
    ...((off || hold || arms) && { onAuxClick: on("onAuxClick", (e) => e.preventDefault()) }),
    onPointerEnter: peek,
    // a focus a script gave opens no tip (the pointer's rest, later, still does)
    onFocusCapture: (e: FocusEvent<HTMLButtonElement>) => {
      given.current = !moved;
      setTimeout(() => (given.current = false));
      rest.onFocusCapture?.(e);
    },
  };
  const content = (
    <>
      {inner}
      {dot != null && (
        <i
          className="mu-key-dot"
          data-off={!dot || undefined}
          style={typeof dot === "string" ? ({ "--mu-key-dot": `var(--mu-${TONE[dot]})` } as CSSProperties) : undefined}
        />
      )}
      {hold && (
        <span className="mu-key-fill" aria-hidden>
          {inner}
        </span>
      )}
    </>
  );
  const Tag = (link ? "a" : "button") as "button";
  // off, a router's link gives way to a plain one: it may refuse to draw with no address
  const body =
    render && !(link && off && typeof render.type !== "string") ? (
      cloneElement(render, all, content)
    ) : (
      <Tag {...(all as ComponentPropsWithoutRef<"button">)}>{content}</Tag>
    );
  return named ? (
    <InTooltip.Provider value>
      {body}
      {nameTip.layer(label ?? children, shortcut)}
    </InTooltip.Provider>
  ) : (
    <OffReason reason={why} side={tipSide}>
      {body}
    </OffReason>
  );
});
