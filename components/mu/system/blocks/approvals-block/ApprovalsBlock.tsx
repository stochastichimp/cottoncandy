"use client";
// @mu-release 1.0.0

/* ══ Approvals ═════════════════════════════════════════════
   What waits on you, acted on from the list: the Tasks page's first
   section, alone or filtered to it. Its head says "Your turn" with how
   many wait (core section head); then each ask as a 62 core row: the
   agent's face at 36 with its amber mark, the thing in medium ink, one
   quiet line under it that starts with the sum ("£9.90 · Both late"),
   then how long it has waited (tabular ink-3, gone under 600) and one
   raised 28 key at the row's end, on a phone too: Approve, Answer or
   Review. The face says who asks; a reader hears the name.

   Calm, one look, with bulk approve. Approving from the list waits on the host: the key holds its
   width and says "Approving" while it is out, and a refusal is said and
   handed to onActionError. What you just did folds to one line above the
   asks ("You approved Deploy the pricing page · 14:30", a 14 done mark)
   with Undo, for as long as the host keeps it.

   With `onApprove` several go together: each ask that can takes a box
   before its face, and once one is picked the head ends in Clear and
   "Approve 3" (solid), so no row moves. Where every ask can go, two or
   more, one more box over the list picks them all and says how many are
   picked; where some can't, it would leave them out, so there is none, and
   asks that come in later never bring it (an open list doesn't jump). An ask that
   deletes, pays or sends (`weighty`) never gets a box and never approves
   from the list: its key is Review. In a narrow list (under 600) the
   boxes come only once Pick, at the head's end, is pressed (Cancel then),
   so the faces and an open ask stand on the list's own edge.

   An ask that brings its `card` opens in place: Review (or Answer), or a
   press on its words (a small chevron says so), makes the row
   the approval card's own (`form="row"`), as tall as it was: its facts on
   the line, the no and the yes at its end, so you say yes to what you have
   read without leaving the list. A press on its words opens the rest. One
   is open at a time; Escape, or the words again, folds it back into its
   row, the focus on the key that opened it. One with nothing more to read
   stands as that row from the start.

   On one clock (`clock`, with `until` on the asks): the soonest to run out
   stands first, and each ask has a line from now to the moment it does, all
   on one scale (now, its middle, its end over the list), with the time left
   beside its key. One line under the head says what happens to the first
   with no answer (`ifNoAnswer`). In its last half hour it is amber, the
   one light in the list. One whose time is up says how it ended, with no
   key. In a narrow list the time left starts the quiet line and its line
   runs under it, so no row grows. Left out, nothing changes.

   The region: `empty` (or nothing to show) says nothing waits on you,
   `loading` stands four bones, a failed load (`loadFailed`) says so with
   its code and Try again; the rest show the asks. System words never
   cut; an ask's title and the agent's line may.

   Each face is the entity row's flat one; `face` puts yours in its place.

   Parts: core-section-head, core-row, core-key, core-checkbox, core-orb,
   core-marks, core-skeleton, empty-view, entity-row, mu-approval-card. */

import "../../core/tokens.css";
import "./approvals-block.css";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { settle, thenable, useAction } from "../../core/action";
import { announce } from "../../core/announcer/Announcer";
import { Checkbox } from "../../core/checkbox/Checkbox";
import { useValue } from "../../core/float";
import { formatDuration } from "../../core/format";
import { Icon } from "../../core/icon/Icon";
import { CheckCheck, ChevronDown, CloudOff } from "../../core/icon/icons";
import { focusBy } from "../../core/input";
import { Key } from "../../core/key/Key";
import { fill, useWords } from "../../core/language";
import { useLocale } from "../../core/locale";
import { Mark } from "../../core/marks/Marks";
import { useLatest } from "../../core/motion";
import { Orb, type OrbTint } from "../../core/orb/Orb";
import { Row } from "../../core/row/Row";
import { SectionHead } from "../../core/section-head/SectionHead";
import { Bone, Skeleton } from "../../core/skeleton/Skeleton";
import type { Region } from "../../core/states";
import { Unseen } from "../../core/unseen";
import { EmptyView } from "../../empty-view/EmptyView";
import { AgentFace, type AgentFaceProps, type AgentFaceSlot, type AgentTint } from "../../entity-row/AgentFace";
import {
  ApprovalCard,
  type ApprovalCardProps,
  approvalOnlyOpen,
  approvalOpens,
} from "../../mu-approval-card/ApprovalCard";

