"use client";
// @mu-release 1.0.0

/* ══ Task list ═════════════════════════════════════════
   See what each agent is working on, what waits, and what closed, and open a task.

   The Tasks page's work after Your turn, by where each task stands: Running (each with how far it is), On hold
   (each with what it waits for), and Finished folded to one line, its done and failed counts at its end and a hairline
   over it. Each section is a core section head over a core list of 36 rows: the agent's 24 face (a working task's
   with its running mark), the task in ink, and one end word 13/18 in ink-3 tabular figures, amber or cherry by its
   tone. A row opens its task: a link to its address, or `onOpen`.

   A running task that says its live step (`step`, with `elapsed`) takes a second line and a 28 face: the step,
   how long it has run; with `progress` its end is a tick bar in the row's grey and the figure "31 / 43" (the figure
   alone under 600 wide). Those rows sit on a core card, inset 4 so a row's wash stays inside its ring. A run that
   failed (`failure`) stands as an ask does, for it waits on a person too: a bare 62 row, its face 36 with the failed
   mark, why in the danger ink, and one key after the row: Try again. Its code, the copy key and Open in chat are in what the row opens. A finished row leads with its done or failed mark, ends with its
   word and the agent's face, and takes an Archive key after it (`onArchive`): the archive is said by a toast with
   Undo (⌘Z), the core toast under the page's one region. The runs that failed stand apart, over Running and out of its
   count: they wait on a person (the Tasks page shows them under Your turn, `only="failed"`).

   `only` shows one section (a tab's: Running, On hold or Finished); Finished shown alone, or while a search is on,
   stands open on a card. The host passes the last 30 days of finished tasks; older ones are found by search. With
   `search`, the query bar stands over the sections: a core search field and the filters as removable chips; the host
   passes the tasks it finds (finished ones without Archive). `TasksBlockDetail`, beside the block, is a task opened in the side panel: its title, its steps and
   Open in chat with Cancel the task.

   Above them, with `filters`, one quick filter as a core chip: Yours, with how many of yours are open. It says which
   way the list is shown; the host passes the tasks that way (only yours, or all), as the sidebar's filters do. The
   chip keeps its width on and off (no tick).

   The region: `empty` (or nothing open or closed) says so, `loading` stands its bones, a failed load (`loadFailed`)
   says so with its code and Try again. Calm, one look, no light of its own.

   Each face is the entity row's flat one; `face` puts yours in its place.

   Parts: core-section-head, core-list, core-chip, core-chip-row, core-card, core-key, core-marks, core-skeleton,
   core-toast, core-copy-key, search-field, tick-bar, mu-plan-list, empty-view, entity-row. */

import "../../core/tokens.css";
import "./tasks-block.css";
import { type ComponentProps, Fragment, type ReactNode, useId, useImperativeHandle, useRef } from "react";
import { cn } from "@/lib/utils";
import { type ActionOptions, useAction } from "../../core/action";
import { Card } from "../../core/card/Card";
import { Chip } from "../../core/chip/Chip";
import { ChipRow, type ChipRowItem } from "../../core/chip-row/ChipRow";
import { CopyKey } from "../../core/copy-key/CopyKey";
import { useLast, useValue } from "../../core/float";
import { useEach } from "../../core/held-each";
import { Icon } from "../../core/icon/Icon";
import { Archive, CloudOff, ListTodo, MessageSquare, RotateCcw } from "../../core/icon/icons";
import { Key } from "../../core/key/Key";
import { fill, useWords } from "../../core/language";
import { List, ListItem } from "../../core/list/List";
import { Mark } from "../../core/marks/Marks";
import { SectionHead } from "../../core/section-head/SectionHead";
import { Bone, Skeleton } from "../../core/skeleton/Skeleton";
import type { Region } from "../../core/states";
import { toast } from "../../core/toast/Toast";
import { Unseen } from "../../core/unseen";
import { EmptyView } from "../../empty-view/EmptyView";
import { AgentFace, type AgentFaceProps, type AgentFaceSlot, type AgentTint } from "../../entity-row/AgentFace";
import { PlanList, type PlanStep } from "../../mu-plan-list/PlanList";
import { SearchField } from "../../search-field/SearchField";
import { TickBar } from "../../tick-bar/TickBar";

