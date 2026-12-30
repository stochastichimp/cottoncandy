"use client";
// @mu-release 1.0.0

/* ══ Approval card ═════════════════════════════════════════
   Asks before a step: what for and how much, and the yes. A step with no
   undo is held, not clicked.

   An ask is a row that grows, never a page (redrawn 25 Dec). In a message
   it is one line (`form="line"`), 58 tall: the step's sign or the agent's
   face, the thing ("40 gift boxes") over one quiet line that starts with
   the sum, and one solid key with the verb ("Order"). Its words are one
   press, a small chevron says so: they open the whole card in its place.
   With nothing more to read or change it doesn't open: no chevron, its
   words whole, and the no beside the yes at every width.
   Where there is room (600) the sum stands at the end, with a quiet
   Change before the yes. Each thing is said once. A value that doesn't fit is
   said there ("“12” came as text") and its fix is the key ("Use 12");
   taken, the same place is the yes, which takes no press until that one
   is over and 600 ms have gone. Opened in a list (`form="row"`) it is that
   row still: its facts on the line, the no beside the yes; on a phone the
   facts and the no are one line more.

   The whole card keeps the face, the thing and its line where they stood
   and adds only what is new under them: the facts in rows of 24, a name in ink-2
   and its value in medium ink beside it, or was → is where it changes, two
   side by side where there is room; the checks that make it safe. Its foot is one line: who and
   when (nothing where no time is given: the face says who), "What Atlas sends", then the keys at the end at 32, the yes last.
   Enter is the yes, Escape sends it back. No undo: the solid key is the
   core's hold (--mu-hold-short 600ms, its fill crossing from the start
   edge; let go early and it springs back on the key's own transition),
   Enter held does the same. Answered, it folds to one line in the thread.

   The solid key is the one loud thing: the rim is the plain card's, and
   amber stays on the face's mark. Everything else is ink but the checks'
   ticks and a wrong value, which is in fail ink, in quotes, and says what
   is wrong in words. No glow, no flare: the hold is the motion.

   The facts come three ways, in this order: `facts` (your own words),
   `changes` (a line taken away and one put in its place are one was → is row)
   and `args`, what the agent sends: each named in words (`names`, else the
   field's own name read as words) and its value as `values` says it.

   A small step may offer to stop asking (`remember`, the app's own words for
   what it covers): the core checkbox under the checks, off at first. It goes
   along with the yes, never with a send back, and a step with no undo leaves
   it out.

   A person who may not approve (`disabled`, with a `reason`: only an owner
   deploys) sees the approve key off, saying why, in the foot too; Enter
   does nothing, and send back stays theirs.

   A value that doesn't fit its kind (`kinds`: "12" where a whole number
   belongs) holds the approve key until it is right, with why in the foot.
   Where it can be read as what it should be, its row has the fix: "Use 12",
   then Undo in the same place, so the card never changes size. Edit (with
   `onSaveAndApprove`) turns the values you may change into core fields in
   their own rows, typed, one of the wrong kind first. What you changed reads
   was → is and goes with your yes as one decision, the new arguments and the
   reviewed revision, handed to the host. Escape or Cancel puts an edit back
   as it was (focus to Edit); the next Escape sends it back. "What Atlas
   sends" opens the raw input at the foot, the one place that is code.

   Stale: when the host says the revision moved under you (`stale`: the
   revision you had reviewed and its arguments), a line over the facts says so
   and who saved it, each changed row reads was → is, a refused draft is kept,
   and the key approves the latest. A decision is one out at a time (the core
   action), so a refused old revision is never sent twice.

   Answered elsewhere (`elsewhere`: where, "Tasks"): the folded line says so
   with the version, read-only, as every folded line is. */

