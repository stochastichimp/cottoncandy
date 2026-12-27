// @mu-release 1.0.0

/* ══ cottoncandy core: the chat's data ═════════════════════
   Installed once, at components/mu/system/core/chat-data.ts. The one
   set of shapes a conversation is made of: a thread, its messages,
   each message's parts (words, reasoning, a tool call with its state,
   input and output, an approval request, a file, a source, an error),
   and where a turn stands. Types and a few pure helpers, no markup.

   The shapes are the chat hook's own (a UI message stream, as the AI
   SDK writes it), so a buyer hands a message from their chat hook to a
   part without mapping it; the names are ours. Every conversation part
   reads them: the thread, the composer, the reasoning fold, the tool
   call, the approval card, the plan, the streamed answer, the source
   chips and the message actions (core/chat-data.md, "Who reads it"). */

import type { Connection } from "./states";

/** Who said it. */
export type ChatRole = "user" | "assistant" | "system";

/** Where the chat stands, as a chat hook reports it: a send in flight, words arriving, at rest, or broken. */
export type ChatStatus = "submitted" | "streaming" | "ready" | "error";

/** Where the link to the server stands (core-states' `Connection`): online, connecting, reconnecting, offline or
 * blocked. A send made while it isn't online is held, not lost. */
export type ChatConnection = Connection;

/** Where one turn stands, in the core's run words (core-marks' `RunState`): done, running, asking (it waits on a
 * person) or failed. */
export type ChatRunState = "done" | "running" | "asking" | "failed";

/** A part that arrives over time: `streaming` while its words land, `done` once they stop. */
export type ChatPartState = "streaming" | "done";

/** When something happened: a Date, an ISO string or ms since the epoch. */
export type ChatTime = Date | string | number;

/** Words the model or a person wrote, in markdown. */
export type ChatTextPart = { type: "text"; text: string; state?: ChatPartState };

/** What the model thought on the way, folded by default. */
export type ChatReasoningPart = { type: "reasoning"; text: string; state?: ChatPartState };

/** Where a tool call stands, as the stream says it: its input arriving, ready, waiting on a person, answered, then
 * its output, its error, or a no. */
export type ChatToolState =
  | "input-streaming"
  | "input-available"
  | "approval-requested"
  | "approval-responded"
  | "output-available"
  | "output-error"
  | "output-denied";

/** A tool call in a person's words (the tool call's own states): preparing, running, asking, done, failed, denied. */
export type ChatCallState = "preparing" | "running" | "asking" | "done" | "failed" | "denied";

/** A person's answer to an approval request: its id; once answered, yes or no and the reason they gave. */
export type ChatApproval = { id: string; approved?: boolean; reason?: string };

/** One tool call: `tool-<name>` for a tool the app knows, `dynamic-tool` (with `toolName`) for one it learns late. */
export type ChatToolPart = {
  type: `tool-${string}` | "dynamic-tool";
  toolCallId: string;
  toolName?: string;
  state: ChatToolState;
  input?: unknown;
  output?: unknown;
  errorText?: string;
  approval?: ChatApproval;
};

/** A tool call that waits on a person before it runs: the approval request. */
export type ChatApprovalRequest = ChatToolPart & { state: "approval-requested"; approval: ChatApproval };

/** Where an approval stands, in the approval card's words. */
export type ChatApprovalState = "waiting" | "approved" | "declined" | "expired";

/** A file in a message: what it is, where it is, and its name. */
export type ChatFilePart = { type: "file"; mediaType: string; url: string; filename?: string };

/** A source the answer cites: a page, or a document. */
export type ChatSourcePart =
  | { type: "source-url"; sourceId: string; url: string; title?: string }
  | { type: "source-document"; sourceId: string; mediaType: string; title: string; filename?: string };

/** What broke in a turn, said where it broke: the words, and a code a person can quote. */
export type ChatErrorPart = { type: "error"; errorText: string; code?: string };

/** Where a step of a plan stands (the plan's own words). */
export type ChatStepStatus = "pending" | "current" | "waiting" | "done" | "failed" | "skipped";

/** One step of a plan. Left out, its status follows the plan's current step. */
export type ChatPlanStep = {
  id: string;
  title: string;
  status?: ChatStepStatus;
  /** Why a waiting step waits. */
  hold?: string;
  /** How long it took, in ms. */
  duration?: number;
  /** When it started, in ms since the epoch. */
  startedAt?: number;
  /** How far it is, 0 to 1. */
  progress?: number;
  error?: string;
  /** Which try this is, from 1. */
  attempt?: number;
};

/** A plan the model sends as data: its title, its steps, and the step being worked on. */
export type ChatPlanPart = {
  type: "data-plan";
  id?: string;
  data: { title?: string; steps: ChatPlanStep[]; current?: string };
};

/** What else a stream carries (a step's start, an app's own data): kept in order, drawn by no core part. An app's
 * `data-*` part takes any name, the plan's too (TypeScript can't take one name out of a pattern), so `type ===
 * "data-plan"` leaves `data` unknown: narrow a plan with `isPlan`. */
export type ChatOtherPart = { type: "step-start" } | { type: `data-${string}`; id?: string; data: unknown };

/** One part of a message. */
export type ChatPart =
  | ChatTextPart
  | ChatReasoningPart
  | ChatToolPart
  | ChatFilePart
  | ChatSourcePart
  | ChatErrorPart
  | ChatPlanPart
  | ChatOtherPart;

