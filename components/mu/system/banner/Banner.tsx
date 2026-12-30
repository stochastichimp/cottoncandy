"use client";
// @mu-release 1.0.0

/* ══ Banner ═════════════════════════════════════════════════
   Something about this place a person should know before they act: a
   model that didn't answer, a limit close at hand, a fact worth a line.

   Calm, one look, one slim row (25 Dec): the core well, 12 in at its
   start, 40 tall for a fact alone and 56 with its line. First the tone's
   glyph, bare, 16: info a ring with an i in sky, ok the core tick in
   mint, ask a warning triangle in amber, fail the core cross in cherry.
   A tone is never colour alone: the glyph and the words say it too. Then
   the words: the fact (13/18, weight 500, ink), one line under it (13/18,
   ink-2), and a quiet meta line (12/16, ink-3): where it came from
   ("Provider · model") and a code in mono ("E-401"), with the core copy
   key 4 after it when asked (`copyCode`). At the row's end, centred on
   it, one action, the core key at 28, and the dismiss, a ghost key at 28
   with a cross. The two go under the words, still at the end, only where
   the words would have less than 160.

   Fail and ask draw the card's own tone edge on the plain well (cherry
   35%, amber 30%), with no wash; ok and info stay neutral, so only news
   a person must act on is coloured.

   Two variants: inline (the well, rounded, in a column or a stack) and
   band (across a region: square, a hairline above and below, the card's
   16 inset at its ends, the line after the fact on one line; `full` is
   its old word, still taken).

   Dismissed, it folds away on the core grow row and focus, if it was in
   the banner, goes on to the next stop after it (else the one before),
   once it has really closed: a host that keeps it open keeps the focus
   where it was. A promise from the action keeps its key busy; a refusal
   leaves the banner up, says so politely and is handed to onActionError.
   An action that is off says why (`disabled` and `reason`, as every key).

   Given a `connection`, it is the link's notice: shown while the link
   isn't online and folded away once it is, in its own words for each
   state (a title and a line you may still pass), with no dismiss: it
   stays until the line is back. */