/** Where the region is: the six words every block shares (core/states.ts Region); it rests on `done`. */
export type TasksBlockRegion = Region;

/** The agent a task is with. */
export type TasksBlockAgent = {
  /** Its id: your app opens its chat by it. */
  id?: string;
  name: string;
  /** Its face's colour, one of eight. */
  bot?: AgentTint;
  initial?: string;
};

/** One task: its words, its agent, one word at its end ("31 of 43", "After the deploy"), that word's tone, and its
 *  address (a row with one is a link to it). A running task may say its live step, how long it has run and how far it
 *  is; a run that failed says why; an opened task shows its steps (`plan`) and when it started. */
export type TasksBlockTask = {
  id: string;
  href?: string;
  title: string;
  agent: TasksBlockAgent;
  word?: string;
  tone?: "ask" | "fail";
  /** The live step, in the reader's words ("checking links"): what it does now, never which step (`progress` says that). */
  step?: string;
  /** How long it has run ("4m"). */
  elapsed?: string;
  /** How far: its tick bar and "31 / 43". */
  progress?: { value: number; max: number };
  /** The run failed: why, and the code to quote ("site/504/timeout"). */
  failure?: { reason: string; code?: string };
  /** Its steps, for the side panel (mu-plan-list's steps). */
  plan?: readonly PlanStep[];
  /** When it started ("14:16"), said in the side panel's head. */
  started?: string;
};

/** The finished tasks: how many were done and how many failed, and their rows for when Finished is opened (the
 *  last 30 days; older ones are found by search). */
export type TasksBlockClosed = { done: number; failed: number; tasks?: readonly TasksBlockTask[] };

/** The two ways the list is shown: every task, or only yours. */
export type TasksBlockFilter = "all" | "yours";

/** One section shown alone (a tab's). */
export type TasksBlockOnly = "running" | "waiting" | "closed" | "failed";

/** Its words; a pack gives them as "tasks-block" (core-language). */
export type TasksBlockLabels = {
  broke?: string;
  running?: string;
  onHold?: string;
  finished?: string;
  done?: string;
  failed?: string;
  yours?: string;
  filters?: string;
  empty?: string;
  emptyHint?: string;
  noneYours?: string;
  loading?: string;
  loadFailed?: string;
  loadFailedHint?: string;
  retry?: string;
  openInChat?: string;
  archive?: string;
  archived?: string;
  undo?: string;
  find?: string;
  noMatch?: string;
  steps?: string;
  cancel?: string;
};

export const TASKS_BLOCK_LABELS: Required<TasksBlockLabels> = {
  broke: "Couldn't finish",
  running: "Running",
  onHold: "On hold",
  finished: "Finished",
  done: "{count} done",
  failed: "{count} failed",
  yours: "Yours",
  filters: "Show only",
  empty: "Nothing is running or on hold",
  emptyHint: "A task you start shows here while its agent works on it.",
  noneYours: "None of yours are open",
  loading: "Loading tasks",
  loadFailed: "Couldn't load the tasks",
  loadFailedHint: "Your agents keep working. Nothing was stopped.",
  retry: "Try again",
  openInChat: "Open in chat",
  archive: "Archive",
  archived: "Archived",
  undo: "Undo",
  find: "Find a task",
  noMatch: "No tasks match",
  steps: "Steps",
  cancel: "Cancel the task",
};

