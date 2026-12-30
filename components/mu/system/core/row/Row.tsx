"use client";
// @mu-release 1.0.0

/* ══ Row ═══════════════════════════════════════════════════
   The shell's most-used part: menu and list rows, the nav sidebar, a
   settings list, the 24 marker line, the agent row. [lead] [title over
   description] [trail], 8 apart, on the row heights 24/32/36/62 (24/28/32/
   52 under data-density="compact"). The inline padding is (height − lead)
   / 2, so the lead sits at one inset on every side: a 16 icon at 8 in a 32
   row and 10 in a 36, a 46 face at 8 in a 62, a 40 face at 6 in a 52. A
   key at the row's end sits at the row's own inset with the concentric
   corner; a shortcut is plain mono words. Words are 14/20 (13/18 at 24); a
   title over a description is weight 500 over 13/18 ink-3. Long words wrap
   and the lead and trail hold the first line: nothing is ever cut.

   States: under a pointer ink 4%, landing at once and leaving over
   --mu-hover so a sweeping pointer leaves no flicker; selected ink 6% (8%
   under a pointer); the current page the same 6%, and in a nav list its
   words and glyph step from ink-2 to ink; keyboard focus an inset 2px ring,
   while a menu's highlighted row (data-highlighted) shows focus as its
   wash; disabled 0.45, with the reason as its description (the visible
   line; a row with a role or a rendered element hears it once, as its
   aria-describedby, never inside its name too). On touch a row
   is 44 at least, unless it is `still` (it takes no press: a list of what
   happened keeps its own height, its lead at one inset all round). Rows in an opening panel rise through the grow row
   (class mu-grow-row). The row never adds colour.

   A row that opens something and holds its own key (Open, a switch) takes
   `cover`: its button or link lies over the whole row, a sibling of the
   words named by the title, and the trail sits above it, so the key is a
   control of its own, never a button in a button. `wrap` lets the trail
   drop under the words when they would fall under 160 (a settings row on a
   phone), a key with words as soon as the two share less than 320;
   `below` holds what belongs to the row under its words (a code, an inline
   form); `titleEnd` sits beside the title (a tag, a badge).

   RowList holds rows that share one lead size (`leadSize`), so a face and
   a glyph lead from one box and every title starts on one edge, and with
   `columns` one grid: each trail's parts (a status, an action) stand in
   shared columns, each as wide as its widest, from the row's end. */

import "../tokens.css";
import "./row.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  cloneElement,
  forwardRef,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  useId,
} from "react";
import { cn } from "@/lib/utils";

/** 24 (a marker line), 32 (a menu or list row), 36 (a trace or palette row), 62 (two lines, a face). */
export const ROW_SIZES = [24, 32, 36, 62] as const;
/** Its height, the part's drawn size and not a control's (so not a `Step`); compact draws 24, 28, 32 and 52. */
export type RowSize = (typeof ROW_SIZES)[number];

export type RowProps = Omit<ComponentPropsWithoutRef<"div">, "title"> & {
  size?: RowSize;
  /** A glyph, mark, plate or face before the words. */
  lead?: ReactNode;
  /** The lead's size in px when it is not the size's own (16 at 32 and 36, 14 at 24, 46 at 62), so the inset follows. */
  leadSize?: number;
  /** The title. */
  children?: ReactNode;
  /** A second line under the title, 13/18 in ink-3; the title then takes weight 500. */
  description?: ReactNode;
  /** After the words: meta, a count, a shortcut, a chevron, a key. */
  trail?: ReactNode;
  /** Selected (aria-selected), as in a list. */
  selected?: boolean;
  /** The current page (aria-current="page"), as in a nav list. */
  current?: boolean;
  /** Can't be used now; give the reason as its `description` (the row's aria-describedby then points at it). */
  disabled?: boolean;
  /** Any element in the row's look (a link, a button, a menu's item): it takes the row's props and slots. */
  render?: ReactElement;
  /** A button or link laid over the whole row as its press, named by the title (and described by the description):
   *  the trail stays outside it and above it, so a key there is its own control. Use it in place of `render` when
   *  the row holds a key. */
  cover?: ReactElement;
  /** The trail drops under the words when they would fall under 160 (a settings row's control on a phone), a key with
   *  words as soon as the two share less than 320. */
  wrap?: boolean;
  /** What belongs to the row, under its words: a code, an inline form, a note. */
  below?: ReactNode;
  /** Beside the title, on its line: a tag, a badge, a count. The title cuts or wraps before it gives way. */
  titleEnd?: ReactNode;
  /** It takes no press (a list of what happened): on touch it keeps its own height, not a finger's 44, so its lead
   *  stays at one inset all round. */
  still?: boolean;
};

const SELECTABLE = /^(option|row|gridcell|tab|treeitem)$/;

