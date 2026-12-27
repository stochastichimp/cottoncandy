"use client";
// @mu-release 1.0.0

/* ══ Entity row ══════════════════════════════════════════════
   A row of the chat list: the agent's face and its state, what it is doing
   now or its last word, when, and what is unread.

   Calm (board "entity row" and the chat boards' parts,
   7 Dec): the core row at 62, its lead the agent's face at 36 (so it sits 13
   in from every side), 12 to the words. The title is the name, 14/20 at
   500, with a tag after it when it needs you ("Question", amber) or failed
   ("Failed", cherry): caps 11/16 in a 20 box. Under it, 13/18: its last
   word in ink-3, or while it works what it is doing now in ink-2 with how
   far ("7 of 11") in tabular figures. At the end, when ("Thu", "14m") over
   the core badge of what is unread; unread also sets the name in 600 and
   the line in ink-2. The face's mark says the state: running lilac, asking
   amber, failed cherry, cut out of the row by 2 of whatever is under it,
   its wash included. Hover, selected and focus are the core row's own.

   The face is flat and its own (AgentFace); `face` puts another in its
   place, handed the agent's colour, initial and state, and `tint` draws
   the core orb.

   Opt in (`unreadOnFace`) and a `face` of yours holds what is unread, in
   its one corner, by the face's own order: asking or failed, then at work
   (its pill), then the count. While it works the bold name carries the
   unread and nothing goes under the time; when it stops the count comes
   to the face a beat after the pill leaves. The flat face and an orb have
   no corner for it, so beside them the badge stays under the time.

   Opt in (`threads`) and the agent's threads stand under its row:
   each a core row at 32, its 14 glyph on the row's words' edge, the
   title 13/18, and at its end what is unread (the core badge) and when,
   12/16 in ink-3, tabular. They are links of their own, grouped under
   the agent's name.

   Each line holds one line: a list row that grew with its words would
   move every row under it, so the name and the line end in an ellipsis
   and the whole of both is the row's accessible name. */

import "../core/tokens.css";
import "./entity-row.css";
import { type ComponentProps, createElement, type ReactElement, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Badge } from "../core/badge/Badge";
import { formatCount } from "../core/format";
import { Icon } from "../core/icon/Icon";
import { MessageSquareText } from "../core/icon/icons";
import { useWords } from "../core/language";
import { useLocale } from "../core/locale";
import { Orb, type OrbTint } from "../core/orb/Orb";
import { Row } from "../core/row/Row";
import { UNSEEN } from "../core/unseen";
import { AgentFace, type AgentFaceProps, type AgentFaceSlot, type AgentTint } from "./AgentFace";

/** What the agent is at: running, asking you, or failed (the run words, core/states.md). Left out, it rests.
 *  `working` is the old word for running (deprecated; it still works). */
export type EntityState = "running" | "asking" | "failed" | "working";
const MARK: Record<EntityState, NonNullable<AgentFaceProps["mark"]>> = {
  running: "running",
  working: "running",
  asking: "asking",
  failed: "failed",
};

export type EntityRowLabels = {
  /** The unread badge, said by a screen reader: "{n}" is the count. */
  unread: string;
  /** The threads' group, said by a screen reader: "{name}" is the agent's name. */
  threads?: string;
};
export const ENTITY_ROW_LABELS: EntityRowLabels = { unread: "{n} unread", threads: "{name}'s threads" };

/** One of the agent's threads, under its row (`threads`): a link, by `href` or your router's `render`. */
export type EntityThread = ({ href: string } | { render: ReactElement }) & {
  /** Its key in the list. */
  id: string;
  /** The thread's title, one line. */
  title: ReactNode;
  /** When, already in the reader's words ("09:12", "Mon"). */
  when?: ReactNode;
  /** How many are unread: the core badge before `when`. */
  unread?: number;
  /** Its glyph, 14: a chat's by default. */
  glyph?: ReactNode;
  /** Where the thread is: the row is a link there. */
  href?: string;
  /** A key of its own at the row's end (its menu's three dots), in the time's place under a pointer or focus. */
  more?: ReactNode;
  /** In place of the link: your router's link (the core row's `render`). */
  render?: ReactElement;
  /** The open thread: the core row's selected wash. */
  selected?: boolean;
};

export type EntityRowProps = Omit<ComponentProps<"div">, "children" | "title"> & {
  /** The agent's name. */
  name: string;
  /** Its initial, on an orb and for a `face` of yours: the name's first letter by default. */
  initial?: string;
  /** An identity tint, and no `bot`, draws the orb with its initial instead of the flat face. */
  tint?: OrbTint;
  /** Its face's colour, one of eight. */
  bot?: AgentTint;
  /** A face of yours in place of the flat one, handed its size, colour, initial and state: `(face) => <Bot {...face} />`. */
  face?: AgentFaceSlot;
  /** Working, asking you or failed: the face's mark. */
  state?: EntityState;
  /** A word after the name when it asks you or failed ("Question", "Failed"), in that state's tone. */
  tag?: string;
  /** Its last word, in ink-3. */
  last?: ReactNode;
  /** While it works: what it is doing now, in ink-2 (in place of its last word). */
  doing?: ReactNode;
  /** How far, after what it is doing ("7 of 11"). */
  progress?: ReactNode;
  /** When, already in the reader's words ("Thu", "14m", "now"). */
  when?: ReactNode;
  /** How many are unread: a badge, the name in 600. */
  unread?: number;
  /** The open chat's row: the core row's selected wash. */
  selected?: boolean;
  /** Where its chat is: the row is a link there. */
  href?: string;
  /** In place of the link: your router's link, or a list's option (the core row's `render`). */
  render?: ReactElement;
  labels?: Partial<EntityRowLabels>;
  /** With a `face` that holds it (a core bot): what is unread in its one corner, and nothing under the time; while it
   *  works, its pill holds the corner and the bold name carries the unread. Beside the flat face or an orb, the badge
   *  stays under the time. */
  unreadOnFace?: boolean;
  /** `"core"`: the face stands 8 from the words, the core row's own gap, as the system's blocks and screens set it.
   *  The default (`"own"`) keeps this row's 12. */
  align?: "own" | "core";
  /** The agent's threads, under its row: each a 32 core row set in to the row's words, a link of its own. */
  threads?: readonly EntityThread[];
  /** A key of its own at the row's end (its menu's three dots), in the time's place under a pointer or focus. */
  more?: ReactNode;
};