import {
  type ComponentProps,
  Fragment,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { settle, useAction } from "../core/action";
import { announce } from "../core/announcer/Announcer";
import { Card } from "../core/card/Card";
import {
  approvalOf,
  type ChatApprovalRequest,
  type ChatApprovalState,
  type ChatToolPart,
  toolName,
} from "../core/chat-data";
import { Checkbox } from "../core/checkbox/Checkbox";
import { Disclosure } from "../core/disclosure/Disclosure";
import { Field } from "../core/field/Field";
import { type Plural, plural } from "../core/format";
import { Icon, type IconGlyph } from "../core/icon/Icon";
import { ArrowRight, ChevronDown, ChevronUp } from "../core/icon/icons";
import { composing, focusBy } from "../core/input";
import { Key } from "../core/key/Key";
import { fill, useWords } from "../core/language";
import { lightName, useLight } from "../core/light";
import { useLocale } from "../core/locale";
import { Mark } from "../core/marks/Marks";
import { Orb, type OrbTint } from "../core/orb/Orb";
import { Plate, type PlateHue } from "../core/plate/Plate";
import { ScrollArea } from "../core/scroll-area/ScrollArea";
import type { Pressable } from "../core/states";
import { Unseen } from "../core/unseen";
import { AgentFace, type AgentFaceProps, type AgentFaceSlot, type AgentTint } from "../entity-row/AgentFace";
import "../core/tokens.css";
import "./approval-card.css";

/** Where the ask stands: the core's approval states. */
/** What goes along with a yes: the `remember` box's state. */
export type ApprovalYes = { remember: boolean };
export type ApprovalCardState = ChatApprovalState;
/** An AI SDK tool part waiting on a person, or any tool part (its approval read from its state). */
export type ApprovalCardPart = ChatApprovalRequest | ChatToolPart;

/** Who asks: its face by default, in its `bot` colour, or its orb when given a tint and no `bot`. */
export type ApprovalAgent = { name: string; initial?: string; bot?: AgentTint; tint?: OrbTint };

/** One fact to say yes to, on its own ruled row: "Madrid", 310 → 190 boxes. */
export type ApprovalFact = {
  label: string;
  value: ReactNode;
  /** What it was, where the step changes it: drawn before the value, with an arrow between. */
  was?: ReactNode;
  /** One more line under the value. */
  note?: ReactNode;
};

export type ApprovalChange = {
  kind: "add" | "remove";
  /** What it touches, the row's name: a page, a file, a name. One removed and one added there are one was → is row. */
  path: string;
  /** What changes there. */
  note?: string;
};

export type ApprovalCardLabels = {
  /** The approve key's words, when `action` is left out. */
  approve: string;
  /** The hold hint beside a no-undo key's words. */
  hold: string;
  sendBack: string;
  /** The foot's words for a step with no undo. */
  noUndo: string;
  /** The folded line's words once answered. */
  approved: string;
  declined: string;
  expired: string;
  /** Said politely when the host refuses an answer; the card asks again. */
  failed: string;
  /** Who asks, said to a screen reader: "{name} needs your yes", and with no agent given. */
  needsYes?: string;
  needsYesAlone?: string;
  /** A change with nothing to pair it with: its row's end word. */
  added?: string;
  removed?: string;
  /** Said to a screen reader between what a value was and what it is. */
  becomes?: string;
  /** The version, in the raw input and on the folded line ("version {n}"). */
  revision?: string;
  edit?: string;
  cancelEdit?: string;
  /** The one line's quiet key where there is room for two, and the opened card's: change what it asks. */
  change?: string;
  /** A value of the wrong kind, on the one line ("\"12\" came as text"); and the facts that didn't fit it. */
  cameAs?: string;
  andMore?: string;
  /** Said after the one line's own words, on the press that opens the rest; and the key that folds it again. */
  more?: string;
  fold?: string;
  /** The one line's yes, said whole to a screen reader ("Order 40 gift boxes, £180"). */
  yesTo?: string;
  /** The approve key's words with no `action`: once you have changed something, and on the latest after a stale answer. */
  saveAndApprove?: string;
  approveRevision?: string;
  /** Under a value of the wrong kind: what it came as and what it has to be; then its fix, and under it once fixed. */
  wrongKind?: string;
  use?: string;
  undo?: string;
  fixed?: string;
  /** Under a field whose words don't fit: a whole number, a number, yes or no. */
  mustInteger?: string;
  mustNumber?: string;
  mustBoolean?: string;
  /** Under a field whose words fit. */
  hintInteger?: string;
  hintNumber?: string;
  hintBoolean?: string;
  /** Why the approve key is off while a value doesn't fit, on it and under the keys; and where you can't fix it here. */
  fixFirst?: string;
  cantFix?: string;
  /** A value's kind, in a sentence ("Sent as text"). */
  kindText?: string;
  kindNumber?: string;
  kindInteger?: string;
  kindBoolean?: string;
  kindNone?: string;
  kindOther?: string;
  /** What a kind should be, in a sentence ("a whole number"). */
  aText?: string;
  aNumber?: string;
  aInteger?: string;
  aBoolean?: string;
  /** How a true, a false and an empty value read. */
  yes?: string;
  no?: string;
  none?: string;
  /** The raw input's key, with the agent's name and without. */
  /** Names the details for a screen reader, where they scroll. */
  details?: string;
  /** The rows a long list folds, "{count} more details". */
  moreRows?: Plural;
  sends?: string;
  sendsAlone?: string;
  /** Stale: what happened, who saved which version, and that your yes didn't go through. */
  staleTitle?: string;
  staleBy?: string;
  staleSaved?: string;
  staleAgain?: string;
  /** A value just put right, said politely ("Quantity is now 12."). */
  staleOne?: string;
  /** The folded line, answered in another view ("Approved in Tasks"). */
  approvedIn?: string;
  declinedIn?: string;
  /** No longer shown (the redraws of 23 and 25 Dec): the names stay, so a `labels` object that gives them still fits. */
  keyEsc?: string;
  args?: string;
  argsEditing?: string;
  argsLatest?: string;
  unquote?: string;
  offUntil?: string;
  savesAs?: string;
  staleMany?: string;
  was?: string;
};
/** Its English, and the language pack's keys for "mu-approval-card". */
export const APPROVAL_CARD_LABELS = {
  approve: "Approve",
  hold: "hold",
  sendBack: "Send back",
  noUndo: "Can't be undone",
  approved: "You approved",
  declined: "You sent back",
  expired: "Expired",
  failed: "That didn't go through. It still waits on you.",
  needsYes: "{name} needs your yes",
  needsYesAlone: "Needs your yes",
  added: "Added",
  removed: "Removed",
  becomes: "becomes",
  revision: "version {n}",
  edit: "Edit",
  cancelEdit: "Cancel",
  change: "Change",
  more: "Opens the rest, to read, change or send back",
  fold: "Fold it to one line",
  yesTo: "{verb} {title}",
  cameAs: "{value} came as {got}",
  andMore: "and {n} more",
  saveAndApprove: "Save and approve",
  approveRevision: "Approve version {n}",
  wrongKind: "Sent as {got}, not {want}.",
  use: "Use {value}",
  undo: "Undo",
  fixed: "Goes as {want} now.",
  mustInteger: "Must be a whole number.",
  mustNumber: "Must be a number, like 4.50.",
  mustBoolean: "Must be yes or no.",
  hintInteger: "A whole number",
  hintNumber: "A number",
  hintBoolean: "Yes or no",
  fixFirst: "Fix the {name} first.",
  cantFix: "{name} has to be {want}. Send it back to fix it.",
  kindText: "text",
  kindNumber: "a number",
  kindInteger: "a number",
  kindBoolean: "yes or no",
  kindNone: "nothing",
  kindOther: "something else",
  aText: "text",
  aNumber: "a number",
  aInteger: "a whole number",
  aBoolean: "yes or no",
  yes: "Yes",
  no: "No",
  none: "Nothing",
  details: "Details",
  moreRows: { one: "{count} more detail", other: "{count} more details" },
  sends: "What {name} sends",
  sendsAlone: "What it sends",
  staleTitle: "Changed since you opened it",
  staleBy: "{by} saved version {n} at {at}.",
  staleSaved: "Saved as version {n}.",
  staleAgain: "Your yes to version {n} didn't go through, so read it again.",
  staleOne: "{name} is now {value}.",
  approvedIn: "Approved in {where}",
  declinedIn: "Sent back in {where}",
} satisfies ApprovalCardLabels;
type CardWords = typeof APPROVAL_CARD_LABELS;

/** What an argument should hold: the core's JSON kinds. */
export type ApprovalArgKind = "string" | "number" | "integer" | "boolean";
/** The revision you had reviewed when the host refused your answer as stale, and the arguments it held. */
export type ApprovalStale = {
  revision: number;
  args?: Readonly<Record<string, unknown>>;
  /** Who saved the latest, and when ("Hannah Levi", "14:31"). */
  by?: string;
  at?: string;
};

/** A field's own name read as words: "ship_to" is "Ship to". */
const spoken = (name: string) => {
  const w = name
    .replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/[_-]+/g, " ")
    .trim();
  return w.charAt(0).toUpperCase() + w.slice(1);
};
/** A name inside a sentence: "the quantity", but "the SKU". */
const inside = (name: string, locale: string | undefined) =>
  /^.[A-Z]/.test(name) || !/^en/.test(locale ?? "en") ? name : name.charAt(0).toLowerCase() + name.slice(1);
/** Sentences one after another: a space between them, but none after a full-width stop. */
const sentences = (...all: (string | false)[]) =>
  all.reduce<string>((said, s) => (s ? (said && !/[。！？]$/.test(said) ? `${said} ${s}` : said + s) : said), "");
const fits = (value: unknown, kind: ApprovalArgKind) =>
  kind === "integer"
    ? typeof value === "number" && Number.isInteger(value)
    : kind === "string"
      ? typeof value === "string"
      : typeof value === kind;
/** The arguments whose value isn't of its kind: while there is one, the card holds its approve key, so a list that
 *  approves without opening it offers Review instead. */
export const approvalMisfits = (
  args: Readonly<Record<string, unknown>> | undefined,
  kinds: Readonly<Record<string, ApprovalArgKind>> | undefined,
) =>
  Object.keys(args ?? {}).filter((k) => {
    const kind = kinds?.[k];
    return kind != null && !fits(args?.[k], kind);
  });
/** Whether an ask's yes is only its card's to give: nobody here may give it, it can't be undone (so it is held), a value
 *  doesn't fit, it moved on since it was read, or it has its answer. A list that approves without opening it offers
 *  Review instead, and never puts it with others. */
export const approvalOnlyOpen = (
  ask: Pick<ApprovalCardProps, "disabled" | "undoable" | "stale" | "state" | "part" | "args" | "kinds">,
) =>
  !!ask.disabled ||
  ask.undoable === false ||
  !!ask.stale ||
  (ask.state ?? (ask.part ? approvalOf(ask.part) : "waiting")) !== "waiting" ||
  approvalMisfits(ask.args, ask.kinds).length > 0;
