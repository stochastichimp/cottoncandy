"use client";
// @mu-release 1.0.0

/* ══ Keycap ════════════════════════════════════════════════
   A keyboard key named in a hint or a menu ("↵", "⌘K", "Esc"): a small
   raised cap, 20 tall and at least square, whole pixels wide, 6 a side,
   the words in Geist Mono at the type floor (12) on the cap's centre, a
   1px rim drawn inside and a deeper bottom edge, quiet beside the words
   it explains. Several keys in a row are one Keycap each. Larger caps
   stand beside a key of their size (24 at 13, 28 at 14) or set a code one
   character a cap (40 at 24, a device code at its own size).

   The keys' own signs (↵ ⌘ ⌥ ⇧ and the four arrows) are drawn as marks on the 12px icon grid: the loaded Geist
   Mono lacks most of them, so each system's fallback face drew them its own size and weight (Mac, Linux and
   Windows each differently); a drawn mark is the same everywhere. The sign itself stays in the words, unseen, so it
   is read aloud and copied. Strokes after lucide's (ISC), at the core's icon stroke.

   Off a Mac the modifier signs are the words a keyboard there prints: ⌘ and ⌃ are Ctrl, ⌥ Alt and ⇧ Shift, in that
   order and joined by "+" ("⌘⇧P" is "Ctrl+Shift+P"). The first render is a Mac's, on the server and in the browser
   alike, so hydration agrees; the words follow once the page knows its keyboard. A touch screen has no keys, so
   there a keycap is not drawn. */

import "../tokens.css";
import "./keycap.css";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { UNSEEN } from "../unseen";

/** The heights a cap is drawn at: 20 beside words (the default), 24 and 28 beside a key of that size, 40 for a code
 *  set one cap a character (a device code). */
export const KEYCAP_SIZES = [20, 24, 28, 40] as const;

export type KeycapProps = ComponentPropsWithoutRef<"kbd"> & {
  /** Its height: 20 (the default, mono 12), 24 (13), 28 (14) or 40 (24, a code's own size); its sign's box, padding and
   *  corner follow. */
  size?: (typeof KEYCAP_SIZES)[number];
};

/* each sign's strokes on a 24 grid, drawn at 12 */
const SIGNS: Record<string, string[]> = {
  "↵": ["M20 4v7a4 4 0 0 1-4 4H4", "m9 10-5 5 5 5"],
  "⌘": ["M15 6v12a3 3 0 1 0 3-3H6a3 3 0 1 0 3 3V6a3 3 0 1 0-3 3h12a3 3 0 1 0-3-3"],
  "⌥": ["M3 3h6l6 18h6", "M14 3h7"],
  "⇧": ["M9 18v-6H5l7-7 7 7h-4v6z"],
  "←": ["m12 19-7-7 7-7", "M19 12H5"],
  "→": ["M5 12h14", "m12 5 7 7-7 7"],
  "↑": ["m5 12 7-7 7 7", "M12 19V5"],
  "↓": ["M12 5v14", "m19 12-7 7-7-7"],
};

/* off a Mac: each modifier sign as the word its keyboard prints, Ctrl, Alt, Shift in that order, then the rest */
const WORDS: Record<string, string> = { "⌘": "Ctrl", "⌃": "Ctrl", "⌥": "Alt", "⇧": "Shift" };
const ORDER = ["Ctrl", "Alt", "Shift"];
export function asWords(keys: string) {
  const chars = [...keys];
  if (!chars.some((c) => c in WORDS)) return keys;
  const mods = [...new Set(chars.filter((c) => c in WORDS).map((c) => WORDS[c] as string))].sort(
    (a, b) => ORDER.indexOf(a) - ORDER.indexOf(b),
  );
  const rest = chars.filter((c) => !(c in WORDS)).join("");
  return [...mods, ...(rest ? [rest] : [])].join("+");
}
const isApple = () =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
const never = () => () => {};

/* a key's words with each sign drawn as its mark; any other words stay as they are */
function signed(children: ReactNode): ReactNode {
  if (typeof children !== "string" || ![...children].some((c) => c in SIGNS)) return children;
  const out: ReactNode[] = [];
  let words = "";
  for (const c of children) {
    const sign = SIGNS[c];
    if (!sign) {
      words += c;
      continue;
    }
    if (words) out.push(words);
    words = "";
    out.push(
      <span key={out.length} className="mu-keycap-sign">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {sign.map((d) => (
            <path key={d} d={d} />
          ))}
        </svg>
        <span className={cn("mu-keycap-said", UNSEEN)}>{c}</span>
      </span>,
    );
  }
  if (words) out.push(words);
  return out;
}

export const Keycap = forwardRef<HTMLElement, KeycapProps>(function Keycap(
  { size, className, children: asked, ...rest },
  ref,
) {
  // a Mac's signs on the server and the first render; the keyboard's own words after, off a Mac
  const apple = useSyncExternalStore(never, isApple, () => true);
  const children = !apple && typeof asked === "string" ? asWords(asked) : asked;
  // a cap that is one sign alone stays square
  const lone = typeof children === "string" && [...children].length === 1 && children in SIGNS;
  return (
    <kbd
      data-slot="keycap"
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-sign={lone ? "" : undefined}
      data-size={size !== undefined && size !== 20 ? size : undefined}
      className={cn("mu-keycap", className)}
    >
      {signed(children)}
    </kbd>
  );
});
