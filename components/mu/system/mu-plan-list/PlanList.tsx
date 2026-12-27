"use client";
// @mu-release 1.0.0

/* ══ Plan list ═════════════════════════════════════════════
   An agent's plan as a checklist that keeps itself: done, running, needs
   you, failed and to do, each step one line.

   Calm (the default; board "calm plan-list", 7 Dec): a core card (it is its
   own surface) padded --mu-space-3/3/2 with a quiet head (the plan's name, and
   how far it is), then rows of --mu-row-sm 32: a --mu-icon-md cell for the
   core mark, the step's words in --mu-text-sm, and a note at the end in
   --mu-text-xs. Colour only on the mark that is running (lilac), needs you
   (--mu-ask-mark, its note --mu-ask-ink) or failed (cherry, its note
   --mu-fail-ink); done is a mint tick with its words in ink-3. Only a running
   step's core mark turns.

   One look, calm, in screens and on the site alike.

   Compact progress (opt in, `progress`; the work kit's Tasks list): the docked fold, its head
   carrying the core progress ring for the whole plan, the plan's name 16/22 at 500 and the fraction ("1/3") in
   tabular ink-3 before the chevron; rows 44 tall (one finger), a done step ticked with its words quiet in
   ink-3 (still readable), the running one at 500 with its working mark, waiting, failed and skipped keeping their
   marks and notes. The fraction and the ring read one count, done over every step but the skipped ones. Done, the
   ring closes on its tick; a failed step makes it failed. The head keeps the plan's name while folded. Fold state
   and steps stay the host's (`open`, `onOpenChange`, `steps`), and it stands alone, inside no other surface.

   A long plan in a chat adds `foldDone`: the steps finished so far are one line ("4 steps done") that opens them, so
   the running step is always near the top; rows of 32 under a mouse, 44 to a finger, and the name at 14.

   The steps are the core's plan steps (core-chat-data ChatPlanStep), so a
   plan the model streams as data drops straight in. */

import { type ComponentProps, type ReactNode, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Card } from "../core/card/Card";
import type { ChatPlanStep, ChatStepStatus } from "../core/chat-data";
import { Disclosure } from "../core/disclosure/Disclosure";
import { formatNumber, formatPercent, type Plural, plural } from "../core/format";
import { Icon } from "../core/icon/Icon";
import { ChevronDown } from "../core/icon/icons";
import { Key } from "../core/key/Key";
import { useWords } from "../core/language";
import { lightName, useLight } from "../core/light";
import { useLocale } from "../core/locale";
import { Mark, type MarkName, type RunState } from "../core/marks/Marks";
import { ProgressRing } from "../core/progress/Progress";
import "../core/tokens.css";
import "./plan-list.css";

export type PlanStepStatus = ChatStepStatus;
export type PlanStep = ChatPlanStep & {
  /** The words at the row's end: how far ("31 of 43"), what it waits on, what failed. Left out, the status says. */
  note?: string;
};

export type PlanListLabels = {
  /** The plan's name, when `title` is left out. */
  title?: string;
  /** The quiet head's count: {k} done of {n}. */
  count: string;
  /** The docked head's count, on the title's baseline: {k} done of {n}. */
  progress?: string;
  /** Compact progress: the head's fraction, {k} done of {n} (skipped steps left out of {n}). */
  fraction?: string;
  /** A waiting step's note, left out: it needs you. */
  waiting: string;
  /** A failed step's note, left out. */
  failed: string;
  skipped: string;
  /** The finished steps in one line (`foldDone`): {n} of them. */
  doneSteps?: Plural;
  /** No steps yet. */
  empty: string;
  /** Each mark's words, for a screen reader. */
  status: Record<PlanStepStatus, string>;
};
const LABELS = {
  title: "Plan",
  count: "{k} of {n}",
  progress: "{k} of {n} done",
  fraction: "{k}/{n}",
  waiting: "you",
  failed: "failed",
  skipped: "skipped",
  doneSteps: { one: "{n} step done", other: "{n} steps done" },
  empty: "No plan yet",
  status: {
    done: "Done",
    current: "Working",
    waiting: "Your turn",
    failed: "Failed",
    skipped: "Skipped",
    pending: "To do",
  },
} satisfies PlanListLabels;