/** Whether an ask has more than its row says: facts, a change, what is sent, a check, a box to tick, a key of its own.
 *  One that hasn't never opens: its words are no press, and its quiet key is the no. */
export const approvalOpens = (
  ask: Pick<ApprovalCardProps, "facts" | "changes" | "args" | "checks" | "remember" | "undoable" | "actions">,
) =>
  !!(ask.facts?.length || ask.changes?.length || ask.checks?.length || ask.actions) ||
  Object.keys(ask.args ?? {}).length > 0 ||
  (ask.remember != null && ask.undoable !== false);
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
/* how many rows a long list shows before it folds the rest (one or two over stay out: a fold saves no room) */
const SHOWN = 4;
/* the raw input's lines before it scrolls in a box of its own */
const RAW = 8;
/* a value longer than this reads as a row of its own, not beside the others */
const LONG = 32;
/* how long the yes waits after a value was put right with the key it stands on */
const MENDED = 600;
/* the letters of facts one line is given to start with (FactsLine then measures it); in an `even` list a Japanese or
   Chinese one counts as two */
const FACTS = 38;
const WIDE = /[\u2e80-\uffdf]/g;
/* what stays under a row brought into view: the soft edge's height */
const ROOM = 24;
const QUOTED = /^"([^"]*)"$/;
type Fact = { label: string; was?: ReactNode; value: ReactNode };
/* a row's facts on one line: as many as were counted, fewer where the line is narrower than that, then "and 2 more".
   `onHeld` hears how many aren't said, from the line that is drawn */
function FactsLine({
  facts,
  most,
  labels,
  children,
  onHeld,
}: {
  facts: readonly Fact[];
  most: number;
  labels: { andMore: string; becomes: string };
  children?: ReactNode;
  onHeld: (n: number) => void;
}) {
  const line = useRef<HTMLParagraphElement>(null);
  const [fit, setFit] = useState(most);
  useLayoutEffect(() => {
    const el = line.current;
    if (!el) return;
    let was = el.clientWidth;
    const watch = new ResizeObserver(() => {
      if (el.clientWidth === was) return;
      was = el.clientWidth;
      setFit(most);
    });
    watch.observe(el);
    return () => watch.disconnect();
  }, [most]);
  const left = facts.length - fit;
  useLayoutEffect(() => {
    const said = line.current?.firstElementChild;
    if (!said || !line.current?.clientWidth) return;
    const words = document.createRange();
    words.selectNodeContents(said);
    if (fit > 1 && words.getBoundingClientRect().width > said.getBoundingClientRect().width + 0.5) setFit(fit - 1);
    else onHeld(left);
  }, [fit, left, onHeld]);
  return (
    <p ref={line} className="mu-approval-card-facts">
      <span>
        {facts.slice(0, fit).map((f, i) => (
          <Fragment key={f.label}>
            {i > 0 && " · "}
            {f.label}{" "}
            <Value was={f.was} becomes={labels.becomes}>
              {f.value}
            </Value>
          </Fragment>
        ))}
        {!fit && children}
      </span>
      {left > 0 && <span>{fill(labels.andMore, { n: left })}</span>}
    </p>
  );
}
/** A field's words as the value they stand for, by the argument's kind: the value, or what is wrong. */
function readArg(
  text: string,
  kind: ApprovalArgKind | undefined,
  L: CardWords,
): { value: unknown } | { error: string } {
  const t = text.trim().replace(QUOTED, "$1");
  if (kind === "integer") return /^[+-]?\d+$/.test(t) ? { value: Number(t) } : { error: L.mustInteger };
  if (kind === "number") return /^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(t) ? { value: Number(t) } : { error: L.mustNumber };
  if (kind === "boolean") {
    const w = t.toLowerCase();
    if (w === "true" || w === L.yes.toLowerCase()) return { value: true };
    if (w === "false" || w === L.no.toLowerCase()) return { value: false };
    return { error: L.mustBoolean };
  }
  if (kind === "string") return { value: text };
  try {
    return { value: JSON.parse(text) };
  } catch {
    return { value: text };
  }
}
/** A value's kind in words ("text", "a number"). */
function kindWord(value: unknown, L: CardWords) {
  if (value == null) return L.kindNone;
  if (typeof value === "string") return L.kindText;
  if (typeof value === "number") return Number.isInteger(value) ? L.kindInteger : L.kindNumber;
  if (typeof value === "boolean") return L.kindBoolean;
  return L.kindOther;
}
const want = (kind: ApprovalArgKind, L: CardWords) =>
  ({ string: L.aText, number: L.aNumber, integer: L.aInteger, boolean: L.aBoolean })[kind];
/** A value in words: text as it is, true and false as yes and no, a list with commas; anything deeper is its JSON. */
function sayValue(value: unknown, L: CardWords): string {
  if (value == null || value === "") return L.none;
  if (typeof value === "string") return value;
  if (typeof value === "boolean") return value ? L.yes : L.no;
  if (Array.isArray(value) && value.every((v) => v === null || typeof v !== "object"))
    return value.map((v) => sayValue(v, L)).join(", ");
  return typeof value === "object" ? JSON.stringify(value) : String(value);
}
/** What a field starts with: the words of a value it can hold, else its JSON. */
const textOf = (value: unknown, L: CardWords) =>
  value == null ? "" : typeof value === "object" ? JSON.stringify(value) : value === "" ? "" : sayValue(value, L);

/** The changes as rows: one taken away and one put in its place are what it was and what it is. */
function changeRows(changes: readonly ApprovalChange[], L: CardWords): (ApprovalFact & { end?: string })[] {
  const left = [...changes];
  const rows: (ApprovalFact & { end?: string })[] = [];
  for (let c = left.shift(); c; c = left.shift()) {
    const at = left.findIndex((x) => x.path === c?.path && x.kind !== c?.kind && x.note != null && c?.note != null);
    if (at < 0) {
      rows.push({
        label: c.path,
        value: c.note ?? L[c.kind === "add" ? "added" : "removed"],
        end: c.note == null ? undefined : L[c.kind === "add" ? "added" : "removed"],
      });
      continue;
    }
    const [other] = left.splice(at, 1);
    const [was, is] = c.kind === "remove" ? [c, other] : [other, c];
    rows.push({ label: c.path, was: was?.note, value: is?.note });
  }
  return rows;
}

function Face({ agent, size, face }: { agent: ApprovalAgent; size: AgentFaceProps["size"]; face: AgentFaceSlot }) {
  const initial = agent.initial ?? [...agent.name][0];
  return agent.bot || !agent.tint ? (
    face({ size, tint: agent.bot, initial, mark: "asking" })
  ) : (
    <Orb size={size === 36 ? 36 : 28} tint={agent.tint} mark="asking">
      {initial}
    </Orb>
  );
}

/** A value, or what it was, an arrow and what it is. */
const Value = ({ was, children, becomes }: { was?: ReactNode; children: ReactNode; becomes: string }) => (
  <span className="mu-approval-card-value" data-was={was != null || undefined}>
    {was != null && (
      <>
        <span className="mu-approval-card-was" dir="auto">
          {was}
        </span>
        <Icon icon={ArrowRight} size={14} />
        <Unseen> {becomes} </Unseen>
      </>
    )}
    <span className="mu-approval-card-is" dir="auto">
      {children}
    </span>
  </span>
);

