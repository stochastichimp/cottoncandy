"use client";
// @mu-release 1.0.0

/* ══ Avatar ════════════════════════════════════════════════
   A face on a circle at 16, 20, 24, 28, 32, 40 or 46: a picture, initials
   or an agent's glyph. Initials are one letter at 20–24 and two from 28
   (12/16 up to 28, 13 at 32, 14 at 40, 16 at 46); at 16 there are no
   letters and the face is a dot of its tint. The agent glyph is 12, 14, 16
   or 20 by size. A 1px ink 8% hairline sits inside every face, so a dark
   picture keeps its edge on a dark surface. At calm, initials and the dot
   take a hue from the name (a soft tile, the letters in its strong shade),
   the same one on every page, and a glyph sits on an ink plate (7%); at the
   expressive level all sit on their identity tint (16%). Pictures and marks
   are the same at both.

   The state mark sits on the circle at 45° (its centre at 0.854 of the
   size), cut out by 2px of the surface (--mu-avatar-cut, the card by
   default): at 40 and 46 the core's glyph (12, 14) on a 16 or 18 disc;
   under 40 a 10, 8 or 6 dot. Done is mint, asking and waiting amber,
   failed cherry, running lilac (the turning arc at 40 and up), unread an
   ink count at 40 and up, an ink dot below; waiting is a hollow ring
   there, so it never reads as asking. Away, the face goes grey and half
   as strong, with a hollow ink ring at every size. A mark swaps in place and never
   arrives on the first render, and its word is said with the face
   ("asking you"; `labels`).

   A picture that fails shows the initials, even one that failed before
   the page woke; `loading` is a still bone circle. Beside a name it is
   only drawn (aria-hidden) but for its mark's word; standing alone,
   `label` names it, and `announce` makes it a stop that shows its name on
   a rest or a Tab. AvatarStack overlaps faces by a quarter, each cut out
   by 2px and sitting on the one before it, ends with "+N" on the ink
   plate (99+ at most), reads as one phrase, and a face that joins later
   lands on the body spring; a join or a leave is said. `online` gives a
   face a mint dot; `names` makes each face say its name and "+N" a key
   that lists the rest. An empty stack draws nothing. */

import "../tokens.css";
import "./avatar.css";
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
import { announce as say } from "../announcer/Announcer";
import { Badge } from "../badge/Badge";
import { useWords } from "../language";
import { Mark } from "../marks/Marks";
import { hueOf } from "../plate/hue";
import { Popover } from "../popover/Popover";
import { type ShadeColor, shadeOf } from "../shade";
import { Tooltip } from "../tooltip/Tooltip";
import { UNSEEN } from "../unseen";

export const AVATAR_SIZES = [16, 20, 24, 28, 32, 40, 46] as const;
export type AvatarSize = (typeof AVATAR_SIZES)[number];
export const AVATAR_TINTS = ["pink", "sky", "lilac", "mint", "amber", "cherry"] as const;
export type AvatarTint = (typeof AVATAR_TINTS)[number];
export const AVATAR_MARKS = ["done", "asking", "waiting", "failed", "running", "unread", "away"] as const;
export type AvatarMark = (typeof AVATAR_MARKS)[number];

export type AvatarProps = Omit<ComponentPropsWithoutRef<"span">, "children" | "color"> & {
  size?: AvatarSize;
  /** A picture; if it fails, the initials show. */
  src?: string;
  /** The picture is a company's logo: drawn bare and whole, with no plate, edge or round cut. */
  logo?: boolean;
  /** The person's or agent's name: two initials from it (one at 20–24), and the label's default. */
  name?: string;
  /** An agent's glyph (an Icon) in place of initials. */
  glyph?: ReactNode;
  /** A person's own colour, the same on every page: a calendar's number (1 to 8) or your own. With no picture their
   *  face is one letter on its pale shade. Left out, the hue their name takes. */
  color?: ShadeColor;
  /** The identity tint the expressive level shows: none by default (the ink, neutral), sky for an agent. */
  tint?: AvatarTint;
  /** The state mark at its corner. */
  mark?: AvatarMark;
  /** With mark="unread", the count shown at 40 and up. */
  unread?: number;
  /** A still bone circle while the face loads. */
  loading?: boolean;
  /** Its name when it stands alone (not beside the name): it becomes an image a screen reader reads. */
  label?: string;
  /** A face standing alone: a stop that shows its name (`label`, or `name`) on a rest or a Tab, in the core tooltip. */
  announce?: boolean;
  /** Each mark's word, said with the face; `{n}` is the unread count. */
  labels?: Partial<Record<AvatarMark, string>>;
};

/** The marks' words in English: said with the face, never drawn. */
export const AVATAR_MARK_WORDS: Record<AvatarMark, string> = {
  done: "done",
  asking: "asking you",
  waiting: "waiting",
  failed: "failed",
  running: "working",
  unread: "{n} unread",
  away: "away",
};
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** Two initials (one under 28) from a name: the first letter of its first two words. A Chinese, Japanese or Korean
 *  name gives one, its first character (山口 遥: 山). */