export type PlanListProps = Omit<ComponentProps<"div">, "children" | "title"> & {
  /** The plan's name, in the quiet head. */
  title?: string;
  steps?: readonly PlanStep[];
  /** The running step's id, for steps given without a status: before it done, after it to do. */
  current?: string;
  /** A step pressed: open it (its output, its approval). Left out, the rows are words only. */
  onStep?: (step: PlanStep, index: number) => void;
  labels?: Partial<Omit<PlanListLabels, "status">> & { status?: Partial<PlanListLabels["status"]> };
  /** `"core"`: the mark stands 8 from the words and the words start 14 in, the tool call's own inset, so the two
   *  stack on one edge in a reply. The default (`"own"`) keeps this list's 10 and 16. */
  align?: "own" | "core";
  /** `"card"` (the default): its own card with the quiet head. `"bare"`: no card, for a surface that already frames it
   *  (a panel, a dock, another card), so there is never a frame in a frame. `"docked"`: a fold, the head of the
   *  helpers' card (the plan's name 14/20 at 500, "k of n done" on its baseline, the chevron at the end), open while
   *  it runs and folded once every step is done; folded, the head names the running step. */
  form?: "card" | "bare" | "docked";
  /** Opt in: the compact progress fold (the work kit's Tasks list): the docked fold with the whole plan's progress
   *  ring and fraction in its head, rows 44 tall, done steps gone quiet and the running one at 500. Open while
   *  it runs and folded once it is over unless `open` says otherwise. Left out, `form` decides, as before. */
  progress?: boolean;
  /** With `progress`: while it runs, the steps finished so far stand in one line that opens them. */
  foldDone?: boolean;
  /** Docked: open (controlled, with onOpenChange). */
  open?: boolean;
  /** Docked: open at first (uncontrolled); left out, open until every step is done. */
  defaultOpen?: boolean;
  /** Docked: every open and close. */
  onOpenChange?: (open: boolean) => void;
};

const MARK: Record<PlanStepStatus, MarkName> = {
  done: "done",
  current: "running",
  waiting: "asking",
  failed: "failed",
  skipped: "skipped",
  pending: "pending",
};
/** Each step's status: its own, or from where `current` stands. */
export const statusesOf = (steps: readonly PlanStep[], current?: string): PlanStepStatus[] => {
  const at = current === undefined ? -1 : steps.findIndex((s) => s.id === current);
  return steps.map((s, i) => s.status ?? (at < 0 ? "pending" : i < at ? "done" : i === at ? "current" : "pending"));
};

