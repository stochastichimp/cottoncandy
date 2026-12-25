"use client";
// @mu-release 1.0.0

/* ══ Bot ═══════════════════════════════════════════════════
   An agent's face, the orb's sibling: a small satin robot head, earless,
   straight on, its black screen centred and two eyes on it, at 16 (an
   icon's step), 24, 28, 32 (a turn), 36 (a row), 46 (a profile) or 64
   (`hero`). Drawn in Blender as one grey
   master and tinted from it: a still body per colour and size, the screen
   stacked over it, the eyes drawn on the screen. The colour runs over the
   whole head, its shadow a deeper step of the same hue, under one thin
   white shine.

   The colour is one of eight lively tints, the agent's identity; none is the
   grey master. A tint's name is older than its colour and stays: navy is
   blue, petrol teal, sage green, sand honey, clay coral, plum violet,
   graphite slate, silver sky. Never a meaning colour: those belong to the mark, which sits
   where the 45° diagonal leaves the head, cut out by the surface
   (--mu-bot-cut, the card by default): done mint, asking amber, running
   lilac, failed cherry.

   The eyes are drawn over the screen. Still by default (eyes open). `live`
   (the agent whose turn is streaming or waiting on you) lets them move with
   the mark: idle blinks; running narrows them and, at 64, scans; asking
   widens them and looks toward the composer; done squints once; failed is
   a flat line. At 36 and under they never travel. Off screen they pause;
   with reduced motion they hold their shape still and the mark alone
   carries the state.

   At work (`working`) a dark pill takes the mark's corner, three dots
   lit in turn in the work's lilac (core working dots), and the eyes look
   up and away; it outranks running and done, never asking or failed,
   which need you. At 16 the running mark stands for it: no room for a
   pill. One corner, one thing: the pill replaces the mark, never both.

   What is unread (`unread`) takes the corner when nothing above it holds
   it: asking or failed, then working, then unread, then done (unread
   hides the done mark until it is read). At 24 to 32 it is a dot of ink
   in the mark's size, ring and place; from 36 the core badge's count
   (cut, "9+" past 9), its middle on the mark's height and its end on the
   box's end, so it grows toward the face. At 16 there is no room: the
   host shows the count beside it. When work stops the pill leaves and
   what takes the corner arrives a beat later (the motion table's swap),
   at once with reduced motion. The badge is hidden from a screen reader:
   the label says it ("Quill, 2 unread").

   A voice turn's moods (`mood`) are on the eyes too: listening opens
   them by your voice's `input` level, thinking looks up and away, and
   speaking moves them by its own `output` level (left out, on their own).
   Standing alone, its state's word (the mood over the mark; `words`) is
   said after `label`; `say` says a new word politely when it changes.

   The pictures are files the install puts in your public folder, at twice
   their size (mu/bot/2/bot-<layer>-<size>.svg, each a WebP): a bot loads
   only its own two, from your own site, never ours. One BotStills provider
   (or a bot's `src`) names another folder: a base path, a CDN. Until both
   pictures have drawn, or if one never comes (a missing file, a content
   policy), the bot draws its fallback in the same slot: the agent's
   initial on its tint, never an empty box. */

import "../tokens.css";
import { Badge } from "../badge/Badge";
import { formatCount } from "../format";
import { useWords } from "../language";
import { useLocale } from "../locale";
import { WorkingDots } from "../working-dots/WorkingDots";
import "./bot.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  createContext,
  forwardRef,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { announce } from "../announcer/Announcer";

/** An agent's identity: one of eight colours: blue, teal, green, honey, coral, violet, slate and sky, in this order. */
export const BOT_TINTS = ["navy", "petrol", "sage", "sand", "clay", "plum", "graphite", "silver"] as const;
export type BotTint = (typeof BOT_TINTS)[number];
/** The state on the bot: done, asking (needs you), running or failed (the orb's four). */
export type BotMark = "done" | "asking" | "running" | "failed";
/** A voice turn's mood, the orb's three: hearing you, working it out, or answering aloud. */
export type BotMood = "listening" | "thinking" | "speaking";
/** The words a mark or a mood is said by, in English (the orb's). */
export const BOT_WORDS: Record<BotMark | BotMood | "unread", string> = {
  done: "done",
  asking: "needs you",
  running: "working",
  failed: "failed",
  listening: "listening",
  thinking: "thinking",
  speaking: "speaking",
  unread: "{n} unread",
};
/** Its sizes: 16 (an icon's step), 24, 28, 32 (a turn), 36 (a row) or 46 (a profile); `hero` is 64. */
/** The bot's drawn sizes, an avatar's (its own drawn size, off the control ladder). */
export const BOT_SIZES = [16, 24, 28, 32, 36, 46] as const;
export type BotSize = (typeof BOT_SIZES)[number];

