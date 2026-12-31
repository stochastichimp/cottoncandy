"use client";
// @mu-release 1.0.0

/* The job you picked, on the sheet beside the list (on a phone, a page of its own): who does it and where it is, what it has done,
   what it made, and at the foot the one thing it needs from you. Say yes and the ask gives way in its place to its
   line, with Undo, while the steps over it go on; the next job that needs you is offered there, never opened. */

import "../../core/tokens.css";
import "./agent-tasks-app.css";
import { type ReactNode, Suspense, useState } from "react";
import { APPROVALS_BLOCK_LABELS } from "../../blocks/approvals-block/ApprovalsBlock";
import { useAction } from "../../core/action";
import { StatusBadge, type StatusState } from "../../core/badge/Badge";
import { Card } from "../../core/card/Card";
import { Icon } from "../../core/icon/Icon";
import { ArrowRight, X } from "../../core/icon/icons";
import { Key } from "../../core/key/Key";
import { fill, useWords } from "../../core/language";
import { Mark } from "../../core/marks/Marks";
import { Bone } from "../../core/skeleton/Skeleton";
import type { AgentFaceSlot } from "../../entity-row/AgentFace";
import { ApprovalCard } from "../../mu-approval-card/ApprovalCard";
import { PlanList } from "../../mu-plan-list/PlanList";
import { PromptComposer } from "../../mu-prompt-composer/PromptComposer";
import type { AGENT_TASKS_APP_LABELS, AgentTasksAnswered, AgentTasksAsk, AgentTasksTask } from "./AgentTasksApp";

/** Where a job is, as the list's filters name it, or that it could not finish. */
export type JobPlace = "turn" | "running" | "waiting" | "finished" | "failed";
const STATE: Record<JobPlace, StatusState> = {
  turn: "asking",
  running: "running",
  waiting: "neutral",
  finished: "done",
  failed: "failed",
};

export type JobProps = {
  job: AgentTasksTask;
  place: JobPlace;
  /** It is yours to do, not an agent's. */
  mine: boolean;
  /** What it waits on you for, or what you just said. */
  ask?: AgentTasksAsk;
  line?: AgentTasksAnswered;
  /** The next job that needs you. */
  next?: string;
  onNext: () => void;
  /** Nothing else needs you. */
  last: boolean;
  words: typeof AGENT_TASKS_APP_LABELS;
  /** Its face at 36, and the faces in its ask. */
  lead: ReactNode;
  face: AgentFaceSlot;
  onApprove: (id: string) => unknown;
  onAnswer: (id: string, words: string) => unknown;
  onSendBack?: (id: string, words: string) => unknown;
  onUndo?: (id: string) => unknown;
  onTick: (id: string) => unknown;
  onRetry?: (id: string) => unknown;
  onRefused: (error: unknown) => unknown;
};

/** A key that waits for its answer: a second press meanwhile does nothing, and a refusal is said. */
const Act = ({ quiet, children, onRun, onRefused }: ActProps) => {
  const act = useAction(onRun, { onError: onRefused });
  const look = quiet ? ({ intent: "ghost" } as const) : ({ intent: "solid" } as const);
  return (
    <Key {...look} size={32} busy={act.busy} onClick={() => void act.run()}>
      {children}
    </Key>
  );
};
type ActProps = Pick<JobProps, "onRefused"> & { quiet?: boolean; children: string; onRun: () => unknown };

/** A few to pick one of: the one pressed waits for its answer, and until then no other goes. */
export function Choices({ of, onPick, onRefused }: ChoicesProps) {
  const [picked, setPicked] = useState<string>();
  const pick = useAction(onPick, { onError: onRefused });
  return (
    <div className="mu-agent-tasks-app-choices">
      {of.map(({ id, icon }) => (
        <Key
          key={id}
          fill
          icon={icon}
          // only while it waits: at rest a card stands as its words alone
          busy={(pick.busy && picked === id) || undefined}
          onClick={() => {
            if (pick.busy) return;
            setPicked(id);
            void pick.run(id);
          }}
        >
          {id}
        </Key>
      ))}
    </div>
  );
}
type ChoicesProps = Pick<JobProps, "onRefused"> & {
  of: readonly { id: string; icon?: ReactNode }[];
  onPick: (id: string) => unknown;
};

/** Where you type an answer: the list's own box. */
const Say = ({ label, now, onSend }: { label: string; now?: boolean; onSend: (t: string) => unknown }) => (
  <PromptComposer
    className="mu-agent-tasks-app-say"
    files={false}
    width="fill"
    autoFocus={now}
    onSend={(t) => onSend(t)}
    labels={{ placeholder: label }}
  />
);

/** The open job's shape while the lists load. */
export const JobBones = () => (
  <div className="mu-agent-tasks-app-body">
    <div className="mu-agent-tasks-app-who">
      <Bone kind="circle" width={36} height={36} />
      <div>
        <Bone width="48%" />
        <Bone kind="line-sm" width="32%" />
      </div>
    </div>
    {[52, 64, 44].map((w) => (
      <Bone key={w} width={`${w}%`} />
    ))}
  </div>
);