export const Row = forwardRef<HTMLDivElement, RowProps>(function Row(
  {
    size = 32,
    lead,
    leadSize,
    children,
    description,
    trail,
    selected,
    current,
    disabled,
    render,
    cover,
    wrap,
    below,
    titleEnd,
    still,
    className,
    style,
    ...rest
  },
  ref,
) {
  // off, its visible line is the reason. A row that is a control (a role, or a rendered element) is named by its title
  // and described by the reason: the line is the eye's, a hidden copy is the description (Safari reads it too). A plain
  // row keeps the line as words, linked. A covered row's press is named by the title and described by the line
  const did = useId();
  const tid = `${did}t`;
  const why = disabled && description != null;
  const named = why && (rest.role != null || render != null);
  const all = {
    "data-slot": "row",
    // aria-selected only where a role allows it (an option, a grid row); the look reads data-selected
    "aria-selected": selected != null && rest.role && SELECTABLE.test(rest.role) ? selected : undefined,
    "aria-current": current ? ("page" as const) : undefined,
    // a covered row's press is the control: it carries the state and the reason, the row only shows them
    "aria-disabled": (disabled && !cover) || undefined,
    "data-disabled": (disabled && cover) || undefined,
    ...rest,
    "aria-describedby": cn(rest["aria-describedby"], why && !cover && did) || undefined,
    ref,
    "data-mu-system": "core",
    "data-size": size,
    "data-selected": selected || undefined,
    "data-wrap": wrap || undefined,
    "data-still": still || undefined,
    style: {
      ...(leadSize && { "--mu-row-lead": `${leadSize}px` }),
      ...style,
    } as CSSProperties,
    className: cn("mu-row", className),
  };
  const title = (
    <span id={cover ? tid : undefined} className="mu-row-title">
      {children}
    </span>
  );
  const words = (
    <span className="mu-row-words">
      {titleEnd != null ? (
        <span className="mu-row-head">
          {title}
          <span className="mu-row-title-end">{titleEnd}</span>
        </span>
      ) : (
        title
      )}
      {description != null && (
        <span
          id={(why && !named) || cover ? did : undefined}
          aria-hidden={named || undefined}
          data-slot="row-desc"
          className="mu-row-desc"
        >
          {description}
        </span>
      )}
      {below != null && <span className="mu-row-below">{below}</span>}
    </span>
  );
  const end = trail != null && <span className="mu-row-trail">{trail}</span>;
  const content = (
    <>
      {/* first, so the words lie under it and the trail (positioned after it) above it */}
      {cover &&
        cloneElement(cover as ReactElement<Record<string, unknown>>, {
          className: cn("mu-row-cover", (cover.props as { className?: string }).className),
          "aria-labelledby": tid,
          "aria-describedby": description != null ? did : undefined,
          "aria-disabled": disabled || undefined,
          // off, a press does nothing (it keeps its focus, so its reason is read)
          ...(disabled && { onClick: (e: MouseEvent) => e.preventDefault() }),
        })}
      {lead != null && <span className="mu-row-lead">{lead}</span>}
      {wrap ? (
        <span className="mu-row-body">
          {words}
          {end}
        </span>
      ) : (
        <>
          {words}
          {end}
        </>
      )}
      {named && (
        <span id={did} hidden>
          {description}
        </span>
      )}
    </>
  );
  if (render) return cloneElement(render, all, content);
  return <div {...all}>{content}</div>;
});

export type RowListProps = ComponentPropsWithoutRef<"div"> & {
  /** Every row's lead size in px (a row's own `leadSize` still wins): a list that mixes 24 faces and 16 glyphs gives
   *  24, so every lead sits in one box and every title starts on one edge. */
  leadSize?: number;
  /** How many columns the rows' trails share (1 to 3): each trail's parts stand in them from the end (its last part in
   *  the last column), each column as wide as its widest, so a status and an action line up down the list. */
  columns?: 1 | 2 | 3;
};

/** Rows that share one lead size and, with `columns`, the trail's columns (a status, an action), on one grid. */
export const RowList = forwardRef<HTMLDivElement, RowListProps>(function RowList(
  { leadSize, columns, className, style, ...rest },
  ref,
) {
  return (
    <div
      data-slot="row-list"
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-lead={leadSize ? "" : undefined}
      data-columns={columns}
      style={
        {
          ...(leadSize && { "--mu-row-list-lead": `${leadSize}px` }),
          ...style,
        } as CSSProperties
      }
      className={cn("mu-row-list", className)}
    />
  );
});

/** A shortcut at a row's end: plain mono words ("⌘K"), never a boxed keycap. */
export const RowShortcut = forwardRef<HTMLElement, ComponentPropsWithoutRef<"kbd">>(function RowShortcut(
  { className, ...rest },
  ref,
) {
  return <kbd {...rest} ref={ref} className={cn("mu-row-kbd", className)} />;
});