/** Where the install puts the pictures: your public folder's mu/bot/2, served from your site's root. */
export const BOT_STILLS = "/mu/bot/2";
/** The folder every bot below it loads its pictures from (bot-<layer>-<size>.svg), when they are not at BOT_STILLS (a
    base path, a CDN); a bot's own `src` still wins. */
export const BotStills = createContext<string>(BOT_STILLS);

export type BotProps = ComponentPropsWithoutRef<"span"> & {
  /** 16 (an icon's step), 24, 28, 32 (a turn), 36 (a row) or 46 (a profile). */
  size?: BotSize;
  /** The hero of an empty chat: 64 (size is then ignored). */
  hero?: boolean;
  /** The agent's identity; none is the grey master. */
  tint?: BotTint;
  mark?: BotMark;
  /** The eyes move with the mark: only the agent whose turn it is. */
  live?: boolean;
  /** Standing alone, its name (and its mark's, if any); beside a name, leave it out. */
  label?: string;
  /** The agent's initial, drawn on its tint while the pictures are not there; left out, the first letter of `label`. */
  initial?: string;
  /** This bot's pictures folder (bot-<layer>-<size>.svg): over BotStills. */
  src?: string;
  /** A voice turn's mood: listening, thinking or speaking. */
  mood?: BotMood;
  /** While listening, your voice's level, 0 to 1: the eyes open with it. */
  input?: number;
  /** While speaking, its voice's level, 0 to 1: the eyes move with it; left out, on their own. */
  output?: number;
  /** Each mark's and mood's word, said after `label`. */
  words?: Partial<Record<BotMark | BotMood, string>>;
  /** Says a new word politely when it changes (the agent whose turn it is, where nothing else says it). */
  say?: boolean;
  /** At work: a dark pill of three dots lit in turn in the mark's corner, the eyes up and away; said as running's
   *  word. Over running and done, never over asking or failed. At 16, the running mark. */
  working?: boolean;
  /** How many are unread: in the corner when asking, failed and working don't hold it (over done); a dot of ink at
   *  24 to 32, the badge's count from 36 ("9+"), nothing at 16. Said after the label. */
  unread?: number;
  /** The unread's word, said after `label`: "{n}" is the count. */
  unreadWord?: string;
  /** With `hero` (an empty chat's face): the eyes look toward the pointer, or the caret while you type, and come home
   *  when it rests. Fine pointer only, never under reduced motion; a live state's eyes win. Loads core bot-follow
   *  only when set. */
  follow?: boolean;
};

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
/* the mark's colour: the orb's four */