/** One agent in the chat list: a link to its chat (`href`), or the element you `render`. */
export function EntityRow({
  name,
  initial,
  tint,
  bot,
  face: drawn,
  state,
  tag,
  last,
  doing,
  progress,
  when,
  unread = 0,
  selected,
  href,
  render,
  labels,
  unreadOnFace,
  align,
  threads,
  more,
  className,
  ...rest
}: EntityRowProps) {
  const L = useWords("entity-row", ENTITY_ROW_LABELS, labels);
  const loc = useLocale();
  const said = L.unread.replace("{n}", formatCount(unread, 99, loc));
  const face = bot || !tint;
  // on the face: yours takes the count, and at work its pill (a bot's one corner picks between them); the flat one can't
  const onFace = unreadOnFace && face && !!drawn;
  const run = state === "running" || state === "working";
  const mark = state && MARK[state];
  const letter = initial ?? [...name][0];
  const told: AgentFaceProps = {
    size: 36,
    tint: bot,
    initial: letter,
    mark,
    working: onFace ? run : undefined,
    unread: onFace ? unread : undefined,
  };
  // the link the row is drawn on (the core row's render fills it with the name and the line)
  return (
    <div
      data-mu-system
      data-slot="entity-row"
      data-state={state === "working" ? "running" : state}
      data-unread={unread > 0 || undefined}
      data-align={align === "core" ? "core" : undefined}
      {...rest}
      className={cn("mu-entity-row", className)}
    >
      <Row
        render={render ?? (href != null ? createElement("a", { href }) : undefined)}
        size={62}
        leadSize={36}
        selected={selected}
        aria-current={selected && href != null ? "true" : undefined}
        className="mu-entity-row-hit"
        lead={
          face ? (
            (drawn ?? AgentFace)(told)
          ) : (
            <Orb size={36} tint={tint} mark={mark}>
              {letter}
            </Orb>
          )
        }
        description={
          // the last message and the name are the user's own words: each takes its own direction
          <span className="mu-entity-row-line" dir="auto">
            {doing != null ? (
              <span className="mu-entity-row-now">
                {doing}
                {progress != null && <span className="mu-entity-row-far"> · {progress}</span>}
              </span>
            ) : (
              last
            )}
          </span>
        }
        trail={
          when != null || unread > 0 ? (
            <span className="mu-entity-row-end">
              {when != null && <span>{when}</span>}
              {unread > 0 && (onFace ? <span className={UNSEEN}>{said}</span> : <Badge count={unread} label={said} />)}
            </span>
          ) : undefined
        }
        titleEnd={
          tag ? (
            <span className="mu-entity-row-tag" data-tone={state === "failed" ? "fail" : "ask"}>
              {tag}
            </span>
          ) : undefined
        }
      >
        <span className="mu-entity-row-name" dir="auto">
          {name}
        </span>
      </Row>
      {more && <span className="mu-entity-row-more">{more}</span>}
      {threads && threads.length > 0 && (
        // a named group of links (the group element, its frame reset in the sheet), named by the agent when the words
        // are left empty
        <fieldset aria-label={(L.threads || "{name}").replace("{name}", () => name)} className="mu-entity-row-threads">
          {threads.map((t) => {
            const n = t.unread ?? 0;
            const heard = L.unread.replace("{n}", formatCount(n, 99, loc));
            return (
              <div key={t.id} data-chat={t.id} className="mu-entity-row-thread-line">
                <Row
                  size={32}
                  render={t.render ?? (t.href != null ? createElement("a", { href: t.href }) : undefined)}
                  selected={t.selected}
                  aria-current={t.selected && t.href != null ? "true" : undefined}
                  lead={t.glyph ?? <Icon icon={MessageSquareText} size={14} />}
                  trail={
                    t.when != null || n > 0 ? (
                      <span className="mu-entity-row-thread-end">
                        {n > 0 && <Badge count={n} label={heard} />}
                        {t.when != null && <span>{t.when}</span>}
                      </span>
                    ) : undefined
                  }
                  className="mu-entity-row-thread"
                >
                  <span className="mu-entity-row-line" dir="auto">
                    {t.title}
                  </span>
                </Row>
                {t.more && <span className="mu-entity-row-more">{t.more}</span>}
              </div>
            );
          })}
        </fieldset>
      )}
    </div>
  );
}
