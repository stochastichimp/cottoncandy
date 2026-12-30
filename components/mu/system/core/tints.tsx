"use client";
// @mu-release 1.0.0

/* ══ Tints ═════════════════════════════════════════════════
   Installed once, at components/mu/system/core/tints.tsx. Nine pale
   grounds, each with the ink that reads on it, by day and by night, for
   the two smallest things on a working page: a person with no picture,
   and how a word came in (an email, a call, a chat).

   `TintFace` is the core avatar in one of them: one letter on its ground.
   `TintMark` is a tile of 18 with a glyph of 11. For a part of your own,
   put the class `TINT` on it and `tintOf(tint)` in its style, and read
   `--mu-tint-ground` and `--mu-tint-ink`. */

import "./tokens.css";
import "./tints.css";
import type { ComponentProps, CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Avatar, type AvatarProps } from "./avatar/Avatar";

export const TINTS = ["coral", "blue", "sky", "pink", "amber", "violet", "mint", "teal", "grey"] as const;
export type Tint = (typeof TINTS)[number];
/** The class that brings the colours in. */
export const TINT = "mu-tint";

const both = (tint: Tint, part: "ground" | "ink") =>
  `color-mix(in srgb, var(--mu-tint-${tint}-${part}-night) calc(100% * var(--mu-night)), var(--mu-tint-${tint}-${part}))`;

/** The two colours of a tint, as `--mu-tint-ground` and `--mu-tint-ink`. */
export const tintOf = (tint: Tint) =>
  ({ "--mu-tint-ground": both(tint, "ground"), "--mu-tint-ink": both(tint, "ink") }) as CSSProperties;

const FACES = [20, 24, 28, 32, 36, 40] as const;
export type TintFaceProps = Omit<AvatarProps, "size" | "tint" | "color" | "glyph"> & {
  tint?: Tint;
  /** 20 in a line of words, 28 or 32 in a row, 36 or 40 at the head of a sheet or a card. */
  size?: (typeof FACES)[number];
};
/** A person: their picture, or their first letter on a pale ground. */
export function TintFace({ tint = "grey", size = 28, className, style, ...rest }: TintFaceProps) {
  const at = tintOf(tint) as Record<string, string>;
  return (
    <Avatar
      {...rest}
      size={size === 36 ? 40 : size}
      color={1}
      data-slot="tint-face"
      className={cn(TINT, "mu-tint-face", className)}
      style={
        {
          ...at,
          "--mu-avatar-tile": at["--mu-tint-ground"],
          "--mu-avatar-sign": at["--mu-tint-ink"],
          ...(size === 36 && { "--mu-avatar-s": "var(--mu-size-lg)" }),
          ...(size >= 36 && { "--mu-avatar-t": "var(--mu-text-sm)" }),
          ...style,
        } as CSSProperties
      }
    />
  );
}

export type TintMarkProps = ComponentProps<"span"> & {
  tint?: Tint;
  /** The glyph: a core Icon. */
  children: ReactNode;
};
/** How a word came in: a small tile before its line. The line says it too, so to a reader it is not there. */
export function TintMark({ tint = "grey", className, style, children, ...rest }: TintMarkProps) {
  return (
    <span
      data-slot="tint-mark"
      aria-hidden="true"
      {...rest}
      className={cn(TINT, "mu-tint-mark", className)}
      style={{ ...tintOf(tint), ...style }}
    >
      {children}
    </span>
  );
}