import "../core/tokens.css";
import "./banner.css";
import {
  type ComponentProps,
  forwardRef,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { useAction } from "../core/action";
import { CopyCode } from "../core/copy-key/CopyKey";
import { useValue } from "../core/float";
import { GrowRow } from "../core/grow-row/GrowRow";
import { Icon } from "../core/icon/Icon";
import { ChevronDown, ChevronUp, Info, TriangleAlert, X } from "../core/icon/icons";
import { focusBy } from "../core/input";
import type { Tone } from "../core/key/Key";
import { Key } from "../core/key/Key";
import { useWords } from "../core/language";
import { Mark } from "../core/marks/Marks";
import type { Connection, Pressable } from "../core/states";
import { Well } from "../core/well/Well";

/** What the news means, in the core's tone words: info (a fact), ok (done well), ask (a warning: a person should
 * look), fail (something went wrong). */
export type BannerTone = Extract<Tone, "info" | "ok" | "ask" | "fail">;

/** The one action: off with its reason (`disabled`, `reason`) when a person can't take it now. */
export type BannerAction = Pressable & {
  /** The key's words ("Retry"). */
  label: string;
  /** Its work; a promise keeps the key busy until it settles. */
  onAction: () => unknown;
  /** What the key says while busy; left out, its words stay. */
  busyLabel?: string;
};

export type BannerLabels = {
  /** The dismiss key's name and tooltip. */
  dismiss: string;
  /** Said politely when the action is refused: the banner stays up. */
  failed: string;
  /** The key that shows the code (with `foldCode`). */
  details?: string;
  /** The code's copy key (with `copyCode`): its name at rest, once copied, and when the clipboard refuses. */
  copy?: string;
  copied?: string;
  copyFailed?: string;
  /** The link's notice, each state's fact and its line (with `connection`). */
  connecting: string;
  connectingLine: string;
  reconnecting: string;
  reconnectingLine: string;
  offline: string;
  offlineLine: string;
  blocked: string;
  blockedLine: string;
};
export const BANNER_LABELS: BannerLabels = {
  dismiss: "Dismiss",
  failed: "That didn't work. The banner stays up.",
  details: "Details",
  connecting: "Connecting",
  connectingLine: "What you send goes once it connects.",
  reconnecting: "Reconnecting",
  reconnectingLine: "Your message is held. It sends when the line is back.",
  offline: "You're offline",
  offlineLine: "Your message is held until you're back online.",
  blocked: "Your network blocks the connection",
  blockedLine: "Try another network, or ask whoever runs this one.",
};

// what each state of the link means: waiting is a warning, offline a fact, blocked a fault
const LINK_TONE: Record<Exclude<Connection, "online">, BannerTone> = {
  connecting: "ask",
  reconnecting: "ask",
  offline: "info",
  blocked: "fail",
};

export type BannerProps = Omit<ComponentProps<"div">, "ref" | "title" | "children"> & {
  /** The fact, in one line: what a person reads first (with `connection`, its own words when left out). */
  title?: ReactNode;
  /** What a person said or a record says of itself, in place of the tone's glyph: a face or a sign, 28 or 16. The
   *  banner is then a note, its words a step larger, on the tone's own ground. */
  face?: ReactNode;
  /** One line under it: what it means, or what to do. */
  children?: ReactNode;
  /** What it means: its glyph, its colour and, for ask and fail, the well's edge. */
  tone?: BannerTone;
  /** Where it came from, quiet, under the words ("Provider · model"). */
  meta?: ReactNode;
  /** A code a person can quote ("E-401"), in mono after the meta. */
  code?: string;
  /** The code takes the core copy key, 4 after it: pressed, a tick and "Copied". Off by default. */
  copyCode?: boolean;
  /** The meta and the code wait behind a chevron after the line, for a code nobody needs until they ask for help. */
  foldCode?: boolean;
  /** The one thing that fixes it. */
  action?: BannerAction;
  /** inline: the well, rounded, in a column; band: a square band across a region. `full` is band's old word, kept
   * as an alias (deprecated). */
  variant?: "inline" | "band" | "full";
  /** Where the link to the server stands: the banner is its notice, shown while it isn't online, in its own words
   * and tone (ask while it connects, info offline, fail blocked), with no dismiss. */
  connection?: Connection;
  /** Shown (controlled, with onOpenChange). */
  open?: boolean;
  /** Shown at first (uncontrolled); true by default. */
  defaultOpen?: boolean;
  /** Called with false when it is dismissed. */
  onOpenChange?: (open: boolean) => void;
  /** false: no dismiss key (news that stays until it is fixed). */
  dismissible?: boolean;
  /** A refused action (a throw or a refused promise) is handed back here; the banner stays up either way. */
  onActionError?: (error: unknown) => unknown;
  labels?: Partial<BannerLabels>;
};

const GLYPHS: Record<BannerTone, ReactNode> = {
  info: <Icon icon={Info} size={16} />,
  ok: <Mark mark="done" />,
  ask: <Icon icon={TriangleAlert} size={16} />,
  fail: <Mark mark="failed" />,
};

// the stops a person can reach by Tab, for where focus goes once the banner leaves
const STOPS =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
function nextStop(from: HTMLElement): HTMLElement | null {
  const all = [...document.querySelectorAll<HTMLElement>(STOPS)].filter(
    (el) => !from.contains(el) && !el.closest("[inert]") && el.getClientRects().length > 0,
  );
  const after = all.find((el) => from.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING);
  return (
    after ?? all.filter((el) => from.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING).at(-1) ?? null
  );
}

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export const Banner = forwardRef<HTMLDivElement, BannerProps>(function Banner(
  {
    title,
    face,
    children,
    tone = "info",
    meta,
    code,
    copyCode,
    foldCode,
    action,
    variant = "inline",
    connection,
    open,
    defaultOpen = true,
    onOpenChange,
    dismissible,
    onActionError,
    labels,
    className,
    ...rest
  },
  ref,
) {
  const L = useWords("banner", BANNER_LABELS, labels);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  // shown: held by the host (with onOpenChange) or by itself, through the core's useValue
  const [up, setUp] = useValue(open, defaultOpen, onOpenChange);
  // the link's notice: up while the link isn't online, in its state's words
  const link = connection === undefined || connection === "online" ? null : connection;
  const shown = up && connection !== "online";
  const toneNow = link ? LINK_TONE[link] : tone;
  const titleNow = title ?? (link ? L[link] : null);
  const lineNow = children ?? (link ? L[`${link}Line`] : null);
  const canDismiss = dismissible ?? connection === undefined;

  /* focus in the banner goes on once it has really closed (a host that keeps it open keeps the focus), and before
     the fold makes it inert, so it never falls to the page */
  const leaving = useRef(false);
  useIso(() => {
    const el = root.current;
    if (shown || !leaving.current || !el) return;
    leaving.current = false;
    if (el.contains(document.activeElement)) focusBy(nextStop(el));
  }, [shown]);
  const dismiss = () => {
    leaving.current = !!root.current?.contains(document.activeElement);
    setUp(false);
  };
  // still wrong: the banner stays, says so, and the host hears why
  const run = useAction(action?.onAction, { onError: onActionError, words: L, root });
  const busy = run.busy;
  const act = () => {
    if (!action?.disabled) run.run();
  };

  const fail = toneNow === "fail";
  const [told, setTold] = useState(false);
  const folds = !!foldCode && !!code;
  const says = !folds || told;
  const more = folds && (
    <Key
      size={24}
      intent="ghost"
      icon={<Icon icon={told ? ChevronUp : ChevronDown} size={14} />}
      label={L.details ?? ""}
      aria-expanded={told}
      onClick={() => setTold(!told)}
      className="mu-banner-more"
    />
  );
  // words are a paragraph; more than words (a list, a scroll) can't stand in one
  const Line = typeof lineNow === "string" ? "p" : "div";
  return (
    <div
      {...rest}
      data-mu-system
      data-slot="banner"
      data-tone={toneNow}
      data-variant={variant === "full" ? "band" : variant}
      data-connection={connection}
      data-open={shown || undefined}
      data-face={face != null || undefined}
      ref={root}
      className={cn("mu-banner", className)}
    >
      <GrowRow open={shown}>
        <Well className="mu-banner-well">
          {/* the words are the live part: a failure is said at once, the rest politely */}
          <div className="mu-banner-words" role={fail ? "alert" : "status"}>
            <span className="mu-banner-mark">
              {/* a standing note across a region is a dot on its wash; news keeps its glyph */}
              {face ??
                (toneNow === "info" && !connection && (variant === "band" || variant === "full") ? (
                  <span className="mu-banner-note" />
                ) : (
                  GLYPHS[toneNow]
                ))}
            </span>
            <p className="mu-banner-title">{titleNow}</p>
            {lineNow != null && !more && <Line className="mu-banner-line">{lineNow}</Line>}
            {/* its details open from the words they belong to, so the row's end is the action's alone */}
            {more && (
              <div className="mu-banner-fold">
                {lineNow != null && <Line className="mu-banner-line">{lineNow}</Line>}
                {more}
              </div>
            )}
            {!says ? null : copyCode && code ? (
              // the code with its copy key: the meta, a dot, then the core's code and key, on one centred line
              <p className="mu-banner-meta" data-copy="">
                {meta != null && <span className="mu-banner-from">{meta}</span>}
                {meta != null && (
                  <span className="mu-banner-dot" aria-hidden="true">
                    ·
                  </span>
                )}
                <CopyCode className="mu-banner-copy" labels={{ copy: L.copy, copied: L.copied, failed: L.copyFailed }}>
                  {code}
                </CopyCode>
              </p>
            ) : (
              (meta != null || code) && (
                <p className="mu-banner-meta">
                  {meta}
                  {meta != null && code && <span aria-hidden="true"> · </span>}
                  {code && <code className="mu-banner-code">{code}</code>}
                </p>
              )
            )}
          </div>
          {(action || canDismiss) && (
            <div className="mu-banner-keys">
              {action && (
                <Key
                  size={28}
                  busy={busy}
                  busyLabel={action.busyLabel}
                  disabled={action.disabled}
                  reason={action.reason}
                  onClick={act}
                  className="mu-banner-act"
                >
                  {action.label}
                </Key>
              )}
              {canDismiss && (
                <Key
                  size={28}
                  intent="ghost"
                  icon={<Icon icon={X} size={14} />}
                  label={L.dismiss}
                  onClick={dismiss}
                  className="mu-banner-close"
                />
              )}
            </div>
          )}
        </Well>
      </GrowRow>
    </div>
  );
});
