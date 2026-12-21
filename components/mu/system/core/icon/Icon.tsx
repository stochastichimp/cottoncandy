"use client";
// @mu-release 1.0.0

/* ══ Icon ══════════════════════════════════════════════════
   One glyph at a size of the ladder: 12 in a chip or a count, 14 at 24–28
   (keys, the 24 row, marks), 16 at 32–40 and in 32/36 rows, 20 in a 36 nav
   key or a heading. Its stroke is 1.75 real pixels whatever the size (non-
   scaling, so it matches the core's marks, which draw 1.75 on their 14
   grid), and 1.5 at 12, where 1.75 fills the counters. The set is
   `lucide-react`, through ./icons (swap it in that one file).

   It takes its parent's colour and has no states. Beside words it is only
   drawn (aria-hidden); alone in a key the key carries the name; alone and
   not in a control, `label` makes it an image with that name. Its size is
   an attribute, so a part that sizes its own glyphs (a key, a chip) still
   wins with its CSS. A glyph that points the way you read (the arrows and
   chevrons left and right, reply, forward, send, log in and out, undo and
   redo, the panel glyphs) mirrors in right-to-left words; `mirror` says so
   for a glyph of your own. */

import "../tokens.css";
import "./icon.css";
import { type ComponentType, forwardRef, type SVGProps } from "react";
import { cn } from "@/lib/utils";

/** The icon ladder: 12, 14, 16, 20 (`--mu-icon-xs/sm/md/lg`). */
export const ICON_SIZES = [12, 14, 16, 20] as const;
export type IconSize = (typeof ICON_SIZES)[number];
/** A glyph from ./icons, or any SVG component that takes `size` or `width` and `height`. */
export type IconGlyph = ComponentType<SVGProps<SVGSVGElement> & { size?: number | string }>;

export type IconProps = Omit<SVGProps<SVGSVGElement>, "ref"> & {
  /** The glyph: `import { Search } from "@/components/mu/system/core/icon/icons"`. */
  icon: IconGlyph;
  /** On the icon ladder: 16 by default (a 32–40 control, a 32/36 row). */
  size?: IconSize;
  /** Its name, when it stands alone outside a control: it becomes an image a screen reader reads. */
  label?: string;
  /** It points the way you read, so it turns right to left. Known for the set's own directional glyphs. */
  mirror?: boolean;
};

/* the set's glyphs that point the way you read, by their names */
const MIRRORS = new Set(
  [
    "ArrowLeft ArrowRight ArrowLeftToLine ArrowRightToLine ChevronLeft ChevronRight ChevronsLeft ChevronsRight",
    "MoveLeft MoveRight Reply ReplyAll Forward Send SendHorizontal LogIn LogOut Undo2 Redo2",
    "PanelLeft PanelLeftOpen PanelLeftClose PanelRight PanelRightOpen PanelRightClose",
  ]
    .join(" ")
    .split(" "),
);

export const Icon = forwardRef<SVGSVGElement, IconProps>(function Icon(
  { icon: Glyph, size = 16, label, mirror, className, ...rest },
  ref,
) {
  return (
    <Glyph
      data-slot="icon"
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      focusable="false"
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-size={size}
      data-mirror={(mirror ?? MIRRORS.has(Glyph.displayName ?? "")) || undefined}
      size={size}
      width={size}
      height={size}
      className={cn("mu-icon", className)}
    />
  );
});