export const initialsOf = (name = "", size: AvatarSize = 32) =>
  name
    .trim()
    .split(/\s+/)
    .slice(0, size < 28 || /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Hangul}]/u.test(name) ? 1 : 2)
    .map((w) => [...w][0]?.toLocaleUpperCase() ?? "")
    .join("");

const v = (token: string) => `var(--mu-${token})`;
/* each size: its diameter, its mark's, its agent glyph and its initials' type, all tokens (46 is the 40 step and 6) */
const SIZE: Record<AvatarSize, [string, string, string, string]> = {
  16: [v("icon-md"), v("space-1-5"), v("icon-xs"), "xs"],
  20: [v("icon-lg"), v("space-2"), v("icon-xs"), "xs"],
  24: [v("size-xs"), v("space-2"), v("icon-sm"), "xs"],
  28: [v("size-sm"), v("space-2-5"), v("icon-sm"), "xs"],
  32: [v("size-md"), v("space-2-5"), v("icon-md"), "sm"],
  40: [v("size-xl"), v("icon-md"), v("icon-lg"), "md"],
  46: [`calc(${v("size-xl")} + ${v("space-1-5")})`, `calc(${v("icon-md")} + ${v("space-0-5")})`, v("icon-lg"), "lg"],
};
/* each mark's tone: done mint, asking and waiting amber, failed cherry, running lilac, unread and away ink */
const TONE: Record<AvatarMark, string> = {
  done: "mint",
  asking: "amber",
  waiting: "amber",
  failed: "cherry",
  running: "lilac",
  unread: "ink-2",
  away: "ink-3",
};
const sized = (size: AvatarSize) => {
  const [s, m, g, t] = SIZE[size];
  return { "--mu-avatar-s": s, "--mu-avatar-m": m, "--mu-avatar-g": g, "--mu-avatar-t": v(`text-${t}`) };
};

export const Avatar = forwardRef<HTMLSpanElement, AvatarProps>(function Avatar(
  {
    size = 32,
    src,
    logo,
    name,
    glyph,
    color,
    tint,
    mark,
    unread,
    loading,
    label,
    announce,
    labels,
    className,
    style,
    ...rest
  },
  ref,
) {
  const [failed, setFailed] = useState<string>();
  const picture = src && failed !== src && !loading;
  const kind = loading ? "bone" : picture ? "picture" : size === 16 ? "dot" : glyph ? "agent" : "initials";
  const plain = kind === "initials" || kind === "dot";
  const own = plain && color;
  const hue = own ? "own" : name && plain ? hueOf(name) : undefined;
  const letters = initialsOf(name, own ? 24 : size);
  const big = size >= 40 && mark !== "away";
  // a server-drawn picture that failed before the page woke never fires onError: read it as it stands
  const img = useRef<HTMLImageElement>(null);
  useIso(() => {
    const i = img.current;
    if (src && i?.complete && i.naturalWidth === 0) setFailed(src);
  }, [src, loading]);
  const marks = useWords("core-avatar", AVATAR_MARK_WORDS, labels);
  const word = mark ? (marks[mark] ?? "").replace("{n}", unread != null ? String(unread) : "").trim() : "";
  const named = label ?? (announce ? name : undefined);
  // named, it is one image with its mark's word; beside a name only the word is said
  const said = named && (word ? `${named}, ${word}` : named);
  const quiet = !said && word;
  const face = (
    <span
      data-slot="avatar"
      {...(said ? { role: "img", "aria-label": said } : quiet ? {} : { "aria-hidden": true })}
      tabIndex={announce && said ? 0 : undefined}
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-size={size}
      data-kind={kind}
      data-logo={(logo && !!picture) || undefined}
      data-away={mark === "away" || undefined}
      data-hue={hue}
      style={
        {
          ...sized(size),
          ...(hue && {
            "--mu-avatar-tile": own ? shadeOf(own, "paper") : v(`tile-${hue}`),
            "--mu-avatar-sign": own ? shadeOf(own, "detail") : v(`sign-${hue}`),
          }),
          "--mu-avatar-tint": own ? shadeOf(own, "mark") : v(tint ?? (glyph ? "sky" : "ink")),
          ...style,
        } as CSSProperties
      }
      className={cn("mu-avatar", className)}
    >
      {picture && <img ref={img} src={src} alt="" onError={() => setFailed(src)} />}
      {kind === "initials" && (quiet ? <span aria-hidden>{letters}</span> : letters)}
      {kind === "agent" && (quiet ? <span aria-hidden>{glyph}</span> : glyph)}
      {quiet && <span className={UNSEEN}>{word}</span>}
      {mark && (
        <span
          aria-hidden={quiet ? true : undefined}
          className="mu-avatar-mark"
          data-mark={mark}
          data-big={big || undefined}
          style={{ "--mu-avatar-tone": v(TONE[mark]) } as CSSProperties}
        >
          {big && (mark === "unread" ? <Badge count={unread} cut /> : <Mark key={mark} mark={mark} />)}
        </span>
      )}
    </span>
  );
  return announce && said ? <Tooltip content={named}>{face}</Tooltip> : face;
});