/** Where the list is: the six words every block shares (core/states.ts Region). */
export type ApprovalsBlockRegion = Region;

/** The agent that asks: its face by default, in its `bot` colour, or its orb when given a tint and no `bot`. */
export type ApprovalsAgent = {
  /** Its id: your app opens its chat by it. */
  id?: string;
  name: string;
  initial?: string;
  bot?: AgentTint;
  tint?: OrbTint;
};

/** What an ask's key does: approve it from the list, or open it to answer or review. */
export type ApprovalsAct = "approve" | "answer" | "review";

/** What becomes of an ask nobody answers in time. */
export type ApprovalsNoAnswer = "declined" | "goes" | "waits";

/** One ask that waits on you. */
export type ApprovalsAsk = {
  id: string;
  /** What it asks, only the thing ("Pricing page"): the key has the verb. */
  title: string;
  agent: ApprovalsAgent;
  /** The one quiet line under it ("1 change"); left out, its card's description. */
  detail?: ReactNode;
  /** What it costs or moves ("£9.90"), first on that line; left out, its card's. */
  amount?: ReactNode;
  /** How long it has waited ("12m"); hidden under 600. */
  when?: ReactNode;
  /** With `clock`: when its time runs out, and what happens then with no answer: it is declined, it goes ahead, or it
   *  waits for you all the same. */
  until?: Date | number;
  ifNoAnswer?: ApprovalsNoAnswer;
  /** Its key; `approve` by default. */
  act?: ApprovalsAct;
  /** It deletes, pays or sends: never picked with others, never approved from the list (its key is Review). */
  weighty?: "delete" | "pay" | "send";
  /** Already on its way (pressed in the chat, or by the bar): its key waits as if pressed here. */
  busy?: boolean;
  /** The whole ask: its Review or Answer key opens it here, in its row's place. The title, the agent and how long it
   *  has waited come from the ask unless the card says otherwise. */
  card?: Omit<ApprovalCardProps, "end">;
};

/** What you just did, folded to one line with Undo. */
export type ApprovalsAnswered = {
  id: string;
  /** The ask's title (user data). */
  title: string;
  how: "approved" | "answered" | "declined";
  /** When ("14:30"). */
  at?: ReactNode;
};

/** Its words. A pack gives them as "approvals-block". */
export type ApprovalsBlockLabels = {
  title?: string;
  approve?: string;
  answer?: string;
  review?: string;
  /** Folds an open ask back into its row. */
  fold?: string;
  approving?: string;
  approveN?: string;
  picked?: string;
  pickAll?: string;
  pickAllName?: string;
  pickOne?: string;
  clear?: string;
  /** In a narrow list: shows the boxes, and hides them again. */
  pick?: string;
  cancel?: string;
  /** The press on an ask's words that opens its card, said to a reader. */
  more?: string;
  /** No longer shown (25 Dec): the name stays, so a `labels` object that gives it still fits. */
  oneAtATime?: string;
  approved?: string;
  answered?: string;
  declined?: string;
  undo?: string;
  empty?: string;
  emptyHint?: string;
  loading?: string;
  loaded?: string;
  loadFailed?: string;
  loadFailedHint?: string;
  retry?: string;
  /** With `clock`: the scale's start. */
  now?: string;
  /** The first ask, {title}, and what happens to it with no answer in {time}; `due` where the ask doesn't say, `past`
   *  once its time is up. */
  noAnswer?: Partial<Record<ApprovalsNoAnswer | "due" | "past", string>>;
  /** With more than half an hour, {time}, to the first. */
  calm?: string;
  /** The time an ask has left, {time}, and how one ended whose time is up. */
  left?: string;
  over?: Partial<Record<ApprovalsNoAnswer, string>>;
};