export function PlanList({
  title: named,
  steps = [],
  current,
  onStep,
  labels: given,
  align,
  form = "card",
  progress,
  foldDone,
  open,
  defaultOpen,
  onOpenChange,
  className,
  ref,
  ...rest
}: PlanListProps) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const light = lightName(useLight(root));
  const labels = useWords("mu-plan-list", LABELS, given);
  const title = named ?? labels.title;
  const loc = useLocale();
  const status = statusesOf(steps, current);
  const done = status.filter((s) => s === "done").length;
  // the compact head's one count: done over every step but the skipped ones
  const counted = status.filter((s) => s !== "skipped").length;
  const over = steps.length > 0 && status.every((s) => s === "done" || s === "skipped");
  // the fold's mark: a plan not yet started has none
  const run: RunState | undefined = status.includes("current")
    ? "running"
    : status.includes("waiting")
      ? "asking"
      : status.includes("failed")
        ? "failed"
        : over
          ? "done"
          : undefined;
  // docked: open while it runs, folded once it is over (and again each time it comes to an end)
  const [own, setOwn] = useState(defaultOpen ?? !over);
  const [was, setWas] = useState(over);
  if (was !== over) {
    setWas(over);
    if (over) setOwn(false);
  }
  const shown = open ?? own;
  const flip = (next: boolean) => {
    if (open === undefined) setOwn(next);
    onOpenChange?.(next);
  };
  // the finished steps at the head of a plan still at work: two or more are one line
  const first = status.findIndex((s) => s !== "done");
  const [seen, setSeen] = useState(false);
  const tucked = progress && foldDone && !over && first > 1 ? first : 0;
  const noteOf = (s: PlanStep, st: PlanStepStatus): ReactNode =>
    s.note ??
    (st === "waiting"
      ? (s.hold ?? labels.waiting)
      : st === "failed"
        ? labels.failed
        : st === "skipped"
          ? labels.skipped
          : st === "current" && s.progress !== undefined
            ? formatPercent(s.progress, loc)
            : null);
  const row = (s: PlanStep, i: number) => {
    const st = s.status ?? status[i] ?? "pending";
    // the finished steps' one line: a press opens them, its chevron in the note's place
    const line = i < 0;
    const note = line ? <Icon icon={ChevronDown} size={14} className="mu-plan-list-turn" /> : noteOf(s, st);
    const press = line ? () => setSeen(!seen) : onStep && (() => onStep(s, i));
    const inner = (
      <>
        <span className="mu-plan-list-cell">
          <Mark mark={MARK[st]} label={labels.status[st]} />
        </span>
        <span
          className={cn(
            "mu-plan-list-words",
            progress && st === "done" && "mu-plan-list-done",
            progress && st === "pending" && "mu-plan-list-todo",
          )}
        >
          {s.title}
        </span>
        {note != null && <span className="mu-plan-list-note">{note}</span>}
      </>
    );
    return (
      <li key={s.id} className="mu-plan-list-row" data-status={st} aria-current={st === "current" ? "step" : undefined}>
        {press ? (
          <Key
            intent="ghost"
            size={32}
            className="mu-plan-list-press"
            aria-expanded={line ? seen : undefined}
            onClick={press}
          >
            {inner}
          </Key>
        ) : (
          inner
        )}
      </li>
    );
  };
  const list = (
    <>
      {steps.length === 0 ? (
        <p className="mu-plan-list-empty">{labels.empty}</p>
      ) : (
        <ol className="mu-plan-list-rows">
          {tucked > 0 &&
            row(
              {
                id: "tucked",
                title: plural(tucked, labels.doneSteps ?? LABELS.doneSteps, loc).replace(
                  "{n}",
                  formatNumber(tucked, undefined, loc),
                ),
                status: "done",
              },
              -1,
            )}
          {steps.map((s, i) => (i < tucked && !seen ? null : row(s, i)))}
        </ol>
      )}
    </>
  );
  const head = (
    <div className="mu-plan-list-caps">
      <span>{title}</span>
      {steps.length > 0 && (
        <span className="mu-plan-list-count">
          {labels.count.replace("{k}", String(done)).replace("{n}", String(steps.length))}
        </span>
      )}
    </div>
  );
  const at = status.indexOf("current");
  const folded = form === "docked" && !progress && !shown && at >= 0 ? steps[at]?.title : undefined;
  const fill = (words: string, k: number, n: number) =>
    words.replace("{k}", formatNumber(k, undefined, loc)).replace("{n}", formatNumber(n, undefined, loc));
  const said = fill(labels.progress ?? LABELS.progress ?? "", done, counted);
  return (
    <div
      data-mu-system
      data-slot="mu-plan-list"
      data-light={light}
      data-align={align === "core" ? "core" : undefined}
      data-form={progress ? "progress" : form === "card" ? undefined : form}
      {...rest}
      ref={root}
      className={cn("mu-plan-list", className)}
    >
      {progress ? (
        <Card className="mu-plan-list-dock mu-plan-list-progress" data-tight={foldDone || undefined}>
          <Disclosure
            flush
            title={
              <span className="mu-plan-list-lead">
                {steps.length > 0 && (
                  <ProgressRing
                    size={16}
                    value={done}
                    max={Math.max(counted, 1)}
                    state={status.includes("failed") ? "failed" : "running"}
                    valueText={said}
                    label={title}
                  />
                )}
                <span className="mu-plan-list-name">{title}</span>
              </span>
            }
            time={
              steps.length > 0 ? (
                <span className="mu-plan-list-count">
                  {fill(labels.fraction ?? LABELS.fraction ?? "", done, counted)}
                </span>
              ) : undefined
            }
            empty={steps.length === 0}
            open={shown}
            onOpenChange={flip}
          >
            <div className="mu-plan-list-docked">{list}</div>
          </Disclosure>
        </Card>
      ) : form === "bare" ? (
        <div className="mu-plan-list-bare">
          {head}
          {list}
        </div>
      ) : form === "docked" ? (
        <Card className="mu-plan-list-dock">
          <Disclosure
            flush
            state={run}
            title={folded ?? title}
            time={
              steps.length > 0 ? (
                <span className="mu-plan-list-count">
                  {(labels.progress ?? LABELS.progress ?? "")
                    .replace("{k}", formatNumber(done, undefined, loc))
                    .replace("{n}", formatNumber(steps.length, undefined, loc))}
                </span>
              ) : undefined
            }
            empty={steps.length === 0}
            open={shown}
            onOpenChange={flip}
          >
            <div className="mu-plan-list-docked">{list}</div>
          </Disclosure>
        </Card>
      ) : (
        <Card className="mu-plan-list-card">
          {head}
          {list}
        </Card>
      )}
    </div>
  );
}