/** `disabled` and `reason` hold the approve key (a person who may not approve sees why); send back stays. */
/** Pressable, and the root element's own props less what the part owns. */
type ApprovalCardRoot = Pressable & Omit<ComponentProps<"div">, "children" | "title">;

export type ApprovalCardProps = ApprovalCardRoot & {
  /** Stable record identity when one card shows successive approvals. */
  approvalId?: string;
  /** The question: "Deploy to staging?". Left out, the tool part's name. */
  title?: ReactNode;
  /** Who asks: its face at the start, its name in the foot. Left out, the asking mark stands there. */
  agent?: ApprovalAgent;
  /** The agent's face drawn your way: `(face) => <Bot {...face} />`. Left out, the flat one. */
  face?: AgentFaceSlot;
  /** What the step is, as a sign in the face's place ("40 gift boxes" with a box). null: neither, where the thread
   *  already shows who asks. */
  icon?: IconGlyph | null;
  /** The sign's tile: the topic's own hue, never the state's. `orange`, spending, unless you pick another. */
  hue?: PlateHue;
  /** What it costs or moves ("£186.00"), at the end of the question's line; first on the one line's quiet line. */
  amount?: ReactNode;
  /** What the step is, for the folded line ("Deploy to staging"). Left out, the title; "" says nothing more. */
  subject?: ReactNode;
  /** When it asked ("2m ago"), after who asks. Left out on a step with no undo, it says so. */
  meta?: ReactNode;
  /** After the sum: a quiet key of the holder's (a list folding the card back into its row). */
  end?: ReactNode;
  /** One line on what happens; on the one line, one fact ("Thursday"). */
  description?: ReactNode;
  /** Why it is safe to ask: lines it verified. */
  checks?: readonly string[];
  /** What you say yes to, in your own words: short ones side by side, as rows where one is long. */
  facts?: readonly ApprovalFact[];
  /** The change itself: what is added and removed, as rows after the facts. */
  changes?: readonly ApprovalChange[];
  /** false: the step can't be undone, so the key is held (pointer, Space or Enter), not clicked. */
  undoable?: boolean;
  /** The approve key's words. Left out, "Approve"; name the step ("Place the order", "Delete the table") when it costs
   *  money, reaches someone else or can't be undone. */
  action?: string;
  /** Offer to stop asking, in words that say exactly what it covers ("Don't ask again for Sweetline orders under £100"):
   *  a checkbox, off at first, handed to onApprove with the yes. Left out of a step with no undo. */
  remember?: string;
  /** More quiet keys before send back ("Open preview"). */
  actions?: ReactNode;
  /** An AI SDK tool part: its name and its approval state. Props given beside it win. */
  part?: ApprovalCardPart;
  state?: ApprovalCardState;
  /** Already on its way from somewhere else (the list, the chat): both keys wait as if pressed here. */
  busy?: boolean;
  defaultState?: ApprovalCardState;
  onStateChange?: (state: ApprovalCardState) => void;
  /** Approved (pressed, or held to the end), with the `remember` box's state when there is one. A promise keeps the key busy: approved when it resolves; when it
   * rejects the card asks again, says so, and the reason goes to onActionError. */
  onApprove?: (yes?: ApprovalYes) => unknown;
  /** Sent back (the key, or Escape): open your message box to say what to change. */
  onSendBack?: () => unknown;
  /** A refused approve or send back (a throw or a refused promise) is handed back here; never rethrown. */
  onActionError?: (error: unknown) => unknown;
  /** The folded line's time ("14:20"). */
  time?: ReactNode;
  labels?: Partial<ApprovalCardLabels>;
  /** The version under review: said with the raw input, and on the folded line. */
  revision?: number;
  /** What the agent sends, as rows after the facts and changes, and whole under "What Atlas sends". */
  args?: Readonly<Record<string, unknown>>;
  /** Each argument's name in words ("sku": "Item"). Left out, its own name read as words ("ship_to": "Ship to"). */
  names?: Readonly<Record<string, string>>;
  /** Arguments the title, the sum or the line already say (`["boxes"]` under "40 gift boxes"): they get no row of their
   * own until one is wrong, has changed or is being edited. */
  said?: readonly string[];
  /** How a value reads in words, by the value ("CC-TASTE-BOX": "Tasting box"). */
  values?: Readonly<Record<string, string>>;
  /** What each argument should hold: a value of another kind is marked and holds the approve key, and its field checks it. */
  kinds?: Readonly<Record<string, ApprovalArgKind>>;
  /** The arguments you may change; left out, the ones of the wrong kind, else all of them. */
  editable?: readonly string[];
  /** Save and approve, one decision: the edited arguments as the next revision of `revision`, approved. With it the
   *  card offers Edit, and the fix on a row of the wrong kind. A promise keeps the key busy: approved when it resolves; when it rejects the card
   *  asks again, says so, and the reason goes to onActionError. */
  onSaveAndApprove?: (args: Record<string, unknown>, revision: number | undefined, yes?: ApprovalYes) => unknown;
  /** The revision moved under you: the one you had reviewed and its arguments. A line says who saved the latest, the
   *  changed rows read was → is, a refused draft is kept, and the key approves the latest. */
  stale?: ApprovalStale;
  /** Answered in another view ("Tasks"): the folded line says where. */
  elsewhere?: string;
  /** `line`: the ask as one line inside a message: the thing, its sum and one fact, and the yes. A press on its words
   *  opens the whole card in its place, with the no (one with nothing more to open has the no beside the yes); a person who may not approve or an answer that went stale opens it
   *  from the start. A value that doesn't fit is said on the line, and its fix is the key ("Use 12") until it is taken.
   *  `row`: the same, opened from a list's row: its facts on the line, and the no beside the yes. */
  form?: "card" | "line" | "row";
  /** With `row`: in a list whose faces are 28 and 12 in (approvals-block `even`), so it opens on the row's own line. */
  even?: boolean;
  /** With `row`: put the list's own row back. Its words' press (where there is no more to open), the open card's fold
   *  key and Escape call it. */
  onFold?: () => void;
  /** While given, the answered line offers Undo (never on a step with no undo): take the answer back, then leave it out
   *  once it is too late. */
  onUndo?: () => unknown;
};

/** Its words in the page's language, for a flow that says one of them itself. */
export const useApprovalWords = () => useWords("mu-approval-card", APPROVAL_CARD_LABELS);

export function approvalStaleWords(revision: number, labels: Partial<ApprovalCardLabels> = {}) {
  const words = { ...APPROVAL_CARD_LABELS, ...labels };
  const cjk = /[\u3040-\u30ff\u4e00-\u9fff]$/.test(words.staleTitle);
  return `${words.staleTitle}${cjk ? "。" : ". "}${fill(words.staleAgain, { n: revision })}`;
}

const TWICE = 500;
let last: { el: Element | null; at: number } | undefined;
/** The next ask often comes where the last one stood (a dock, a page of one): a second press this soon after the last
 *  one's answer, its card gone, was the last one's, and never answers the next unread. */
const freshPress = (el: Element | null) => {
  const at = performance.now();
  if (last && last.el !== el && !last.el?.isConnected && at - last.at < TWICE) return false;
  last = { el, at };
  return true;
};

export function ApprovalCard({ approvalId, ...props }: ApprovalCardProps) {
  return <Decision key={approvalId ?? props.id} {...props} />;
}

