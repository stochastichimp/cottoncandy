"use client";
// @mu-release 1.0.0

/* ══ Orb ═══════════════════════════════════════════════════
   An agent's face: a soft field of colour in a disc, its initial on it, at
   28, 32 (a turn in a thread), 36 (a row) or 64 (`hero`: an empty chat's).

   The field (owner, 7 Dec: "in this space", soft gradient spheres): the
   tint's pair as a 150° ground, a lit pool high on the far side, a third
   hue turned 40° from the shade low on the far side (lemon turns toward
   gold, orchid toward blue-violet), a deeper turn low on the near side and
   the pale counter-hue's mist at the near edge, all blurred by 7% of the
   size and cut back to the disc. The form is a breath of shade to the edge,
   a hairline lip and a lit lip low on the far side. No gloss, no glint, no
   shadow under it: it sits on the page.

   No tint: the pearl, the room's own neutrals with a breath of sky and
   lilac, the initial in ink-2. A tint is the agent's identity, one of the
   eight pairs (--mu-id-<tint>-a lit, -b shade), the initial in --mu-id-ink; the same
   by day and night. Never a meaning colour: those belong to the mark.

   The mark sits on the circle at 45° (its centre at 0.854 of the size,
   core-avatar's rule), 8 at 28 and 10 above, cut out by 2px of the
   surface (--mu-orb-cut, the card by default): done mint, asking amber,
   running lilac, failed cherry. Beside a name it is only drawn
   (aria-hidden); standing alone, `label` names it, with its state's word
   after it ("Quill, working"; `words`). `say` says a new word politely
   when it changes.

   A voice turn's moods (`mood`): listening rings the disc by the
   `input` level, thinking turns the field slowly, speaking swells it by
   the `output` level (left out, it breathes on its own). Nothing else
   moves; with reduced motion the field holds still and listening's ring
   alone carries the level. */

import "../tokens.css";
import "./orb.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import { announce } from "../announcer/Announcer";
import type { Step } from "../key/Key";
import { useWords } from "../language";

/** An agent's identity: one of the eight two-hue pairs of --mu-id-*. */
export type OrbTint = "lemon" | "lime" | "jade" | "lagoon" | "azure" | "orchid" | "fuchsia" | "opal";
export const ORB_TINTS: readonly OrbTint[] = ["lemon", "lime", "jade", "lagoon", "azure", "orchid", "fuchsia", "opal"];
/** The state on the orb: done, asking (needs you), running or failed. */
export type OrbMark = "done" | "asking" | "running" | "failed";
/** A voice turn's mood: hearing you, working it out, or answering aloud. */
export type OrbMood = "listening" | "thinking" | "speaking";
export const ORB_MOODS: readonly OrbMood[] = ["listening", "thinking", "speaking"];
/** The words a mark or a mood is said by, in English. */
export const ORB_WORDS: Record<OrbMark | OrbMood, string> = {
  done: "done",
  asking: "needs you",
  running: "working",
  failed: "failed",
  listening: "listening",
  thinking: "thinking",
  speaking: "speaking",
};
/* a level, 0 to 1, as a CSS number */
const level = (n?: number) => (n == null || !Number.isFinite(n) ? undefined : Math.min(1, Math.max(0, n)));
/* the word for where it stands, the mood over the mark; told when it changes after the first render, if asked */
function useStateWord(el: { current: Element | null }, word: string, say?: boolean) {
  const was = useRef(word);
  useEffect(() => {
    if (word === was.current) return;
    was.current = word;
    if (say && word) announce(el.current, word);
  });
}
export type OrbProps = ComponentPropsWithoutRef<"span"> & {
  /** 28, 32 (a turn) or 36 (a row). */
  size?: Exclude<Exclude<Step, 24>, 40>;
  /** The hero of an empty chat: 64 (size is then ignored). */
  hero?: boolean;
  /** The agent's identity; none is clear glass. */
  tint?: OrbTint;
  mark?: OrbMark;
  /** Standing alone, its name; its state's word follows it. Beside a name, leave it out. */
  label?: string;
  /** A voice turn's mood: listening, thinking or speaking. */
  mood?: OrbMood;
  /** While listening, your voice's level, 0 to 1: the ring grows with it. */
  input?: number;
  /** While speaking, its voice's level, 0 to 1: the field swells with it; left out, it breathes on its own. */
  output?: number;
  /** Each mark's and mood's word, said with the face. */
  words?: Partial<Record<OrbMark | OrbMood, string>>;
  /** Says a new word politely when it changes (the agent whose turn it is, where nothing else says it). */
  say?: boolean;
};

export const Orb = forwardRef<HTMLSpanElement, OrbProps>(function Orb(
  { size = 32, hero, tint, mark, label, mood, input, output, words, say, className, style, children, ...rest },
  ref,
) {
  const el = useRef<HTMLSpanElement | null>(null);
  useImperativeHandle(ref, () => el.current as HTMLSpanElement);
  const at = mood ?? mark;
  const W = useWords("core-orb", ORB_WORDS, words);
  const word = at ? W[at] : "";
  useStateWord(el, word, say);
  // a mood that turns or breathes on its own pauses off screen
  const moving = mood === "thinking" || (mood === "speaking" && output == null);
  useEffect(() => {
    const me = el.current;
    if (!moving || !me || typeof IntersectionObserver === "undefined") return;
    const io = new IntersectionObserver((es) => me.toggleAttribute("data-away", !es.at(-1)?.isIntersecting));
    io.observe(me);
    return () => {
      io.disconnect();
      me.removeAttribute("data-away");
    };
  }, [moving]);
  const lvl = level(mood === "listening" ? input : mood === "speaking" ? output : undefined);
  return (
    <span
      data-slot="orb"
      {...(label ? { role: "img", "aria-label": word ? `${label}, ${word}` : label } : { "aria-hidden": true })}
      {...rest}
      ref={el}
      data-mu-system="core"
      data-size={hero ? "hero" : size === 32 ? undefined : size}
      data-tint={tint}
      data-mood={mood}
      data-level={lvl !== undefined ? "" : undefined}
      className={cn("mu-orb", className)}
      // the tint's two hues, read by orb.css as --mu-orb-a (lit side) and --mu-orb-b (shade); a mood's level
      style={
        {
          ...(tint && { "--mu-orb-a": `var(--mu-id-${tint}-a)`, "--mu-orb-b": `var(--mu-id-${tint}-b)` }),
          ...(lvl !== undefined && { "--mu-orb-level": lvl }),
          ...style,
        } as CSSProperties
      }
    >
      <span className="mu-orb-face">{children}</span>
      {mark && <span className="mu-orb-mark" data-mark={mark} />}
    </span>
  );
});