/** Where one message stands: a person's waits (queued), goes (sending), lands (done) or fails; an answer streams. */
export type ChatMessageStatus = "queued" | "sending" | "streaming" | "done" | "failed";

/** One message: who said it, its parts in order, when, and where it stands. */
export type ChatMessage = {
  id: string;
  role: ChatRole;
  parts: ChatPart[];
  createdAt?: ChatTime;
  status?: ChatMessageStatus;
  /** The app's own: never read by a core part (its `createdAt` aside, read when the message has none). */
  metadata?: unknown;
};

/** A file a person adds before they send: its upload, then its file part. */
export type ChatAttachment = {
  id: string;
  name: string;
  mediaType?: string;
  /** Where it is once uploaded. */
  url?: string;
  /** Its size in bytes. */
  bytes?: number;
  /** 0 to 1, as the upload reports it. */
  progress?: number;
  state?: "uploading" | "done" | "failed";
  error?: string;
};

/** One conversation: its messages, the sends waiting their turn, and where it stands. */
export type ChatThread = {
  id: string;
  title?: string;
  messages: ChatMessage[];
  /** Sends made while the model was busy, oldest first. */
  queue?: ChatMessage[];
  status: ChatStatus;
  /** Why it broke, when `status` is `error`. */
  error?: string;
  updatedAt?: ChatTime;
};

/** A tool call, from any part. */
export const isTool = (p: { type: string }): p is ChatToolPart =>
  p.type === "dynamic-tool" || p.type.startsWith("tool-");

/** A plan the model sent (`data-plan`), its data typed: a string match alone can't tell it from an app's own data. */
export const isPlan = (p: { type: string }): p is ChatPlanPart => p.type === "data-plan";

/** A tool call's name: its `toolName`, else the name in its type. */
export const toolName = (p: ChatToolPart) => p.toolName ?? p.type.replace(/^tool-/, "");

/** A message's words: its text parts, joined by a blank line. */
export const textOf = (parts: readonly ChatPart[]) =>
  parts
    .filter((p): p is ChatTextPart => p.type === "text")
    .map((p) => p.text)
    .join("\n\n");

/** The sources a message cites, in order. */
export const sourcesOf = (parts: readonly ChatPart[]) =>
  parts.filter((p): p is ChatSourcePart => p.type === "source-url" || p.type === "source-document");

/** A tool call's state in a person's words. */
export const callStateOf = (p: ChatToolPart): ChatCallState =>
  p.state === "input-streaming"
    ? "preparing"
    : p.state === "approval-requested"
      ? "asking"
      : p.state === "output-available"
        ? "done"
        : p.state === "output-error"
          ? "failed"
          : p.state === "output-denied" || (p.state === "approval-responded" && !p.approval?.approved)
            ? "denied"
            : "running";

/** An approval's state from its tool call: waiting until answered, then approved or declined. */
export const approvalOf = (p: ChatToolPart): ChatApprovalState =>
  p.state === "approval-requested" ? "waiting" : p.approval?.approved ? "approved" : "declined";

/** Where a turn stands from its parts and the chat's status. Failed on a break, or when the latest word on how it
 * went (an error part, or the last tool call) is a failure: a call that failed and was tried again, and ran, is not.
 * Asking while a call waits on a person. Running while the chat sends or streams. At rest (`ready`): failed when a
 * call was stopped before its input was whole (it never ran); running while a call waits on your client, to run it
 * (its input whole, `onToolCall` then `addToolResult`) or to send a person's answer on (`approval-responded`); else
 * done (words stopped mid-way stand). The parts can't tell a server tool stopped mid-run from one your client holds,
 * so a turn you stopped (`stop()`) says so, `{ stopped: true }`: then a call left unfinished (its input arriving or
 * whole, or an answer not yet sent on) reads failed, and the rest done, whatever the status. With no status, running
 * while anything arrives or waits on your client. Else done. */
export function runStateOf(parts: readonly ChatPart[], status?: ChatStatus, how?: { stopped?: boolean }): ChatRunState {
  // the latest word on how it went: an error part or a tool call
  const last = [...parts].reverse().find((p) => p.type === "error" || isTool(p)) as { type: string; state?: string };
  const has = (...s: ChatToolState[]) => parts.some((p) => isTool(p) && s.includes(p.state));
  const stopped = how?.stopped;
  // a call waiting on your client: to run it, or to send a person's answer on
  const held = has("input-available", "approval-responded");
  if (
    status === "error" ||
    last?.type === "error" ||
    last?.state === "output-error" ||
    ((stopped || status === "ready") && has("input-streaming")) ||
    (stopped && held)
  )
    return "failed";
  if (has("approval-requested")) return "asking";
  if (stopped) return "done";
  // at rest, done unless a call waits on your client; with no status, running while anything arrives (a call's input,
  // words) or waits on your client
  const moving = status
    ? status !== "ready"
    : has("input-streaming") || parts.some((p) => (p as { state?: string }).state === "streaming");
  return moving || held ? "running" : "done";
}

/** When a message was made, in ms since the epoch: its `createdAt`, else its metadata's; undefined when neither. */
export function timeOf(m: Pick<ChatMessage, "createdAt" | "metadata">): number | undefined {
  const t = m.createdAt ?? (m.metadata as { createdAt?: ChatTime } | undefined)?.createdAt;
  if (t === undefined) return undefined;
  const ms = t instanceof Date ? t.getTime() : typeof t === "number" ? t : Date.parse(t);
  return Number.isNaN(ms) ? undefined : ms;
}