function Decision({
  agent,
  face = AgentFace,
  title,
  icon,
  hue = "orange",
  amount,
  subject,
  meta,
  end,
  description,
  checks = [],
  remember,
  facts = [],
  changes = [],
  undoable = true,
  action,
  actions,
  part,
  state,
  busy: away = false,
  defaultState,
  onStateChange,
  onApprove,
  onSendBack,
  onActionError,
  time,
  disabled,
  reason,
  labels: given,
  revision,
  args,
  names: spokenAs,
  said: told = [],
  values,
  kinds,
  editable,
  onSaveAndApprove,
  stale,
  elsewhere,
  form = "card",
  even,
  onFold,
  onUndo,
  className,
  onKeyDown,
  ref,
  ...rest
}: ApprovalCardProps) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const titleId = useId();
  const light = lightName(useLight(root));
  const locale = useLocale();
  const labels = useWords("mu-approval-card", APPROVAL_CARD_LABELS, given);
  // the person's answer once given; until then the part's own state, read on every render (answered elsewhere, expired)
  const [own, setOwn] = useState<ApprovalCardState | undefined>(defaultState);
  const now = state ?? own ?? (part ? approvalOf(part) : "waiting");
  // one action for both keys: while an answer is out, neither presses again; refused, the card asks again and says so
  // (a save and approve is the same one decision: one out at a time, so a stale revision is never sent twice)
  // what the host answered: "stale" is no yes (the revision moved on; the card asks again on the latest)
  const said = useRef<unknown>(undefined);
  // the "don't ask again" box: only with a yes, and only for a step that can be undone
  const [kept, setKept] = useState(false);
  const offers = remember != null && undoable;
  const yesWith: ApprovalYes | undefined = offers ? { remember: kept } : undefined;
  const answer = useAction(
    (to: "approved" | "declined" | "saved", next?: Record<string, unknown>) =>
      new Promise<void>((resolve, reject) => {
        settle(
          () =>
            to === "approved"
              ? onApprove?.(yesWith)
              : to === "saved"
                ? onSaveAndApprove?.(next ?? {}, revision, yesWith)
                : onSendBack?.(),
          (value) => {
            said.current = value;
            resolve();
          },
          reject,
        );
      }),
    { onError: onActionError, words: labels, root },
  );
  const busy = answer.busy || away;
  const takeBack = useAction(onUndo, { onError: onActionError, words: labels, root });
  // the key pressed leaves with the parts it stood among: focus that was on the card goes on to Undo (or, with no Undo,
  // to the line that says what was answered), and Undo's goes back to the ask, unless the host has moved it (to the
  // composer, after Send back)
  const undoKey = useRef<HTMLButtonElement>(null);
  const openKey = useRef<HTMLButtonElement>(null);
  const pair = useRef<HTMLDivElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const held = useRef(false);
  const hold = () => {
    held.current = !!root.current?.contains(root.current.ownerDocument.activeElement);
  };
  useEffect(() => {
    if (!held.current) return;
    held.current = false;
    const doc = root.current?.ownerDocument;
    const at = doc?.activeElement;
    if (at && at !== doc.body && !root.current?.contains(at)) return;
    focusBy(
      now === "waiting"
        ? (card.current ?? pair.current?.querySelector("button:last-of-type"))
        : (undoKey.current ?? root.current),
    );
  }, [now]);
  const undo = async () => {
    hold();
    if (await takeBack.run()) set("waiting");
  };
  const set = (s: ApprovalCardState) => {
    if (state === undefined) setOwn(s);
    onStateChange?.(s);
  };
  const question = title ?? (part ? spoken(toolName(part)) : null);
  const approve = async () => {
    if (disabled || busy || !freshPress(root.current)) return;
    hold();
    if ((await answer.run("approved")) && said.current !== "stale") set("approved");
  };
  const sendBack = async () => {
    if (busy || !freshPress(root.current)) return;
    hold();
    if ((await answer.run("declined")) && said.current !== "stale") {
      setEdit(null);
      setKept(false);
      set("declined");
    }
  };

  // Keep only what the person changed: words typed in a field, or a fix taken on its row. Untouched values follow the
  // latest record after a stale answer. `open`: the fields are out.
  const names = Object.keys(args ?? {});
  const kindOf = (k: string) => kinds?.[k];
  const nameOf = (k: string) => spokenAs?.[k] ?? spoken(k);
  const wrong = approvalMisfits(args, kinds);
  const mayEdit =
    onSaveAndApprove && !disabled ? (editable ?? (wrong.length ? wrong : names)).filter((k) => names.includes(k)) : [];
  const [edit, setEdit] = useState<{
    revision: number | undefined;
    text: Record<string, string>;
    open: boolean;
  } | null>(null);
  useEffect(() => {
    if (now !== "waiting") setEdit(null);
    else if (stale) setEdit((e) => (e && e.revision === stale.revision ? { ...e, revision } : e));
  }, [now, stale, revision]);
  const draft =
    edit !== null &&
    mayEdit.length > 0 &&
    (edit.revision === revision || (!!stale && edit.revision === stale.revision)) &&
    now === "waiting"
      ? edit
      : null;
  const editing = !!draft?.open;
  const read = mayEdit
    .filter((k) => editing || draft?.text[k] !== undefined)
    .map((k) => ({ k, r: readArg(draft?.text[k] ?? textOf(args?.[k], labels), kindOf(k), labels) }));
  const bad = read.find((x) => "error" in x.r);
  const next: Record<string, unknown> = { ...args };
  for (const { k, r } of read) if ("value" in r) next[k] = r.value;
  const changed = read.filter(({ k, r }) => "value" in r && !same(next[k], args?.[k])).map((x) => x.k);
  // the approve key is off while a value doesn't fit, whoever could put it right
  const stops = bad?.k ?? approvalMisfits(next, kinds)[0];
  const why = disabled
    ? reason
    : stops === undefined
      ? undefined
      : mayEdit.includes(stops)
        ? fill(labels.fixFirst, { name: inside(nameOf(stops), locale) })
        : fill(labels.cantFix, { name: nameOf(stops), want: want(kindOf(stops) ?? "string", labels) });
  const say = (value: unknown) => {
    const words = sayValue(value, labels);
    return (values && Object.hasOwn(values, words) && values[words]) || words;
  };
  // a value of the wrong kind that reads as the right one: its fix, on its own row
  const fixOf = (k: string) => {
    if (!mayEdit.includes(k) || !wrong.includes(k)) return undefined;
    const r = readArg(textOf(args?.[k], labels), kindOf(k), labels);
    return "value" in r && !same(r.value, args?.[k]) ? r.value : undefined;
  };
  // the one line, until a press on it (or something only the whole card can say) opens the whole card. A value that
  // doesn't fit and reads as the right one is mended on the line itself, one at a time
  const line = form !== "card";
  const inList = form === "row";
  const [opened, setOpened] = useState(false);
  // how many facts the row's line had no room for, as it is drawn
  const [unsaid, setUnsaid] = useState(0);
  const off = wrong.find((k) => !changed.includes(k));
  const mend = off === undefined ? undefined : fixOf(off);
  const short = line && !opened && !stale && !disabled && (stops === undefined || mend !== undefined);
  // the key that mends a value turns into the yes under the same finger: the yes takes no press until that one is over
  // and 600 ms have gone
  const mended = useRef(Number.NEGATIVE_INFINITY);
  const fields = useRef<HTMLDListElement>(null);
  const openEdit = () => {
    setEdit((e) => ({ revision, text: (e?.revision === revision && e?.text) || {}, open: true }));
    // the first field you may change takes focus once it is drawn
    requestAnimationFrame(() => focusBy(fields.current?.querySelector("input")));
  };
  const closeEdit = () => {
    setEdit(null);
    setOpened(false);
    if (inList && !editing) return onFold?.();
    // the one line's words, or the whole card's Edit
    requestAnimationFrame(() => focusBy(openKey.current ?? pair.current?.querySelector("button")));
  };
  const open = (toChange: boolean) => {
    setOpened(true);
    if (toChange && mayEdit.length > 0) openEdit();
    else requestAnimationFrame(() => focusBy(card.current));
    // it is taller than its line: bring the whole of it into the thread, a frame after the focus has landed
    requestAnimationFrame(() => requestAnimationFrame(() => root.current?.scrollIntoView({ block: "nearest" })));
  };
  const take = (k: string, value: unknown, at: Element) => {
    mended.current = performance.now();
    setEdit({ revision, text: { ...draft?.text, [k]: textOf(value, labels) }, open: false });
    announce(at, fill(labels.staleOne, { name: nameOf(k), value: say(value) }));
  };
  const giveBack = (k: string, at: Element) => {
    const { [k]: _gone, ...text } = draft?.text ?? {};
    setEdit(Object.keys(text).length ? { revision, text, open: false } : null);
    announce(at, fill(labels.staleOne, { name: nameOf(k), value: say(args?.[k]) }));
  };
  // what is wrong with a field is said once as it goes wrong, not on every letter
  const badWords = bad && "error" in bad.r ? `${nameOf(bad.k)}. ${bad.r.error}` : "";
  useEffect(() => {
    if (badWords) announce(root.current, badWords);
  }, [badWords]);
  // short of room, the details open with the row that stops the yes in view: only their own box scrolls, never the page
  const view = useRef<HTMLDivElement>(null);
  const blocked = now === "waiting" && !disabled && !editing ? stops : undefined;
  useEffect(() => {
    const box = view.current;
    if (!box || blocked === undefined) return;
    const show = () => {
      const row = box.querySelector("[data-wrong]");
      if (!row) return;
      const at = row.getBoundingClientRect();
      const room = box.getBoundingClientRect();
      const under = at.bottom + ROOM - room.bottom;
      if (under > 0) box.scrollTop += Math.min(under, at.top - room.top);
    };
    show();
    const watch = new ResizeObserver(show);
    watch.observe(box);
    return () => watch.disconnect();
  }, [blocked]);
  // a stale answer keeps the draft: it stays open on the latest revision, with the words you typed
  const saveAndApprove = async () => {
    if (disabled || busy || stops !== undefined) return;
    if (!changed.length) return approve();
    if (!freshPress(root.current)) return;
    hold();
    if (!(await answer.run("saved", next))) return;
    if (said.current === "stale") return;
    setEdit(null);
    set("approved");
  };
  const solid = () => {
    if (performance.now() - mended.current >= MENDED) saveAndApprove();
  };
  // stale: a new revision under you puts focus on the card (where the banner says why) if it was in the card
  const staleAt = stale?.revision;
  // and is said once, as the banner says it
  const staleWords = staleAt == null ? "" : approvalStaleWords(staleAt, labels);
  useEffect(() => {
    if (staleAt == null) return;
    const at = document.activeElement;
    if (!at || at === document.body || root.current?.contains(at)) focusBy(card.current);
    if (staleWords) announce(root.current, staleWords);
  }, [staleAt, staleWords]);
  const staleChanged = stale ? names.filter((k) => stale.args && !same(stale.args[k], args?.[k])) : [];
  const keys = (e: KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || composing(e) || now !== "waiting") return;
    const t = e.target as HTMLElement;
    // Enter held down is one press: what it opened or mended is not its to answer (this comes before the key's click)
    if (e.repeat && e.key === "Enter") {
      e.preventDefault();
      return;
    }
    // in an edit, Escape puts the arguments back first (one layer at a time); Enter in a field is the solid key
    if (editing && e.key === "Escape") {
      e.preventDefault();
      closeEdit();
      return;
    }
    if (editing && e.key === "Enter" && t.closest("input")) {
      e.preventDefault();
      // a step with no undo is held, never sent by Enter
      if (undoable) saveAndApprove();
      return;
    }
    // Escape on the open raw input's head has folded it: that is its layer, not a send back
    if (e.key === "Escape" && t.closest('[data-fold-head][aria-expanded="true"]')) return;
    // opened from its one line, Escape puts the line back; from a list's row, the row
    if (e.key === "Escape" && line && (opened || onFold)) {
      e.preventDefault();
      closeEdit();
      return;
    }
    if (t.closest("button, a, input, textarea, select, [contenteditable]")) {
      if (e.key === "Escape") sendBack();
      return;
    }
    if (e.key === "Escape") sendBack();
    else if (e.key === "Enter" && undoable) {
      e.preventDefault();
      solid();
    }
  };

  const rows: (ApprovalFact & { end?: string })[] = [...facts, ...changeRows(changes, labels)];
  // one argument's row: its field while you edit it; else its value (was → is where it changed), marked with what is
  // wrong and its fix where it doesn't fit
  const argRow = (k: string) => {
    const kind = kindOf(k);
    const at = editing ? read.find((x) => x.k === k) : undefined;
    if (at) {
      const hint =
        kind === "integer"
          ? labels.hintInteger
          : kind === "number"
            ? labels.hintNumber
            : kind === "boolean"
              ? labels.hintBoolean
              : undefined;
      const words = "error" in at.r ? at.r.error : hint;
      return (
        <div key={k} className="mu-approval-card-row" data-field="">
          <dt id={`${titleId}-${k}`} dir="auto">
            {nameOf(k)}
          </dt>
          <dd>
            <Field
              size={32}
              aria-labelledby={`${titleId}-${k}`}
              dir="auto"
              value={draft?.text[k] ?? textOf(args?.[k], labels)}
              readOnly={busy}
              onChange={(e) => {
                // the words now, read before the update runs (a later key may have moved them)
                const typed = e.target.value;
                setEdit((was) => (was ? { ...was, text: { ...was.text, [k]: typed } } : was));
              }}
              inputMode={kind === "integer" ? "numeric" : kind === "number" ? "decimal" : undefined}
              autoComplete="off"
              spellCheck={false}
              {...("error" in at.r ? { error: words } : { hint: words })}
            />
          </dd>
        </div>
      );
    }
    const fix = fixOf(k);
    const fixed = changed.includes(k);
    const off = !fixed && wrong.includes(k);
    const moved = !fixed && !!stale && staleChanged.includes(k);
    const old = moved ? stale?.args?.[k] : args?.[k];
    const quoted = (v: unknown) => (typeof v === "string" && kind !== "string" && kind ? `“${v}”` : say(v));
    return (
      <div key={k} className="mu-approval-card-row" data-wrong={off || undefined}>
        <dt dir="auto">{nameOf(k)}</dt>
        <dd>
          <Value was={fixed || moved ? quoted(old) : undefined} becomes={labels.becomes}>
            {off ? quoted(args?.[k]) : say(next[k])}
          </Value>
          {kind && (off || (fixed && wrong.includes(k))) && (
            <small>
              {off
                ? fill(labels.wrongKind, { got: kindWord(args?.[k], labels), want: want(kind, labels) })
                : fill(labels.fixed, { want: want(kind, labels) })}
            </small>
          )}
        </dd>
        {fix !== undefined && (
          <dd className="mu-approval-card-end">
            <Key
              size={28}
              disabled={busy}
              onClick={(e) => (fixed ? giveBack(k, e.currentTarget) : take(k, fix, e.currentTarget))}
            >
              {fixed ? labels.undo : fill(labels.use, { value: say(fix) })}
            </Key>
          </dd>
        )}
      </div>
    );
  };

  // data-state carries the process words (core/states.md): waiting is asking, approved is done, and sent back or
  // timed out is stopped; data-answer keeps which answer it was
  if (now !== "waiting")
    return (
      <div
        data-mu-system
        data-slot="mu-approval-card"
        data-state={now === "approved" ? "done" : "stopped"}
        data-answer={now}
        data-light={light}
        tabIndex={onUndo && undoable ? undefined : -1}
        {...rest}
        ref={root}
        className={cn("mu-approval-card mu-approval-card-line", className)}
      >
        <Mark mark={now === "approved" ? "done" : now === "declined" ? "denied" : "stopped"} />
        <span className="mu-approval-card-said">
          {elsewhere != null && now !== "expired"
            ? fill(now === "approved" ? labels.approvedIn : labels.declinedIn, { where: elsewhere })
            : labels[now]}
        </span>
        {subject !== "" && <span className="mu-approval-card-what">{subject ?? question}</span>}
        {revision != null && <span className="mu-approval-card-time">{fill(labels.revision, { n: revision })}</span>}
        {time != null && <span className="mu-approval-card-time">{time}</span>}
        {onUndo && undoable && (
          <Key
            ref={undoKey}
            intent="ghost"
            size={28}
            className="mu-approval-card-undo"
            busy={takeBack.busy}
            onClick={undo}
          >
            {labels.undo}
          </Key>
        )}
      </div>
    );

  // the solid key: the step's own verb, held when there is no undo
  const yes = {
    intent: "solid" as const,
    size: 32 as const,
    busy,
    disabled: disabled || stops !== undefined,
    reason: why,
    onClick: solid,
  };
  const verb =
    action ??
    (changed.length > 0
      ? labels.saveAndApprove
      : stale && revision != null
        ? fill(labels.approveRevision, { n: revision })
        : labels.approve);

  // who asks, or the step's own sign, at the start
  const lead = icon ? "sign" : icon === null ? undefined : agent ? "face" : "mark";
  const shows = lead && (
    <span className="mu-approval-card-lead">
      {icon ? (
        <Plate size={32} hue={hue}>
          <Icon icon={icon} size={16} />
        </Plate>
      ) : agent ? (
        <Face agent={agent} size={form === "line" ? 24 : even ? 28 : 36} face={face} />
      ) : (
        <Mark mark="asking" />
      )}
    </span>
  );
  const marks = {
    "data-mu-system": "",
    "data-slot": "mu-approval-card",
    "data-state": "asking",
    "data-form": line ? form : undefined,
    "data-even": (even && form === "row") || undefined,
    "data-lead": lead,
    "data-light": light,
    "data-undoable": undoable ? undefined : "false",
  };
  // the card itself, as a line or whole: what takes focus and hears its keys
  const itself = { ref: card, tabIndex: -1, onKeyDown: keys };
  const yesKey = (more?: { "aria-label"?: string; "aria-keyshortcuts"?: string }) =>
    undoable ? (
      <Key {...yes} {...more}>
        {verb}
      </Key>
    ) : (
      <Key {...yes} {...more} confirm="hold">
        {verb} <span className="mu-approval-card-hold">{labels.hold}</span>
      </Key>
    );

  // an argument the row above has just said waits until there is more to say of it
  const shown = names.filter(
    (k) => editing || !told.includes(k) || wrong.includes(k) || changed.includes(k) || staleChanged.includes(k),
  );
  const opens = approvalOpens({ facts, changes, args, checks, remember, undoable, actions });
  if (short) {
    // what the row's line says: its facts, as many as one line holds, or its one sentence
    const facts = inList
      ? [
          ...rows,
          ...shown
            .filter((k) => !told?.includes(k))
            .map((k) => ({ label: nameOf(k), was: undefined, value: say(next[k]) })),
        ]
      : [];
    let room = FACTS;
    const fit = facts.filter((f, i) => {
      const words = [f.label, f.was, f.value].map((v) => (typeof v === "string" ? v : "")).join(" ");
      room -= (even ? words.replace(WIDE, "ab") : words).length;
      return !i || room >= 0;
    }).length;
    const left = Math.max(facts.length - fit, unsaid);
    const deeper = inList
      ? left > 0 || names.length > 0 || checks.length > 0 || offers || !!actions || (description != null && !!fit)
      : opens;
    const presses = deeper || (inList && !!onFold);
    const when = undoable ? meta : (meta ?? labels.noUndo);
    const wrongWords = off !== undefined && (
      <span className="mu-approval-card-off">
        {fill(labels.cameAs, { value: `“${say(args?.[off])}”`, got: kindWord(args?.[off], labels) })}
      </span>
    );
    // where there is room the facts stand under the thing and the no beside the yes; on a phone both are one line more
    // under the row: the other of the two isn't drawn
    const no = (
      <Key intent="ghost" size={32} disabled={busy} onClick={sendBack} className="mu-approval-card-no">
        {labels.sendBack}
      </Key>
    );
    const line2 = inList && !wrongWords && (fit > 0 || description != null) && (
      <FactsLine
        // other words, or another count of them: measured afresh
        key={`${fit} ${facts.map((f) => `${f.label} ${f.was} ${f.value}`).join()}`}
        facts={facts}
        most={fit}
        labels={labels}
        onHeld={setUnsaid}
      >
        {description}
      </FactsLine>
    );
    // the key has only the verb; to a reader it says the whole ask, unless the title starts with the verb itself
    const thing = [
      typeof question === "string" ? question : undefined,
      typeof amount === "string" ? amount : undefined,
    ];
    const whole =
      thing[0] === undefined
        ? undefined
        : thing[0].toLowerCase().startsWith(verb.toLowerCase())
          ? thing[0]
          : fill(labels.yesTo, { verb: undoable ? verb : `${verb} ${labels.hold}`, title: thing[0] });
    return (
      <div {...marks} {...rest} ref={root} className={cn("mu-approval-card", className)}>
        <Card
          role="group"
          aria-labelledby={titleId}
          aria-describedby={`${titleId}-line ${titleId}-facts`}
          {...itself}
          data-mend={off !== undefined || undefined}
          data-whole={!deeper || undefined}
          className="mu-approval-card-card mu-approval-card-short"
        >
          {/* the words are the way in, where there is more to read: one press, laid under the keys */}
          {presses && (
            <Key
              ref={openKey}
              intent="ghost"
              className="mu-approval-card-open"
              aria-labelledby={`${titleId} ${titleId}-line ${titleId}-facts ${titleId}-more`}
              // opening puts the whole card in this row's place, this key with it: its words say so, not a state
              aria-expanded={deeper ? undefined : true}
              disabled={busy}
              onClick={() => (deeper ? open(false) : onFold?.())}
            >
              {/* named by the words it lies over */}
              {""}
            </Key>
          )}
          {shows}
          <div className="mu-approval-card-ask">
            <div id={titleId} className="mu-approval-card-title">
              {question}
            </div>
            <div id={`${titleId}-line`} className="mu-approval-card-says">
              <p className="mu-approval-card-desc">
                {amount != null && <b className="mu-approval-card-sum">{amount}</b>}
                {wrongWords ||
                  (inList ? when != null && <span>{when}</span> : description != null && <span>{description}</span>)}
                {!inList && deeper && <Icon icon={ChevronDown} size={12} />}
              </p>
              {line2}
            </div>
            {presses && <Unseen id={`${titleId}-more`}>{deeper ? labels.more : labels.fold}</Unseen>}
          </div>
          {amount != null && !wrongWords && <span className="mu-approval-card-amount">{amount}</span>}
          <div ref={pair} className="mu-approval-card-keys">
            {(inList || !deeper) && !wrongWords ? (
              no
            ) : (
              <Key
                intent="ghost"
                size={32}
                disabled={busy}
                onClick={() => open(true)}
                className="mu-approval-card-change"
              >
                {labels.change}
              </Key>
            )}
            {off !== undefined ? (
              <Key intent="solid" size={32} onClick={(e) => take(off, mend, e.currentTarget)}>
                {fill(labels.use, { value: say(mend) })}
              </Key>
            ) : (
              yesKey({ "aria-label": whole && (thing[1] ? `${whole}, ${thing[1]}` : whole) })
            )}
          </div>
          <div id={`${titleId}-facts`} className="mu-approval-card-under">
            {line2}
            {inList && !wrongWords && no}
          </div>
        </Card>
      </div>
    );
  }

  // names in one column, values in the next, two facts side by side where there is room; one under the other where one
  // is wrong, is being edited, is long or says more than its value
  const long = (...parts: ReactNode[]) =>
    parts.reduce<number>((n, v) => n + (typeof v === "string" ? v.length : 0), 0) > LONG;
  const listed =
    editing ||
    wrong.length > 0 ||
    rows.length + shown.length > SHOWN + 2 ||
    rows.some((f) => f.note != null || f.end != null || long(f.was, f.value)) ||
    shown.some((k) => long(say(next[k]), stale && staleChanged.includes(k) ? say(stale.args?.[k]) : undefined));
  // a long list shows its first few and folds the rest, unless one of them wants you
  const lines = [
    ...rows.map((f) => (
      <div key={f.label} className="mu-approval-card-row">
        <dt dir="auto">{f.label}</dt>
        <dd>
          <Value was={f.was} becomes={labels.becomes}>
            {f.value}
          </Value>
          {f.note != null && <small>{f.note}</small>}
        </dd>
        {f.end != null && <dd className="mu-approval-card-end">{f.end}</dd>}
      </div>
    )),
    ...shown.map(argRow),
  ];
  const raw = JSON.stringify(next, null, 2) ?? "";
  const tucked = lines.length > SHOWN + 2 && !editing && wrong.length === 0 && !stale;
  const when = undoable ? meta : (meta ?? labels.noUndo);

  return (
    <div {...marks} {...rest} ref={root} className={cn("mu-approval-card", className)}>
      <Card role="group" aria-labelledby={`${titleId}-by ${titleId}`} {...itself} className="mu-approval-card-card">
        {shows}
        <Unseen id={`${titleId}-by`}>
          {agent ? fill(labels.needsYes, { name: agent.name }) : labels.needsYesAlone}
        </Unseen>
        <div className="mu-approval-card-top">
          <div id={titleId} className="mu-approval-card-title">
            {question}
          </div>
          {amount != null && <span className="mu-approval-card-amount">{amount}</span>}
          {end ??
            (line && (opened || onFold) && (
              <Key
                intent="ghost"
                size={24}
                icon={<Icon icon={ChevronUp} size={14} />}
                label={labels.fold}
                className="mu-approval-card-fold"
                onClick={closeEdit}
              />
            ))}
        </div>
        {/* short of room (a low window's dock), the details scroll between the question and the keys */}
        <ScrollArea className="mu-approval-card-body" label={labels.details} viewRef={view}>
          <div className="mu-approval-card-details">
            {description != null && <p className="mu-approval-card-desc">{description}</p>}
            {stale && (
              <div className="mu-approval-card-stale">
                <Mark mark="asking" />
                <p>
                  <b>{labels.staleTitle}</b>{" "}
                  <span>
                    {sentences(
                      revision != null &&
                        (stale.by
                          ? fill(labels.staleBy, { by: stale.by, n: revision, at: stale.at ?? "" })
                          : fill(labels.staleSaved, { n: revision })),
                      fill(labels.staleAgain, { n: stale.revision }),
                    )}
                  </span>
                </p>
              </div>
            )}
            {lines.length > 0 && (
              <dl
                ref={fields}
                className={cn("mu-approval-card-rows", editing && "mu-approval-card-fields")}
                data-two={!listed || undefined}
                data-editing={editing || undefined}
              >
                {tucked ? lines.slice(0, SHOWN) : lines}
              </dl>
            )}
            {tucked && (
              <Disclosure
                className="mu-approval-card-rest"
                variant="quiet"
                title={plural(lines.length - SHOWN, labels.moreRows, locale)}
              >
                <dl className="mu-approval-card-rows">{lines.slice(SHOWN)}</dl>
              </Disclosure>
            )}
            {checks.length > 0 && (
              <ul className="mu-approval-card-checks">
                {checks.map((c) => (
                  <li key={c}>
                    <Mark mark="done" />
                    {c}
                  </li>
                ))}
              </ul>
            )}
            {offers && (
              <div className="mu-approval-card-remember">
                <Checkbox checked={kept} onCheckedChange={setKept} disabled={busy || disabled}>
                  {remember}
                </Checkbox>
              </div>
            )}
          </div>
        </ScrollArea>
        {/* one line: who and when, or why the yes is off; what is quiet; the no and the yes, last */}
        <div className="mu-approval-card-base">
          <p className="mu-approval-card-who" data-why={why ? "" : undefined}>
            {why ?? (when == null ? null : agent ? [agent.name, " · ", when] : when)}
          </p>
          {names.length > 0 && (
            <Disclosure
              className="mu-approval-card-sends"
              title={agent ? fill(labels.sends, { name: agent.name }) : labels.sendsAlone}
            >
              <div className="mu-approval-card-raw">
                {raw.split("\n").length > RAW ? (
                  <ScrollArea
                    className="mu-approval-card-code"
                    label={agent ? fill(labels.sends, { name: agent.name }) : labels.sendsAlone}
                  >
                    <pre dir="ltr">{raw}</pre>
                  </ScrollArea>
                ) : (
                  <pre dir="ltr">{raw}</pre>
                )}
                {revision != null && <p>{fill(labels.revision, { n: revision })}</p>}
              </div>
            </Disclosure>
          )}
          <div ref={pair} className="mu-approval-card-keys">
            {mayEdit.length > 0 && (
              <Key intent="ghost" size={32} onClick={editing ? closeEdit : openEdit}>
                {editing ? labels.cancelEdit : line ? labels.change : labels.edit}
              </Key>
            )}
            {actions}
            <Key size={32} onClick={sendBack} aria-keyshortcuts="Escape">
              {labels.sendBack}
            </Key>
            {yesKey({ "aria-keyshortcuts": "Enter" })}
          </div>
        </div>
      </Card>
    </div>
  );
}