/** Its English, and the language pack's keys for "approvals-block". */
export const APPROVALS_BLOCK_LABELS: Required<Omit<ApprovalsBlockLabels, "oneAtATime" | "noAnswer" | "over">> & {
  noAnswer: Record<ApprovalsNoAnswer | "due" | "past", string>;
  over: Record<ApprovalsNoAnswer, string>;
} = {
  title: "Your turn",
  approve: "Approve",
  answer: "Answer",
  review: "Review",
  fold: "Close {title}",
  approving: "Approving",
  approveN: "Approve {n}",
  picked: "{n} picked",
  pickAll: "Pick all",
  pickAllName: "Pick every ask that can go together",
  pickOne: "Pick: {title}",
  clear: "Clear",
  pick: "Pick",
  cancel: "Cancel",
  more: "Open {title}",
  approved: "You approved {title}",
  answered: "You answered {title}",
  declined: "You declined {title}",
  undo: "Undo",
  empty: "Nothing waits on you",
  emptyHint: "When an agent asks before a step, it shows here first.",
  loading: "Loading what needs you",
  loaded: "What needs you loaded",
  loadFailed: "Couldn't load what needs you",
  loadFailedHint: "Your agents keep waiting. Nothing was answered.",
  retry: "Try again",
  now: "Now",
  noAnswer: {
    declined: "First: {title}. With no answer in {time}, it’s declined.",
    goes: "First: {title}. With no answer in {time}, it goes ahead.",
    waits: "First: {title}. It’s due in {time}, and waits for you after that.",
    due: "First: {title}. It’s due in {time}.",
    past: "First: {title}. It was due, and still waits for you.",
  },
  calm: "You have {time} for the first one.",
  left: "{time} left",
  over: { declined: "Declined, no answer", goes: "Went ahead", waits: "Due now" },
};

type Words = typeof APPROVALS_BLOCK_LABELS;

export type ApprovalsBlockProps = Omit<ComponentProps<"section">, "children"> & {
  /** Where the list is; `asking` by default. Empty and loading draw their views; the rest show the asks. */
  region?: ApprovalsBlockRegion;
  /** The list didn't load: the empty view says so, with Try again. */
  loadFailed?: boolean;
  /** The failed load's code ("tasks/503/unavailable"), in code ink under its words. */
  loadCode?: string;
  onRetry?: () => unknown;
  /** The asks, in the host's order. */
  asks?: readonly ApprovalsAsk[];
  /** An ask's key was pressed: approve it (a thenable holds the key at "Approving"), or open it. */
  onAct?: (ask: ApprovalsAsk) => unknown;
  /** What else waits on a person, under the same head and over the asks: how many, and their rows (a run that failed,
   *  with its Try again). */
  also?: { count: number; rows: ReactNode };
  /** What you just did, each on one line above the asks. */
  answered?: readonly ApprovalsAnswered[];
  onUndo?: (answered: ApprovalsAnswered) => unknown;
  /** Several approved together: the asks that can take a box, and the head ends in "Approve {n}". */
  onApprove?: (ids: string[]) => unknown;
  /** The picked asks' ids, held by you or by the block. */
  picked?: readonly string[];
  defaultPicked?: readonly string[];
  onPickedChange?: (ids: readonly string[]) => void;
  /** The ask open in place (one that brings its `card`), held by you or by the block; null for none. */
  open?: string | null;
  defaultOpen?: string | null;
  onOpenChange?: (id: string | null) => void;
  /** With a page of yours beside the list: the ask shown there, or null for none. Its row takes the current wash, and a
   *  press on any ask's words, Review or Answer calls onOpenChange and opens nothing in the list. */
  current?: string | null;
  /** The asks on one clock, the soonest to run out first: true follows the time, a date holds it there. Each ask's
   *  `until` places it; one with none stands last. */
  clock?: boolean | Date | number;
  /** The agents' faces drawn your way, in the rows and an ask's card: `(face) => <Bot {...face} />`. Left out, the flat
   *  one. */
  face?: AgentFaceSlot;
  /** Faces of 28, 12 in, and every line's words on one edge: over a tasks-block that is `even` too, one list. */
  even?: boolean;
  labels?: ApprovalsBlockLabels;
  /** Filled by the version that moves: the asks on their way out, still drawn, and what is drawn over the list. */
  moment?: { leaving: readonly ApprovalsAsk[]; over: ReactNode };
  /** A refused approve, undo or retry is handed back here; never rethrown. */
  onActionError?: (error: unknown) => unknown;
};