export type TasksBlockProps = Omit<ComponentProps<"section">, "children"> & {
  working?: readonly TasksBlockTask[];
  waiting?: readonly TasksBlockTask[];
  closed?: TasksBlockClosed;
  /** Where the region is; `done` by default. */
  region?: TasksBlockRegion;
  /** The load failed: the empty view says so with its code and Try again, in the sections' place. */
  loadFailed?: boolean;
  /** The failed load's code ("tasks/503/unavailable"). */
  loadCode?: string;
  onRetry?: () => unknown;
  /** The Yours filter over the sections; left out, no filter row. Pass the tasks it says. */
  filters?: boolean;
  /** How many of yours are open: the Yours chip's count. */
  yours?: number;
  /** Every task or only yours, held by you (with onFilterChange) or by the block. */
  filter?: TasksBlockFilter;
  defaultFilter?: TasksBlockFilter;
  onFilterChange?: (filter: TasksBlockFilter) => void;
  /** Finished open, held by you (with onClosedOpenChange) or by the block; folded by default. */
  closedOpen?: boolean;
  defaultClosedOpen?: boolean;
  onClosedOpenChange?: (open: boolean) => void;
  /** A row with no address pressed: open its task. A refusal is said and handed to onActionError. */
  onOpen?: (task: TasksBlockTask) => unknown;
  /** The agents' faces drawn your way: `(face) => <Bot {...face} />`. Left out, the flat one. */
  face?: AgentFaceSlot;
  /** Its section heads' level (2): set it to where the block sits in the page's outline. */
  level?: 2 | 3 | 4;
  labels?: TasksBlockLabels;
  /** A refused open or retry is handed back here; never rethrown. */
  onActionError?: (error: unknown) => unknown;
  /** One section alone (a tab's): Running, On hold, or Finished standing open; or `failed`, the working tasks that
   *  couldn't finish, with no head of their own. Left out, every section. */
  only?: TasksBlockOnly;
  /** The task open in the side panel: its row takes the current wash. */
  current?: string;
  /** A failed run's Try again. */
  onRetryTask?: (task: TasksBlockTask) => unknown;
  /** Where a failed run's row goes with no `onOpen` and no address: its chat (the opened task has its own key). */
  onOpenInChat?: (task: TasksBlockTask) => unknown;
  /** A finished row's Archive; resolved, a toast says so with Undo (`onUnarchive`). */
  onArchive?: (task: TasksBlockTask) => unknown;
  onUnarchive?: (task: TasksBlockTask) => unknown;
  /** What stands after a task on hold, outside its press: a key of yours (a tick, for a job a person does). */
  after?: (task: TasksBlockTask) => ReactNode;
  /** What opens under the `current` row, in the list (its steps, with TasksBlockDetail); left out, nothing does. */
  under?: (task: TasksBlockTask) => ReactNode;
  /** One flat list: every face 28 and 12 in, every row's words on one edge, no card and no hairline; the `current`
   *  row leaves its Try again to the page it is open on. */
  even?: boolean;
  /** The query bar over the sections: a search field and its filters as chips. Pass the tasks it finds. */
  search?: boolean;
  /** The words searched for, held by you (with onQueryChange) or by the field. */
  query?: string;
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** The filters on, as removable chips under the field ("Agent: Main", "Finished", "This month"). */
  chips?: readonly ChipRowItem[];
  onChipRemove?: (id: string) => void;
};

const NONE: readonly TasksBlockTask[] = [];
const NO_CHIPS: readonly ChipRowItem[] = [];
const glyph = (g: typeof Archive) => <Icon icon={g} size={14} />;

type RowKeyProps = Pick<ComponentProps<typeof Key>, "intent" | "size" | "icon" | "label" | "aria-label" | "className"> &
  Pick<ActionOptions, "onError" | "root"> & { children?: string; onRun: () => unknown; onDone?: () => void };
/** One row's own key: it waits for its own answer, and no other row's key waits with it. */
function RowKey({ onRun, onDone, onError, root, children, ...look }: RowKeyProps) {
  const act = useAction(onRun, { onError, root });
  return (
    <Key {...(look as object)} busy={act.busy} onClick={() => void act.run().then((ok) => ok && onDone?.())}>
      {children}
    </Key>
  );
}

