"use client";
// @mu-release 1.0.0

/* ══ Empty view ═════════════════════════════════════════════
   Nothing to show yet, said plainly, with the one step that changes it:
   an empty list or table, a search with no match, a load that broke.

   Calm, one look (first cut, 8 Dec): a 40 tile (the ladder's top step, so
   it reads as a place, not a key) at the well's corner, ink 4% with the
   well's rim, holding the glyph at 20 in ink-2; under it, 12 down, the
   line (14/20, weight 500, ink) and an optional second line (13/18, ink-2,
   readable, never faint), 4 apart, held to 36 characters so a wide panel
   never strings it out; then, 16 down, one core key at 28. A failure
   (`tone="fail"`) draws its glyph in cherry and says itself at once (an
   alert). Every other kind is plain content, no live region: words that sit
   on the page from the start are read where they are, and a search that
   comes back empty says its own count. A failure may carry a code a person
   can quote, in mono under the words. A refused action leaves the view as
   it is, says so politely, and is handed to onActionError.

   Centred by default (a page, a panel, a table's body); `align="start"`
   lays it on the start edge, for a section where the rows would begin. It
   pads 32 above and below and takes the width it is given.

   A larger moment may wear a figure (core figure: a drawn object that
   answers the pointer) in place of the tile: `figure`, drawn at its own
   size with no tile round it, 8 over the words. A view has `icon` or
   `figure`, never both. */

import "../core/tokens.css";
import "./empty-view.css";
import { type ComponentProps, forwardRef, type ReactNode, useImperativeHandle, useRef } from "react";
import { cn } from "@/lib/utils";
import { useAction } from "../core/action";
import { Icon } from "../core/icon/Icon";
import { CloudOff } from "../core/icon/icons";
import { Key } from "../core/key/Key";
import { useWords } from "../core/language";
import type { Pressable } from "../core/states";

/** The one way to fill it: off with its reason (`disabled`, `reason`) when a person can't take it now. */
export type EmptyViewAction = Pressable & {
  /** The key's words ("Clear search"). */
  label: string;
  /** Its work; a promise keeps the key busy until it settles. */
  onAction: () => unknown;
  /** A glyph before the words (a core Icon at 14). */
  icon?: ReactNode;
  /** What the key says while busy; left out, its words stay. */
  busyLabel?: string;
};

export type EmptyViewLabels = {
  /** Said politely when the action is refused: the view stays as it is. */
  failed: string;
  /** A part of a page that couldn't be fetched (PartMissed): what to do, and the key that asks for it again. */
  missed: string;
  missedHint: string;
  again: string;
};
export const EMPTY_VIEW_LABELS: EmptyViewLabels = {
  failed: "That didn't work. Nothing changed.",
  missed: "That couldn't open",
  missedHint: "Check your connection, then try again.",
  again: "Try again",
};

/** What stands over the words: a glyph on the tile, or a figure in its place; never both. */
type EmptyViewArt =
  | {
      /** The glyph: a core Icon (drawn at 20). */
      icon: ReactNode;
      figure?: never;
    }
  | {
      /** A figure in place of the tile (a core figure, `decorative`, since the words say it), at its own size. */
      figure: ReactNode;
      icon?: never;
    };

export type EmptyViewProps = Omit<ComponentProps<"div">, "ref" | "title" | "children"> &
  EmptyViewArt & {
    /** The line: what is empty, in a few words ("No tasks yet"). */
    title: ReactNode;
    /** A second line: why, or what to do. */
    hint?: ReactNode;
    /** The one way to fill it. */
    action?: EmptyViewAction;
    /** fail: something went wrong (its glyph in cherry, said at once). */
    tone?: "fail";
    /** A failure's code a person can quote ("E-503"), in mono. */
    code?: string;
    /** center (a page, a panel, a table's body) or start (a section, where its rows begin). */
    align?: "center" | "start";
    /** A refused action (a throw or a refused promise) is handed back here. */
    onActionError?: (error: unknown) => unknown;
    labels?: Partial<EmptyViewLabels>;
  };

export const EmptyView = forwardRef<HTMLDivElement, EmptyViewProps>(function EmptyView(
  { icon, figure, title, hint, action, tone, code, align = "center", onActionError, labels, className, ...rest },
  ref,
) {
  const L = useWords("empty-view", EMPTY_VIEW_LABELS, labels);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  // still empty: the view stays, says so, and the host hears why
  const run = useAction(action?.onAction, { onError: onActionError, words: L, root });
  const busy = run.busy;
  const act = () => {
    if (!action?.disabled) run.run();
  };

  const fail = tone === "fail";
  return (
    <div
      {...rest}
      data-mu-system
      data-slot="empty-view"
      data-tone={tone}
      data-align={align}
      ref={root}
      className={cn("mu-empty-view", className)}
    >
      {figure != null ? (
        <div className="mu-empty-view-figure">{figure}</div>
      ) : (
        <span className="mu-empty-view-glyph" aria-hidden="true">
          {icon}
        </span>
      )}
      {/* only a failure is a live region (said at once); words there from the start are read where they are */}
      <div className="mu-empty-view-words" role={fail ? "alert" : undefined}>
        <p className="mu-empty-view-title">{title}</p>
        {hint != null && <p className="mu-empty-view-hint">{hint}</p>}
        {code && <p className="mu-empty-view-code">{code}</p>}
      </div>
      {action && (
        <div className="mu-empty-view-act">
          {
            <Key
              size={28}
              icon={action.icon}
              busy={busy}
              busyLabel={action.busyLabel}
              disabled={action.disabled}
              reason={action.reason}
              onClick={act}
            >
              {action.label}
            </Key>
          }
        </div>
      )}
    </div>
  );
});

/** In the place of a part that couldn't be fetched (core-later's `failed`), with the key that asks for it again. */
export function PartMissed({ again }: { again: () => void }) {
  const L = useWords("empty-view", EMPTY_VIEW_LABELS);
  return (
    <EmptyView
      icon={<Icon icon={CloudOff} size={20} />}
      tone="fail"
      title={L.missed}
      hint={L.missedHint}
      action={{ label: L.again, onAction: again }}
    />
  );
}