export const Bot = forwardRef<HTMLSpanElement, BotProps>(function Bot(
  {
    size = 32,
    hero,
    tint,
    mark,
    live,
    label,
    initial,
    src,
    mood,
    input,
    output,
    words,
    say,
    working,
    unread,
    unreadWord,
    follow,
    className,
    style,
    ...rest
  },
  ref,
) {
  const css = hero ? 64 : size;
  // one corner, one thing: asking and failed (you must act) over working, working over running and done; at 16 the
  // running mark stands for the pill
  const act = mark === "asking" || mark === "failed";
  const busy = !!working && !act;
  const pill = busy && css !== 16;
  // unread after those, over done: a dot at 24 to 32, the count from 36, nothing on the face at 16
  const unseen = !working && (!mark || mark === "done") && (unread as number) > 0;
  const counted = unseen && css >= 36;
  // the corner's mark: unread's dot is drawn as a mark of ink
  const corner: BotMark | "unread" | undefined =
    pill || counted ? undefined : busy ? "running" : unseen && css !== 16 ? "unread" : mark;
  const at = mood ?? (busy ? "running" : mark);
  const W = useWords("core-bot", BOT_WORDS, { unread: unreadWord, ...words });
  const word = at ? W[at] : "";
  const loc = useLocale();
  // the label says the corner's one thing: unread in done's place
  const said = mood || !unseen ? word : W.unread.replace("{n}", formatCount(unread as number, 99, loc));
  const raw = mood === "listening" ? input : mood === "speaking" ? output : undefined;
  const lvl = Number.isFinite(raw) ? Math.min(1, Math.max(0, raw as number)) : undefined;
  const stills = useContext(BotStills);
  const folder = (src ?? stills).replace(/\/$/, "");
  const shell = `${folder}/bot-${tint ?? "grey"}-${css}.svg`;
  const screen = `${folder}/bot-screen-${css}.svg`;
  // how many pictures have drawn (-1: one failed), for this pair (the shell names it): the fallback lies under them
  // until both have drawn, and stands alone if either fails (a picture already drawn when this mounts, from the cache
  // or before hydration, counts)
  const [seen, setSeen] = useState({ of: shell, ok: 0 });
  const ok = seen.of === shell ? seen.ok : 0;
  const pics = useRef<(HTMLImageElement | null)[]>([]);
  // counted from the pictures themselves, never one more per load: one drawn before hydration and the other after
  // would otherwise count once and never show
  const drew = () => {
    const ok = pics.current.filter((p) => p?.complete && p.naturalWidth > 0).length;
    setSeen((s) => (s.of === shell && (s.ok < 0 || s.ok === ok) ? s : { of: shell, ok }));
  };
  const fail = () => setSeen({ of: shell, ok: -1 });
  const shown = ok >= 2;
  useIso(() => {
    if (pics.current.some((p) => p?.complete && p.naturalWidth === 0)) fail();
    else drew();
  }, [shell]);
  const letter = [...(initial ?? label ?? "").trim()][0]?.toLocaleUpperCase();

  const glow = useId();
  const [away, setAway] = useState(false);
  const el = useRef<HTMLSpanElement | null>(null);
  useImperativeHandle(ref, () => el.current as HTMLSpanElement);
  // the hand-over: once it has worked here, the pill stays when work stops, fading out over the swap's leave (bot.css),
  // and the corner's next thing fades in a beat later; with reduced motion they swap at once. That fade done, it goes
  const [worked, setWorked] = useState(false);
  if (pill && !worked) setWorked(true);
  // the eyes move while live, or speaking on their own: off screen they pause
  const moving = live || (mood === "speaking" && lvl === undefined);
  useEffect(() => {
    const me = el.current;
    if (!moving || !me || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => setAway(!es.at(-1)?.isIntersecting));
    io.observe(me);
    return () => io.disconnect();
  }, [moving]);
  // asked to, it says its new word when it changes (never on the first render)
  /* `follow` (the 64 hero only): its own file, loaded once a bot asks for it; a bot gone before it came stops it
     as it lands */
  useEffect(() => {
    if (!follow || !hero) return;
    const on = import("../bot-follow").then((m) => m.follow(el.current));
    return () => {
      on.then((stop) => stop());
    };
  }, [follow, hero]);
  const was = useRef(word);
  useEffect(() => {
    if (word === was.current) return;
    was.current = word;
    if (say && word) announce(el.current, word);
  });
  return (
    <span
      data-slot="bot"
      {...(label ? { role: "img", "aria-label": said ? `${label}, ${said}` : label } : { "aria-hidden": true })}
      {...rest}
      ref={el}
      data-mood={mood}
      data-level={lvl !== undefined ? "" : undefined}
      style={lvl !== undefined ? ({ "--mu-bot-level": lvl, ...style } as CSSProperties) : style}
      data-mu-system="core"
      data-size={css === 32 ? undefined : css === 64 ? "hero" : css}
      data-tint={tint}
      data-state={live && shown ? (mark ?? "idle") : undefined}
      data-away={(moving && away) || undefined}
      data-working={busy || undefined}
      className={cn("mu-bot", className)}
    >
      {!shown && <span className="mu-bot-fallback">{letter}</span>}
      {ok >= 0 && (
        <>
          {[shell, screen].map((p, i) => (
            <img
              key={p}
              ref={(n) => {
                pics.current[i] = n;
              }}
              alt=""
              draggable={false}
              src={p}
              onLoad={drew}
              onError={fail}
            />
          ))}
          {/* the eyes only once the pictures show: never over the fallback's initial */}
          {shown && (
            <svg viewBox="0 0 1 1" className="mu-bot-eyes" aria-hidden>
              <radialGradient id={glow}>
                {[
                  [0.55, 0.21],
                  [0.61, 0.17],
                  [0.67, 0.12],
                  [0.72, 0.08],
                  [0.78, 0.05],
                  [0.83, 0.025],
                  [0.89, 0.012],
                  [1, 0],
                ].map(([at, o]) => (
                  <stop key={at} offset={at} style={{ stopColor: "var(--mu-bot-eye)", stopOpacity: o }} />
                ))}
              </radialGradient>
              <g className="mu-bot-look">
                <g className="mu-bot-shape">
                  {[0.398, 0.601].map((x) => (
                    <g key={x} className="mu-bot-eye">
                      <ellipse cx={x} cy=".485" rx=".08" ry=".0956" fill={`url(#${glow})`} />
                      <ellipse cx={x} cy=".485" rx=".0444" ry=".0601" />
                    </g>
                  ))}
                </g>
              </g>
            </svg>
          )}
        </>
      )}
      {/* a night surface in both rooms, so its dots take the night's lilac */}
      {(pill || worked) && (
        <span
          className="mu-bot-pill"
          data-leaving={!pill || undefined}
          // gone: the next mark or count arrives straight away again, until work starts once more
          onAnimationEnd={(e) => {
            if (!pill && e.animationName === "mu-bot-gone") setWorked(false);
          }}
        >
          <WorkingDots data-mu-theme="dark" />
        </span>
      )}
      {corner && <span className="mu-bot-mark" data-mark={corner} />}
      {counted && (
        <span className="mu-bot-unread">
          <Badge cut count={unread} max={9} aria-hidden />
        </span>
      )}
    </span>
  );
});