export function TasksBlock({
  working = NONE,
  waiting = NONE,
  closed = { done: 0, failed: 0 },
  region = "done",
  loadFailed,
  loadCode,
  onRetry,
  filters,
  yours,
  filter,
  defaultFilter = "all",
  onFilterChange,
  closedOpen,
  defaultClosedOpen = false,
  onClosedOpenChange,
  onOpen,
  face: drawn = AgentFace,
  level = 2,
  labels,
  onActionError,
  only,
  current,
  onRetryTask,
  onOpenInChat,
  onArchive,
  onUnarchive,
  after,
  under,
  even,
  search,
  query,
  defaultQuery = "",
  onQueryChange,
  chips = NO_CHIPS,
  onChipRemove,
  className,
  ref,
  ...rest
}: TasksBlockProps) {
  const words = useWords("tasks-block", TASKS_BLOCK_LABELS, labels);
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const open = useLast(useAction(onOpen, { onError: onActionError, root }), (t) => t.id);
  const chat = useLast(useAction(onOpenInChat, { onError: onActionError, root }), (t) => t.id);
  const row = { onError: onActionError, root };
  const [shown, setShown] = useValue<TasksBlockFilter>(filter, defaultFilter, onFilterChange);
  const [folded, setFolded] = useValue<boolean>(closedOpen, defaultClosedOpen, onClosedOpenChange);
  const [words_, setWords] = useValue<string>(query, defaultQuery, onQueryChange);
  const closedId = useId();
  const searching = !!search && (words_.trim().length > 0 || chips.length > 0);
  const nothing = !working.length && !waiting.length && !closed.done && !closed.failed;
  // a run that failed waits on a person: it stands apart from what runs, over it
  const broke = working.filter((t) => t.failure);
  const going = working.filter((t) => !t.failure);
  const shows = (s: TasksBlockOnly) => !only || only === s;

  // archived: the toast says so with Undo (⌘Z), under the page's one region
  const archived = (t: TasksBlockTask) =>
    void toast.add({
      tone: "ok",
      title: words.archived,
      detail: t.title,
      action: onUnarchive ? { label: words.undo, undo: true, onClick: () => onUnarchive(t) } : undefined,
    });

  // a face is 24; a running row with its step line takes 28, a run that failed an ask's 36
  const face = (a: TasksBlockAgent, mark?: AgentFaceProps["mark"], lined?: boolean) =>
    drawn({
      size: even ? 28 : mark === "failed" ? 36 : lined ? 28 : 24,
      tint: a.bot,
      initial: a.initial ?? [...a.name][0],
      mark,
    });
  const press = (t: TasksBlockTask) => ({
    "data-task": t.id,
    href: t.href,
    current: current === t.id || undefined,
    "aria-expanded": under ? current === t.id : undefined,
    // a failed run with nowhere of its own to open goes to its chat
    onClick: t.href ? undefined : () => void (t.failure && !onOpen ? chat : open).run(t),
  });

  // a working row: A2's 36 row, or with its live step a second line, and how far as a tick bar
  const workRow = (t: TasksBlockTask) => {
    const live = t.step || t.elapsed || t.failure;
    const line = t.failure ? (
      <span className="mu-tasks-block-fail">{t.failure.reason}</span>
    ) : live ? (
      <>
        {/* the face says who; a reader hears the name */}
        <Unseen>{t.agent.name} </Unseen>
        {[t.step, t.elapsed].filter(Boolean).join(" · ")}
      </>
    ) : undefined;
    const end = t.failure ? undefined : t.progress ? (
      <span className="mu-tasks-block-end">
        <span className="mu-tasks-block-bar">
          <TickBar
            row
            className="mu-tasks-block-tick"
            label={t.title}
            value={t.progress.value}
            max={t.progress.max}
            valueText={`${t.progress.value} / ${t.progress.max}`}
            ticks={20}
          />
        </span>
        <span className="mu-tasks-block-figure">
          {t.progress.value} / {t.progress.max}
        </span>
      </span>
    ) : (
      t.word && (
        <span className="mu-tasks-block-word" data-tone={t.tone}>
          {t.word}
        </span>
      )
    );
    return (
      <ListItem
        size={36}
        className={t.failure && "mu-tasks-block-broke"}
        lead={face(t.agent, t.failure ? "failed" : "running", !!line)}
        line={line}
        end={end}
        after={
          t.failure &&
          onRetryTask &&
          // in one flat list the open task's stands on the page it is open on
          !(even && current === t.id) && (
            <RowKey
              {...row}
              size={28}
              onRun={() => onRetryTask(t)}
              aria-label={`${words.retry}: ${t.title}`}
              className="mu-tasks-block-again"
            >
              {words.retry}
            </RowKey>
          )
        }
        {...press(t)}
      >
        {t.title}
      </ListItem>
    );
  };

  // a waiting row: A2's, its face the size of a working row's over it
  const waitRow = (t: TasksBlockTask) => (
    <ListItem
      size={36}
      lead={face(t.agent, undefined, only === "waiting" || carded(working))}
      end={
        t.word && (
          <span className="mu-tasks-block-word" data-tone={t.tone}>
            {t.word}
          </span>
        )
      }
      after={after?.(t)}
      {...press(t)}
    >
      {t.title}
    </ListItem>
  );

  // a finished row: its done or failed mark, its word and the agent's face, then Archive. A failed row's why is a
  // sentence, so it is the row's second line, as a working row's is
  const closedRow = (t: TasksBlockTask) => {
    const why = t.tone === "fail" && (t.failure?.reason ?? t.word);
    return (
      <ListItem
        size={36}
        className="mu-tasks-block-finished"
        line={why ? <span className="mu-tasks-block-fail">{why}</span> : undefined}
        end={
          <span className="mu-tasks-block-end">
            {!why && t.word && (
              <span className="mu-tasks-block-word" data-tone={t.tone}>
                {t.word}
              </span>
            )}
            {face(t.agent)}
          </span>
        }
        after={
          onArchive &&
          !searching && (
            <RowKey
              {...row}
              intent="ghost"
              size={28}
              icon={glyph(Archive)}
              label={`${words.archive}: ${t.title}`}
              onRun={() => onArchive(t)}
              onDone={() => archived(t)}
            />
          )
        }
        {...press(t)}
      >
        <span className="mu-tasks-block-mark" data-tone={t.tone === "fail" ? "fail" : undefined}>
          <Mark mark={t.tone === "fail" ? "failed" : "done"} />
        </span>
        {t.title}
      </ListItem>
    );
  };

  const list = (name: string, tasks: readonly TasksBlockTask[], row: (t: TasksBlockTask) => ReactNode) => (
    <List label={name}>
      {tasks.map((t) => (
        <Fragment key={t.id}>
          {row(t)}
          {under && current === t.id && (
            <li className="mu-tasks-block-under" data-under={t.id}>
              {under(t)}
            </li>
          )}
        </Fragment>
      ))}
    </List>
  );
  // Running stands on a card once a row of it has more to say, and On hold with it, so both start on one edge
  const carded = (tasks: readonly TasksBlockTask[]) => !even && tasks.some((t) => !t.failure && (t.step || t.elapsed));
  const section = (
    name: string,
    tasks: readonly TasksBlockTask[],
    row: (t: TasksBlockTask) => ReactNode,
    card?: boolean,
  ) =>
    tasks.length > 0 && (
      <section className="mu-tasks-block-section" aria-label={name}>
        <SectionHead name={name} count={tasks.length} level={level} />
        {card ? <Card className="mu-tasks-block-card">{list(name, tasks, row)}</Card> : list(name, tasks, row)}
      </section>
    );
  const closedTasks = closed.tasks ?? NONE;
  // Finished standing open: its tab's rows on a card; a search's found rows bare, as Running's and On hold's
  const finishedOpen = (count: number) => (
    <section className="mu-tasks-block-section" aria-label={words.finished}>
      <SectionHead name={words.finished} count={count} level={level} />
      {closedTasks.length > 0 &&
        (searching ? (
          list(words.finished, closedTasks, closedRow)
        ) : (
          <Card className="mu-tasks-block-card">{list(words.finished, closedTasks, closedRow)}</Card>
        ))}
    </section>
  );

  let body: ReactNode;
  if (loadFailed)
    body = (
      <EmptyView
        icon={<Icon icon={CloudOff} size={20} />}
        tone="fail"
        title={words.loadFailed}
        hint={words.loadFailedHint}
        code={loadCode}
        action={onRetry ? { label: words.retry, onAction: onRetry } : undefined}
        onActionError={onActionError}
      />
    );
  else if (region === "loading") body = null;
  else if (searching)
    body =
      !working.length && !waiting.length && !closedTasks.length ? (
        <p className="mu-tasks-block-none">{words.noMatch}</p>
      ) : (
        <>
          {section(words.broke, broke, workRow)}
          {section(words.running, going, workRow, carded(working))}
          {section(words.onHold, waiting, waitRow, carded(working))}
          {closedTasks.length > 0 && finishedOpen(closedTasks.length)}
        </>
      );
  // only yours shown and none of yours anywhere: it says so, and the Yours chip stays to show them all again
  else if (shown === "yours" && nothing && region !== "empty")
    body = <p className="mu-tasks-block-none">{words.noneYours}</p>;
  else if (region === "empty" || nothing)
    body = <EmptyView icon={<Icon icon={ListTodo} size={20} />} title={words.empty} hint={words.emptyHint} />;
  // alone, they have the head of whoever shows them ("Your turn")
  else if (only === "failed") body = broke.length > 0 && list(words.broke, broke, workRow);
  else if (only === "closed") body = finishedOpen(closed.done + closed.failed);
  else
    body = (
      <>
        {!only && shown === "yours" && !working.length && !waiting.length && (
          <p className="mu-tasks-block-none">{words.noneYours}</p>
        )}
        {!only && section(words.broke, broke, workRow)}
        {shows("running") && section(words.running, going, workRow, carded(working))}
        {shows("waiting") && section(words.onHold, waiting, waitRow, only === "waiting" || carded(working))}
        {!only && closed.done + closed.failed > 0 && (
          <section className="mu-tasks-block-section mu-tasks-block-closed" aria-label={words.finished}>
            <SectionHead
              name={words.finished}
              count={closed.done + closed.failed}
              level={level}
              open={folded}
              onOpenChange={setFolded}
              controls={closedId}
              end={
                <span className="mu-tasks-block-sum">
                  {/* the count beside the name has said it, unless some failed */}
                  {(!even || closed.failed > 0) && (
                    <span className="mu-tasks-block-word">{fill(words.done, { count: closed.done })}</span>
                  )}
                  {closed.failed > 0 && (
                    <span className="mu-tasks-block-word" data-tone="fail">
                      {fill(words.failed, { count: closed.failed })}
                    </span>
                  )}
                </span>
              }
            />
            <div id={closedId} hidden={!folded}>
              {list(words.finished, closedTasks, closedRow)}
            </div>
          </section>
        )}
      </>
    );

  return (
    <section
      data-slot="tasks-block"
      {...rest}
      ref={root}
      data-mu-system
      data-even={even || undefined}
      data-region={region}
      data-load-failed={loadFailed || undefined}
      aria-busy={region === "loading" || undefined}
      className={cn("mu-tasks-block", className)}
    >
      {search && !loadFailed && (
        <div className="mu-tasks-block-query">
          <SearchField
            size={36}
            landmark={false}
            shortcut={false}
            placeholder={words.find}
            aria-label={words.find}
            value={words_}
            onValueChange={setWords}
          />
          {chips.length > 0 && <ChipRow items={[...chips]} onRemove={onChipRemove} />}
        </div>
      )}
      {filters &&
        !only &&
        !searching &&
        !loadFailed &&
        region !== "loading" &&
        region !== "empty" &&
        (!nothing || shown === "yours") && (
          <fieldset className="mu-tasks-block-filters" aria-label={words.filters}>
            <Chip
              count={yours}
              tick={false}
              pressed={shown === "yours"}
              onPressedChange={(on) => setShown(on ? "yours" : "all")}
            >
              {words.yours}
            </Chip>
          </fieldset>
        )}
      <Skeleton
        ready={region !== "loading" || !!loadFailed}
        label={words.loading}
        shape={
          <div className="mu-tasks-block-bones">
            <Bone kind="line" width="24%" />
            {[64, 56, 48].map((w) => (
              <div key={w} className="mu-tasks-block-bone">
                <Bone kind="circle" width={28} height={28} />
                <Bone kind="line" width={`${w}%`} />
              </div>
            ))}
          </div>
        }
      >
        {body}
      </Skeleton>
    </section>
  );
}