/* its yes is given only where it can be read: it pays, sends or deletes, or its card holds the yes */
const onlyOpen = (a: ApprovalsAsk) => !!a.weighty || (!!a.card && approvalOnlyOpen(a.card));
/* a yes given to several at once: never one of those, nor one that wants an answer or a look */
const goesWithOthers = (a: ApprovalsAsk) => !onlyOpen(a) && (a.act ?? "approve") === "approve";
const NONE: readonly never[] = [];
/* what an ask's key does */
const actOf = (a: ApprovalsAsk): ApprovalsAct => {
  const act = a.act ?? (a.card ? "review" : "approve");
  return a.weighty || (act === "approve" && onlyOpen(a)) ? "review" : act;
};

/* the clock: the scale is the first of these that holds every ask, in seconds (1, 4 and 8 hours, 1 and 3 days, a week) */
const SCALES = [1, 4, 8, 24, 72, 168].map((h) => h * 3600);
const SOON = 30 * 60; // the last half hour is the urgent one
const SAY = [10 * 60, 2 * 60]; // and it is said again at 10 and at 2 minutes

/** The time now, ms: the host's, or the page's own, read each half minute and as the next ask's time runs out. None
 *  until the page is up, so what the server drew is what the page draws first. `look` reads it again: a press goes by
 *  the time it is made at, never by the last reading. */
function useClock(clock: boolean | Date | number | undefined, asks: readonly ApprovalsAsk[]) {
  const own = clock === true;
  const [now, setNow] = useState<number | null>(null);
  const next = Math.min(...asks.flatMap((a) => (a.until === undefined || +a.until <= (now ?? 0) ? [] : +a.until)));
  useEffect(() => {
    if (!own) return;
    const read = () => setNow(Date.now());
    if (now === null) read();
    const at = setTimeout(read, Math.min(30_000, Math.max(0, next - Date.now()) + 4));
    return () => clearTimeout(at);
  }, [own, now, next]);
  const at = own ? now : clock === undefined || clock === false ? null : +clock;
  const look = () => {
    if (!own) return at;
    const time = Date.now();
    setNow(time);
    return time;
  };
  return [at, look] as const;
}

/* how wide a time's words are, near enough to find the widest: a letter past Latin is as wide as two */
const wide = (t: string) => [...t].reduce((n, c) => n + (c > "\u2e80" ? 2 : 1), 0);

/** An ask's place on the clock: the line from now to where its time runs out. */
function Until({ at, lit }: { at: number; lit: boolean }) {
  return (
    <span
      aria-hidden="true"
      data-lit={lit || undefined}
      className="mu-approvals-block-until"
      style={{ "--mu-approvals-block-at": at } as CSSProperties}
    >
      <i />
    </span>
  );
}

/* a word with the title in medium ink where {title} stands */
function titled(word: string, title: string) {
  const at = word.indexOf("{title}");
  if (at < 0) return word;
  return (
    <>
      {word.slice(0, at)}
      <b className="mu-approvals-block-what">{title}</b>
      {word.slice(at + 7)}
    </>
  );
}

type FaceProps = {
  agent: ApprovalsAgent;
  size: Exclude<AgentFaceProps["size"], 16 | 24>;
  over?: boolean;
  face: AgentFaceSlot;
};
function Face({ agent, size, over, face }: FaceProps) {
  const initial = agent.initial ?? [...agent.name][0];
  const mark = over ? undefined : "asking";
  return agent.bot || !agent.tint ? (
    face({ size, tint: agent.bot, initial, mark })
  ) : (
    <Orb size={size} tint={agent.tint} mark={mark}>
      {initial}
    </Orb>
  );
}

function AskKey({
  ask,
  busy,
  words,
  onAct,
  onActionError,
}: {
  ask: ApprovalsAsk;
  busy: boolean;
  words: Words;
  onAct?: (ask: ApprovalsAsk) => unknown;
  onActionError?: (error: unknown) => unknown;
}) {
  const act = actOf(ask);
  const a = useAction(() => onAct?.(ask), { onError: onActionError });
  return (
    <Key
      intent="raised"
      size={28}
      className="mu-approvals-block-act"
      busy={a.busy || busy}
      busyLabel={act === "approve" ? words.approving : undefined}
      onClick={() => a.run()}
    >
      {words[act]}
    </Key>
  );
}