export type AvatarPerson = Pick<AvatarProps, "src" | "glyph" | "color" | "tint"> & {
  name: string;
  /** Here now: a mint dot on the face, and "online" in the phrase. */
  online?: boolean;
};
export type AvatarStackLabels = {
  /** ends the phrase: "{n} more" */
  more: string;
  /** stands between its parts, but before the last: ", " */
  comma: string;
  /** joins its last part: " and " */
  and: string;
  /** a face that is here now: "{name} (online)" */
  online: string;
  /** said when someone joins the stack: "{name} joined" */
  joined: string;
  /** said when someone leaves it: "{name} left" */
  left: string;
  /** with `names`: the "+N" key's name, "{n} more: show who" */
  show: string;
  /** with `names`: the end of a list too long to show whole, "and {n} others" */
  others: string;
  othersOne: string;
};
const STACK_WORDS: AvatarStackLabels = {
  more: "{n} more",
  comma: ", ",
  and: " and ",
  online: "{name} (online)",
  joined: "{name} joined",
  left: "{name} left",
  show: "{n} more: show who",
  others: "and {n} others",
  othersOne: "and {n} other",
};
/* the most "+N" lists by name; past it, a count */
const LISTED = 12;
export type AvatarStackProps = Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  people: AvatarPerson[];
  size?: AvatarSize;
  /** How many faces show before "+N". */
  max?: number;
  /** Its words: `more` ends the phrase ("{n} more"), `and` joins its last part; the rest in AvatarStackLabels. */
  labels?: Partial<AvatarStackLabels>;
  /** Each face says its name on a rest or a Tab, and "+N" is a key that lists the rest. Leave it off inside a control
   *  that opens something. */
  names?: boolean;
};

export const AvatarStack = forwardRef<HTMLSpanElement, AvatarStackProps>(function AvatarStack(
  { people, size = 24, max = 3, labels, names: named, className, ...rest },
  ref,
) {
  const own = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => own.current as HTMLSpanElement);
  const words = useWords("core-avatar-stack", STACK_WORDS, labels);
  const shown = people.slice(0, max);
  const others = people.slice(max);
  const rest_ = others.length;
  const fill = (w: string, k: string, v: string | number) => w.replace(`{${k}}`, String(v));
  const said = (p: AvatarPerson) => (p.online ? fill(words.online, "name", p.name) : p.name);
  const names = shown.map(said);
  const last = rest_ > 0 ? fill(words.more, "n", rest_) : names.pop();
  const phrase = names.length ? `${names.join(words.comma)}${words.and}${last}` : (last ?? "");
  // the faces on the first render are simply there; one that joins later lands, and a join or a leave is said
  const seen = useRef<Set<string> | null>(null);
  useEffect(() => {
    const before = seen.current;
    const now = new Set(people.map((p) => p.name));
    if (before && before.size === now.size && [...now].every((n) => before.has(n))) return;
    seen.current = now;
    if (!before) return;
    for (const n of now) if (!before.has(n)) say(own.current, fill(words.joined, "name", n));
    for (const n of before) if (!now.has(n)) say(own.current, fill(words.left, "name", n));
  });
  if (!people.length) return null;
  const more = rest_ > 99 ? "99+" : `+${rest_}`;
  return (
    <span
      data-slot="avatar-stack"
      {...(named ? { role: "group", "aria-label": phrase } : { role: "img", "aria-label": phrase })}
      {...rest}
      ref={own}
      data-mu-system="core"
      data-size={size}
      className={cn("mu-avatar-stack", className)}
    >
      {shown.map(({ online, ...p }) => (
        <Avatar
          key={p.name}
          size={size}
          {...p}
          {...(named && { announce: true, label: said({ ...p, online }) })}
          data-online={online || undefined}
          data-arrive={(seen.current && !seen.current.has(p.name)) || undefined}
        />
      ))}
      {rest_ > 0 &&
        (named ? (
          <Popover
            side="bottom"
            align="end"
            title={fill(words.more, "n", rest_)}
            className="mu-avatar-rest-pop"
            trigger={
              <button
                type="button"
                aria-label={fill(words.show, "n", rest_)}
                className="mu-avatar"
                data-size={size}
                data-kind="more"
                style={sized(size) as CSSProperties}
              >
                {more}
              </button>
            }
          >
            <ul className="mu-avatar-rest">
              {others.slice(0, LISTED).map(({ online, ...p }) => (
                <li key={p.name}>
                  <Avatar size={20} {...p} data-online={online || undefined} />
                  <span className="mu-avatar-rest-name">{said({ ...p, online })}</span>
                </li>
              ))}
              {rest_ > LISTED && (
                <li className="mu-avatar-rest-more">
                  {fill(rest_ - LISTED === 1 ? words.othersOne : words.others, "n", rest_ - LISTED)}
                </li>
              )}
            </ul>
          </Popover>
        ) : (
          <span className="mu-avatar" data-size={size} data-kind="more" style={sized(size) as CSSProperties}>
            {more}
          </span>
        ))}
    </span>
  );
});