/** The open job in two parts, for the sheet they stand on: who it is with, what it did and made; and at the foot the
 *  ask. */
export function useJob(p: JobProps | undefined) {
  const said = useWords("approvals-block", APPROVALS_BLOCK_LABELS);
  // sent back: the foot asks what to change
  const [back, setBack] = useState<string>();
  if (!p) return undefined;
  const { job, place, mine, ask, line, next, last, onNext, words, lead, face } = p;
  const { onApprove, onAnswer, onSendBack, onUndo, onTick, onRetry, onRefused } = p;
  const { failure } = job;
  const question = ask?.act === "answer" ? ask : undefined;
  const changing = ask && back === ask.id;
  // sent, or left for another job: taken back, the ask stands as it did, with its yes
  if (back && !changing) setBack(undefined);

  let foot: ReactNode;
  if (changing)
    foot = (
      <div className="mu-agent-tasks-app-back-row">
        <Say
          key="back"
          now
          label={fill(words.back, { name: ask.agent.name })}
          onSend={(t) => onSendBack?.(ask.id, t)}
        />
        <Key
          intent="ghost"
          size={36}
          icon={<Icon icon={X} size={16} />}
          label={words.close}
          onClick={() => setBack(undefined)}
        />
      </div>
    );
  else if (question)
    foot = <Say label={question.choices ? words.reply : words.answer} onSend={(t) => onAnswer(question.id, t)} />;
  else if (ask)
    foot = (
      <ApprovalCard
        {...ask.card}
        busy={ask.card?.busy || ask.busy}
        approvalId={ask.id}
        title={ask.title}
        agent={ask.agent}
        // as far in as it is down: 32 in a card of 56
        face={(f) => face({ ...f, size: 32 })}
        amount={ask.amount}
        description={ask.detail}
        form="row"
        even
        onApprove={() => onApprove(ask.id)}
        onSendBack={onSendBack && (() => setBack(ask.id))}
      />
    );
  else if (failure)
    foot = (
      <Card className="mu-agent-tasks-app-row" data-how="failed" role="status">
        <Mark mark="failed" />
        <p>
          <b>{failure.reason}</b> {job.note} {failure.code && <code>{failure.code}</code>}
        </p>
        {onRetry && (
          <Act onRun={() => onRetry(job.id)} onRefused={onRefused}>
            {words.retry}
          </Act>
        )}
      </Card>
    );
  else if (line) {
    const [before, after] = said[line.how].split("{title}");
    foot = (
      <Card className="mu-agent-tasks-app-row" data-how={line.how} role="status">
        <Mark mark={line.how === "declined" ? "denied" : "done"} />
        <p>
          {before}
          <b>{line.title}</b>
          {after}
          {last && ` · ${words.last}`}
        </p>
        {onUndo && place !== "finished" && (
          <Act quiet onRun={() => onUndo(line.id)} onRefused={onRefused}>
            {said.undo}
          </Act>
        )}
        {next && (
          <Key
            size={32}
            iconEnd={<Icon icon={ArrowRight} size={14} />}
            className="mu-agent-tasks-app-next"
            onClick={onNext}
          >
            {fill(words.next, { title: next })}
          </Key>
        )}
      </Card>
    );
  } else if (mine && place !== "finished")
    foot = (
      <Card className="mu-agent-tasks-app-row">
        <p>{job.note}</p>
        <Act onRun={() => onTick(job.id)} onRefused={onRefused}>
          {words.done}
        </Act>
      </Card>
    );

  return {
    // keyed by what it says, so each comes in where the last one stood
    foot: foot && (
      <div key={`${job.id} ${changing ? "back" : (ask?.id ?? line?.id)}`} className="mu-agent-tasks-app-ask">
        {foot}
      </div>
    ),
    main: (
      <div className="mu-agent-tasks-app-body">
        <header className="mu-agent-tasks-app-who">
          {lead}
          <div>
            <h2>
              <bdi>{job.title}</bdi>
            </h2>
            <p>{[mine ? words.yourOwn : job.agent.name, job.agent.does, job.since].filter(Boolean).join(" · ")}</p>
          </div>
          <StatusBadge state={STATE[place]} size={24}>
            {place === "finished" && job.word ? job.word : words[place]}
          </StatusBadge>
        </header>
        {!!job.plan?.length && (
          <PlanList form="bare" title={words.did} steps={job.plan} labels={{ waiting: words.turn }} />
        )}
        {!mine && !failure && job.note && <p>{job.note}</p>}
        {question && (
          <div className="mu-agent-tasks-app-part">
            <h3>{question.title}</h3>
            <Choices
              of={(question.choices ?? []).map((id) => ({ id }))}
              onPick={(c) => onAnswer(question.id, c)}
              onRefused={onRefused}
            />
          </div>
        )}
        {job.made != null && (
          <div className="mu-agent-tasks-app-part">
            <h3>{words.made}</h3>
            <Suspense fallback={null}>{job.made}</Suspense>
          </div>
        )}
      </div>
    ),
  };
}