function Answered({
  item,
  words,
  onUndo,
  onActionError,
}: {
  item: ApprovalsAnswered;
  words: Words;
  onUndo?: (answered: ApprovalsAnswered) => unknown;
  onActionError?: (error: unknown) => unknown;
}) {
  const undo = useAction(() => onUndo?.(item), { onError: onActionError });
  return (
    <div className="mu-approvals-block-answered" data-how={item.how} data-answered={item.id}>
      <span className="mu-approvals-block-mark">
        <Mark mark={item.how === "declined" ? "denied" : "done"} />
      </span>
      <span className="mu-approvals-block-said">
        {titled(words[item.how], item.title)}
        {item.at != null && <> · {item.at}</>}
      </span>
      {onUndo && (
        <Key intent="ghost" size={24} busy={undo.busy} onClick={() => undo.run()}>
          {words.undo}
        </Key>
      )}
    </div>
  );
}

/** What waits on you, acted on from the list. */
export function ApprovalsBlock({
  region = "asking",
  loadFailed,
  loadCode,
  onRetry,
  asks: given = NONE,
  onAct,
  answered = NONE,
  also,
  onUndo,
  onApprove,
  picked,
  defaultPicked = NONE,
  onPickedChange,
  open,
  defaultOpen = null,
  onOpenChange,
  current,
  clock,
  face = AgentFace,
  even,
  labels,
  moment,
  onActionError,
  className,
  ref,
  ...rest
}: ApprovalsBlockProps) {
  const words = useWords("approvals-block", APPROVALS_BLOCK_LABELS, labels);
  const loc = useLocale();
  // on the clock: how long each ask has, in seconds, and the soonest first
  const [now, look] = useClock(clock, given);
  const has = (a: ApprovalsAsk, at = now) => (at === null || a.until === undefined ? null : (+a.until - at) / 1000);
  const ended = (a: ApprovalsAsk, at = now) =>
    a.ifNoAnswer !== undefined && a.ifNoAnswer !== "waits" && (has(a, at) ?? 1) <= 0;
  const asks = clock ? [...given].sort((a, b) => +(a.until ?? Infinity) - +(b.until ?? Infinity)) : given;
  const timed = asks.filter((a) => has(a) !== null);
  const first = timed.find((a) => !ended(a));
  const least = first ? Math.max(0, has(first) ?? 0) : Infinity;
  const most = Math.max(0, ...timed.map((a) => has(a) ?? 0));
  const scale = SCALES.find((s) => s >= most) ?? most;
  /** the time in whole minutes, one at least */
  const time = (s: number, style?: "long") => formatDuration(Math.max(1, Math.round(s / 60)) * 60, style, loc);
  /** an ask's time as its row says it; the widest of them keeps the column's room in every row */
  const say = (a: ApprovalsAsk) => ((has(a) ?? 0) > 0 ? time(has(a) ?? 0) : words.over.waits);
  const widest = timed
    .filter((a) => !ended(a))
    .map(say)
    .reduce((w, t) => (wide(t) > wide(w) ? t : w), "");
  const told =
    first &&
    (least > SOON
      ? fill(words.calm, { time: time(least, "long") })
      : least > 0
        ? fill(words.noAnswer[first.ifNoAnswer ?? "due"], { time: time(least, "long") })
        : words.noAnswer.past);
  const [held, setHeld] = useValue<readonly string[]>(picked, defaultPicked, onPickedChange);
  // on their way from here: each alone (its key, its card), and the ones that went together
  const [alone, setAlone] = useState<readonly string[]>(NONE);
  const [sent, setSent] = useState<readonly string[]>(NONE);
  // the ones with a box, and of them the ones a yes to several takes: one that is on its way already keeps its box, off
  const boxed: readonly ApprovalsAsk[] = onApprove ? asks.filter((a) => goesWithOthers(a) && !ended(a)) : NONE;
  const can = boxed.filter((a) => sent.includes(a.id) || !(a.busy || alone.includes(a.id)));
  const chosen = held.filter((id) => can.some((a) => a.id === id));
  const n = chosen.length;
  // one box for them all stands over the list only where it takes them all, two or more; asks that come in later
  // never bring it, so an open list doesn't jump
  const all = boxed.length > 1 && boxed.length === asks.length && !also?.count;
  const [atFirst, setAtFirst] = useState<boolean | null>(asks.length ? all : null);
  if (asks.length ? atFirst === null : atFirst !== null) setAtFirst(asks.length ? all : null);
  const every = all && atFirst;
  const [opened, setOpened] = useValue<string | null>(open, defaultOpen, onOpenChange);
  const list = useRef<HTMLUListElement>(null);
  // a narrow list keeps its boxes away until Pick is pressed (a wide one always has room for them)
  const [picks, setPicks] = useState(false);
  if (picks && !boxed.length) setPicks(false); // nothing left to pick: no Cancel either
  const picking = picks || n > 0;
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  // the first ask's time is said as it comes to 10 minutes, and to 2, not each minute
  const near = SAY.filter((s) => least <= s).length;
  const saidAt = useRef(near);
  const about = first && told ? fill(told, { title: first.title }) : "";
  useEffect(() => {
    if (near > saidAt.current && about) announce(root.current, about);
    saidAt.current = near;
  }, [near, about]);
  const showPicks = (on: boolean) => {
    setPicks(on);
    requestAnimationFrame(() =>
      focusBy(root.current?.querySelector(on ? "[role=checkbox]" : ".mu-approvals-block-pick")),
    );
  };
  // a move by the keys lands where it went: the card as it opens, the row's own key as it folds
  const beside = current !== undefined;
  const move = (id: string, to: string | null) => {
    setOpened(to);
    if (beside) return;
    requestAnimationFrame(() => {
      const at = list.current?.querySelector(`[data-ask="${CSS.escape(id)}"]`);
      focusBy(at?.querySelector(to === null ? ".mu-approvals-block-act" : "[role=group]"));
    });
  };
  const heldNow = useLatest(held);
  const together = useAction(
    () => {
      setSent(chosen);
      return onApprove?.(chosen);
    },
    { onError: onActionError },
  );
  // one ask's own answer: nothing goes once its time is up (the row says how it ended instead), and while it is out it
  // doesn't go with the picked ones too
  const one =
    <A extends unknown[]>(ask: ApprovalsAsk, run: ((...args: A) => unknown) | undefined) =>
    (...args: A) => {
      if (ended(ask, look())) return "stale";
      const out = run?.(...args);
      if (!thenable(out)) return out;
      setAlone((ids) => [...ids, ask.id]);
      const back = () => setAlone((ids) => ids.filter((id) => id !== ask.id));
      settle(() => out, back, back);
      return out;
    };

  const faceSize = even ? 28 : 36;
  // the bones while it loads: one Skeleton stays mounted, so its wait, its hold and its "loaded" word all run
  const bones = (
    <div className="mu-approvals-block-bones">
      {[62, 56, 50, 44].map((w) => (
        <div key={w} className="mu-approvals-block-bone">
          <Bone kind="circle" width={faceSize} height={faceSize} />
          <div className="mu-approvals-block-bone-lines">
            <Bone kind="line" width={`${w}%`} />
            <Bone kind="line-sm" width={`${w + 18}%`} />
          </div>
          <Bone kind="key" width={80} height={28} />
        </div>
      ))}
    </div>
  );
  let body: ReactNode;
  if (loadFailed)
    body = (
      <div className="mu-approvals-block-fill">
        <EmptyView
          icon={<Icon icon={CloudOff} size={20} />}
          tone="fail"
          title={words.loadFailed}
          hint={words.loadFailedHint}
          code={loadCode}
          action={onRetry ? { label: words.retry, onAction: onRetry } : undefined}
          onActionError={onActionError}
        />
      </div>
    );
  else if (region === "loading") body = null;
  else if (region === "empty" || (!asks.length && !answered.length && !also?.count))
    body = (
      <div className="mu-approvals-block-fill">
        <EmptyView icon={<Icon icon={CheckCheck} size={20} />} title={words.empty} hint={words.emptyHint} />
      </div>
    );
  else
    body = (
      <>
        <SectionHead
          name={words.title}
          count={asks.filter((a) => !ended(a)).length + (also?.count ?? 0)}
          level={2}
          end={
            n > 0 ? (
              <span className="mu-approvals-block-keys">
                <Key intent="ghost" size={28} onClick={() => setHeld([])}>
                  {words.clear}
                </Key>
                <Key
                  intent="solid"
                  size={28}
                  busy={together.busy}
                  busyLabel={words.approving}
                  onClick={() => {
                    // what goes is what stands picked: where one has just run out, the key says the rest first
                    const at = look();
                    if (can.some((a) => chosen.includes(a.id) && ended(a, at))) return;
                    together.run().then((ok) => {
                      setSent(NONE);
                      // one picked meanwhile stays picked
                      if (ok) setHeld(heldNow.current.filter((id) => !chosen.includes(id)));
                    });
                  }}
                >
                  {words.approveN.replace("{n}", String(n))}
                </Key>
              </span>
            ) : (
              (picks || boxed.length > 1) && (
                <Key intent="ghost" size={24} className="mu-approvals-block-pick" onClick={() => showPicks(!picks)}>
                  {picks ? words.cancel : words.pick}
                </Key>
              )
            )
          }
        />
        {every && (
          <div className="mu-approvals-block-bar">
            <Checkbox
              checked={n > 0 && n === can.length}
              disabled={!can.length}
              indeterminate={n > 0 && n < can.length}
              aria-label={words.pickAllName}
              onCheckedChange={(on) => setHeld(on ? can.map((a) => a.id) : [])}
            />
            <span className="mu-approvals-block-n">{n ? words.picked.replace("{n}", String(n)) : words.pickAll}</span>
          </div>
        )}
        {!!also?.count && <div className="mu-approvals-block-also">{also.rows}</div>}
        {answered.map((item) => (
          <Answered key={item.id} item={item} words={words} onUndo={onUndo} onActionError={onActionError} />
        ))}
        {first && told && <p className="mu-approvals-block-first">{titled(told, first.title)}</p>}
        {timed.length > 0 && (
          <div className="mu-approvals-block-scale" aria-hidden="true">
            <span>
              {[words.now, formatDuration(scale / 2, "narrow", loc), formatDuration(scale, "narrow", loc)].map((w) => (
                <span key={w}>{w}</span>
              ))}
            </span>
            <span className="mu-approvals-block-time" data-room={widest} />
          </div>
        )}
        <ul ref={list} className="mu-approvals-block-list">
          {[...asks, ...(moment?.leaving ?? NONE)].map((ask, i) => {
            const amount = ask.amount ?? ask.card?.amount;
            const detail = ask.detail ?? ask.card?.description;
            // with nothing more to read it never opens: it is the card's own row from the start, the no beside the yes
            // (one with a box has no room for the no: opening it brings that)
            const s = has(ask);
            const gone = ended(ask);
            const out = i >= asks.length;
            const lit = out
              ? i === asks.length && s !== null && s <= Math.min(SOON, least)
              : ask === first && least <= SOON;
            const left = s === null || gone ? null : s > 0 ? fill(words.left, { time: time(s) }) : words.over.waits;
            const whole = !!ask.card && !approvalOpens(ask.card) && !clock && !(onApprove && goesWithOthers(ask));
            return (
              <li
                key={ask.id}
                data-ask={ask.id}
                data-current={current === ask.id || undefined}
                data-leaving={out || undefined}
                inert={out || undefined}
              >
                {ask.card && !beside && !gone && (whole || opened === ask.id) ? (
                  <ApprovalCard
                    approvalId={ask.id}
                    title={ask.title}
                    subject={ask.title}
                    agent={ask.agent}
                    face={face}
                    meta={left ?? ask.when}
                    amount={amount}
                    description={detail}
                    onActionError={onActionError}
                    {...ask.card}
                    busy={ask.card.busy || ask.busy || sent.includes(ask.id)}
                    onApprove={ask.card.onApprove && one(ask, ask.card.onApprove)}
                    onSaveAndApprove={ask.card.onSaveAndApprove && one(ask, ask.card.onSaveAndApprove)}
                    onSendBack={ask.card.onSendBack && one(ask, ask.card.onSendBack)}
                    // the row's face stays, whatever sign the card has in a chat
                    icon={undefined}
                    className={cn("mu-approvals-block-open", ask.card.className)}
                    form="row"
                    even={even}
                    onFold={whole ? undefined : () => move(ask.id, null)}
                    labels={{ fold: words.fold.replace("{title}", () => ask.title), ...ask.card.labels }}
                  />
                ) : (
                  <Row
                    size={62}
                    leadSize={faceSize}
                    wrap
                    render={<div />}
                    lead={
                      <span className="mu-approvals-block-lead">
                        {onApprove &&
                          (!boxed.includes(ask) ? (
                            <span className="mu-approvals-block-gap" aria-hidden="true" />
                          ) : (
                            <Checkbox
                              className="mu-approvals-block-tick"
                              checked={chosen.includes(ask.id)}
                              disabled={!can.includes(ask)}
                              aria-label={words.pickOne.replace("{title}", () => ask.title)}
                              onCheckedChange={(on) =>
                                setHeld(on ? [...chosen, ask.id] : chosen.filter((id) => id !== ask.id))
                              }
                            />
                          ))}
                        <Face agent={ask.agent} size={faceSize} over={gone} face={face} />
                      </span>
                    }
                    description={
                      <span className="mu-approvals-block-line">
                        <span className="mu-approvals-block-says">
                          <Unseen>{ask.agent.name} </Unseen>
                          {left && (
                            <>
                              <b className="mu-approvals-block-left" data-lit={lit || undefined}>
                                {left}
                              </b>
                              <span className="mu-approvals-block-left"> · </span>
                            </>
                          )}
                          {amount != null && <b className="mu-approvals-block-sum">{amount}</b>}
                          {amount != null && detail != null && " · "}
                          {detail}
                        </span>
                        {ask.card && !beside && !gone && (
                          <Icon icon={ChevronDown} size={12} className="mu-approvals-block-more" />
                        )}
                        {s !== null && !gone && <Until at={Math.max(0, s) / scale} lit={lit} />}
                      </span>
                    }
                    trail={
                      gone ? (
                        <span className="mu-approvals-block-over">{words.over[ask.ifNoAnswer ?? "declined"]}</span>
                      ) : (
                        <span className="mu-approvals-block-end">
                          {s !== null && (
                            <>
                              <Until at={Math.max(0, s) / scale} lit={lit} />
                              <span
                                className="mu-approvals-block-time"
                                data-lit={lit || undefined}
                                data-room={widest}
                                aria-hidden="true"
                              >
                                {say(ask)}
                              </span>
                            </>
                          )}
                          {s === null && ask.when != null && (
                            <span className="mu-approvals-block-when">{ask.when}</span>
                          )}
                          <AskKey
                            ask={ask}
                            busy={!!ask.busy || sent.includes(ask.id)}
                            words={words}
                            onAct={
                              (beside || ask.card) && actOf(ask) !== "approve"
                                ? () => move(ask.id, ask.id)
                                : // handed on with what its key said, where that isn't what the ask did
                                  one(ask, () =>
                                    onAct?.(actOf(ask) === (ask.act ?? "approve") ? ask : { ...ask, act: actOf(ask) }),
                                  )
                            }
                            onActionError={onActionError}
                          />
                        </span>
                      )
                    }
                  >
                    <span className="mu-approvals-block-line">{ask.title}</span>
                    {(ask.card || beside) && !gone && (
                      <Key
                        intent="ghost"
                        className="mu-approvals-block-way"
                        aria-current={current === ask.id || undefined}
                        aria-label={words.more.replace("{title}", () => ask.title)}
                        onClick={() => move(ask.id, ask.id)}
                      >
                        {/* named by its label: it lies over the words */}
                        {""}
                      </Key>
                    )}
                  </Row>
                )}
              </li>
            );
          })}
        </ul>
        {moment?.over}
      </>
    );

  return (
    <section
      data-slot="approvals-block"
      aria-label={words.title}
      {...rest}
      ref={root}
      data-mu-system=""
      data-even={even || undefined}
      data-ticks={picking || undefined}
      data-region={region}
      data-load-failed={loadFailed || undefined}
      data-picking={boxed.length > 0 || undefined}
      data-boxes={!!onApprove || undefined}
      data-clock={timed.length > 0 || undefined}
      className={cn("mu-approvals-block", className)}
    >
      {/* a failed load is the failure view alone, its alert never born hidden and no "loaded" said for it */}
      {loadFailed ? (
        <div className="mu-approvals-block-content">{body}</div>
      ) : (
        <Skeleton
          className="mu-approvals-block-load"
          ready={region !== "loading"}
          label={words.loading}
          labels={{ loading: words.loading, loaded: words.loaded }}
          shape={bones}
        >
          <div className="mu-approvals-block-content">{body}</div>
        </Skeleton>
      )}
    </section>
  );
}