export type TasksBlockDetailProps = Omit<ComponentProps<"div">, "children"> & {
  /** The task opened: its title and its steps (`plan`). */
  task: TasksBlockTask;
  /** Open in chat: the task's thread. */
  onOpenInChat?: (task: TasksBlockTask) => unknown;
  /** Try again: a failed task's first key, under why it failed. */
  onRetry?: (task: TasksBlockTask) => unknown;
  /** Cancel the task (a run that hasn't finished). */
  onCancel?: (task: TasksBlockTask) => unknown;
  /** Its title's heading level (3: under the panel's own head). */
  level?: 2 | 3 | 4;
  /** What holds it says the task's name (a phone's sheet, titled with it): its own title is left out. */
  untitled?: boolean;
  labels?: TasksBlockLabels;
  onActionError?: (error: unknown) => unknown;
};

/** A task opened in the side panel (the side panel block's Run mode; its sheet on a phone): its title, its steps,
 *  then Open in chat and Cancel the task. */
export function TasksBlockDetail({
  task,
  onOpenInChat,
  onRetry,
  onCancel,
  level = 3,
  untitled,
  labels,
  onActionError,
  className,
  ...rest
}: TasksBlockDetailProps) {
  const words = useWords("tasks-block", TASKS_BLOCK_LABELS, labels);
  const root = useRef<HTMLDivElement>(null);
  // each task's own: another one shown while an answer is out has keys that work
  const says = { onError: onActionError, root };
  const toChat = useEach(onOpenInChat, says);
  const cancel = useEach(onCancel, says);
  const retry = useEach(onRetry, says);
  const again = task.failure && onRetry;
  const H = `h${level}` as "h3";
  return (
    <div
      data-slot="tasks-block-detail"
      {...rest}
      ref={root}
      data-mu-system
      className={cn("mu-tasks-block-detail", className)}
    >
      {!untitled && (
        <H className="mu-tasks-block-detail-title" dir="auto">
          {task.title}
        </H>
      )}
      {task.failure && (
        <p className="mu-tasks-block-detail-fail">
          <span className="mu-tasks-block-fail">{task.failure.reason}</span>
          {task.failure.code && (
            <>
              <code className="mu-tasks-block-code">{task.failure.code}</code>
              <CopyKey text={task.failure.code} />
            </>
          )}
        </p>
      )}
      {task.plan && task.plan.length > 0 && (
        <PlanList form="bare" className="mu-tasks-block-detail-steps" title={words.steps} steps={task.plan} />
      )}
      {(onOpenInChat || onCancel || again) && (
        <div className="mu-tasks-block-detail-keys">
          {again && (
            <Key
              size={32}
              intent="solid"
              icon={glyph(RotateCcw)}
              busy={retry.busyOn(task.id)}
              onClick={() => void retry.run(task)}
            >
              {words.retry}
            </Key>
          )}
          {onOpenInChat && (
            <Key
              size={32}
              icon={glyph(MessageSquare)}
              busy={toChat.busyOn(task.id)}
              onClick={() => void toChat.run(task)}
            >
              {words.openInChat}
            </Key>
          )}
          {onCancel && !task.failure && (
            <Key size={32} intent="ghost" busy={cancel.busyOn(task.id)} onClick={() => void cancel.run(task)}>
              {words.cancel}
            </Key>
          )}
        </div>
      )}
    </div>
  );
}
