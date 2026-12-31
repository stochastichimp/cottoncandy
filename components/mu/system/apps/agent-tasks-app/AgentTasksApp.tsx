"use client";
// @mu-release 1.0.0

/* ══ Agent tasks app ═══════════════════════════════════════
   A task app for a person and their agents, on two panes: the list, whoever does the jobs, and the job you picked with
   what its agent did, what it made and the one thing it asks. What waits for you stands first; under it what is
   running with its live step, what is waiting, and what is finished. The box at the list's foot gives a job to an
   agent, or to you: yours sits in the same list with a tick, and an agent may hand you a step that it waits for.

   It works the moment it is installed, with four sample agents (sample-agents.ts). Your own come in by one prop,
   `agents`: the lists it draws and what a person can do. The app holds only what is on screen: which job is open, the
   filter, what is looked for, who the box gives to and what is typed. It fetches nothing, stores nothing and sends
   nothing. What a job made is yours to draw: hand it in as the job's `made`.

   You say yes, and watch: the ask gives way in place to its line, with Undo (JobPane.tsx), the next step starts over
   it, what it makes grows, and its row travels from Your turn to Running, then to Finished (Moves.tsx). The next job
   that needs you is offered, never opened. An agent that could not finish says why and what is safe, with Try again.

   Its frame is the app frame with a top line of its own: your mark, the page's name, Find a job, day and night, and
   you. The rail holds Tasks, and at its foot three pages of CottonCandy Pro (links.ts): `links={false}` takes them
   out, or hand in your own. Under 960 of its own width the list and the job are a page each; under 600 (a phone, or a
   window made narrow) the ways out are the list's last line. Arrows move through the list, Enter opens, / finds. Its
   words are English inline; `language` loads one pack on demand. Calm only: it wraps itself in the screen root
   (core-screen).

   Parts: app-frame-block, approvals-block, tasks-block, mu-approval-card, mu-plan-list, mu-prompt-composer,
   search-field, theme-switch, user-menu, entity-row, core-screen, core-avatar, core-badge, core-card, core-checkbox,
   core-action, core-day-words, core-icon, core-key, core-keycap, core-link, core-marks, core-menu, core-motion, core-skeleton,
   core-tabs, core-toast. */

import "../../core/tokens.css";
import "./agent-tasks-app.css";
import {
  type ComponentProps,
  type CSSProperties,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { AppFrameBlock, type AppFramePlace } from "../../blocks/app-frame-block/AppFrameBlock";
import { type ApprovalsAnswered, type ApprovalsAsk, ApprovalsBlock } from "../../blocks/approvals-block/ApprovalsBlock";
import { TasksBlock, type TasksBlockAgent, type TasksBlockTask } from "../../blocks/tasks-block/TasksBlock";
import { ACTION_WORDS, useAction } from "../../core/action";
import { Avatar } from "../../core/avatar/Avatar";
import { Checkbox } from "../../core/checkbox/Checkbox";
import { dayWords, useToday } from "../../core/day-words";
import { type Plural, plural } from "../../core/format";
import { useOnce } from "../../core/held-once";
import { Icon } from "../../core/icon/Icon";
import { ChevronDown, ChevronLeft, ListTodo } from "../../core/icon/icons";
import { focusBy, keyTaken } from "../../core/input";
import { Key } from "../../core/key/Key";
import { Keycap } from "../../core/keycap/Keycap";
import { fill, LanguageProvider, type SomeOf, useWords, type WordPack } from "../../core/language";
import { Link } from "../../core/link/Link";
import { useLocale } from "../../core/locale";
import { Mark } from "../../core/marks/Marks";
import { Menu, MenuRadioGroup, MenuRadioItem } from "../../core/menu/Menu";
import { Screen, type ScreenProps } from "../../core/screen/Screen";
import { Tab, TabList, Tabs } from "../../core/tabs/Tabs";
import { toast } from "../../core/toast/Toast";
import { AgentFace, type AgentFaceProps, type AgentFaceSlot } from "../../entity-row/AgentFace";
import { approvalOnlyOpen } from "../../mu-approval-card/ApprovalCard";
import { PromptComposer } from "../../mu-prompt-composer/PromptComposer";
import { SearchField } from "../../search-field/SearchField";
import { ThemeSwitch } from "../../theme-switch/ThemeSwitch";
import { UserMenu, type UserMenuPerson, type UserMenuTheme } from "../../user-menu/UserMenu";
import { Choices, JobBones, type JobPlace, useJob } from "./JobPane";
import { type AgentTasksAppLanguage, usePack } from "./language";
import { type AgentTasksLink, LINKS } from "./links";
import { Moves } from "./Moves";

export type { AgentTasksAppLanguage };

/** Someone who does jobs: an agent, or you. */
export type AgentTasksWho = TasksBlockAgent & {
  id: string;
  /** What it looks after ("Website"), beside its name in the open job. */
  does?: string;
};
/** A job in the list: its agent's `id` says whose it is; one with your id is yours, and takes a tick. */
export type AgentTasksTask = Omit<TasksBlockTask, "agent" | "href"> & {
  agent: AgentTasksWho;
  /** One line about it: what a job of yours takes, what its agent said at the end, or with a `failure` what is safe. */
  note?: string;
  /** When it started ("since 09:12"). */
  since?: string;
  /** What it has made so far, drawn your way: a page, a table, a file's text. Leave it out until there is something. */
  made?: ReactNode;
};
/** What an agent asks before it goes on, for one job. */
export type AgentTasksAsk = Omit<ApprovalsAsk, "card"> & {
  task: string;
  /** With `act: "answer"`: the answers it offers; a person can type their own. */
  choices?: readonly string[];
  /** With more to read: the facts and checks, opened in the row's place by Review. */
  card?: Omit<NonNullable<ApprovalsAsk["card"]>, "onApprove" | "onSendBack">;
};
export type AgentTasksAnswered = ApprovalsAnswered & { task: string };

/** Your agents, as the app needs them: the lists it draws, and what a person can do. Each `on…` may return a promise;
 *  hand the new lists back when it lands. `useSampleAgents` is one of these. */
export type AgentTasks = {
  /** Where the lists are: `loading` draws their bones, `failed` says so with Try again; left out, they are here. */
  state?: "ready" | "loading" | "failed";
  /** The failed load's code ("tasks/503/unavailable"), under its words. */
  code?: string;
  onRetry?: () => unknown;
  /** The agents a job can go to; the first is picked at first. */
  team: readonly AgentTasksWho[];
  working: readonly AgentTasksTask[];
  waiting: readonly AgentTasksTask[];
  /** The newest first; `word` is how it ended ("3 pages live"). */
  finished: readonly AgentTasksTask[];
  asks: readonly AgentTasksAsk[];
  answered: readonly AgentTasksAnswered[];
  /** A job given, to an agent or to you (`who` is an id). */
  onStart: (title: string, who: string) => unknown;
  /** One yes, or several at once. */
  onApprove: (ids: readonly string[]) => unknown;
  /** The answer to a question: one it offered, or your own words. */
  onAnswer: (id: string, words: string) => unknown;
  /** An ask sent back, with what should change. Left out, there is no Send back. */
  onSendBack?: (id: string, words: string) => unknown;
  onUndo?: (id: string) => unknown;
  /** Your own job, done. */
  onTick: (id: string) => unknown;
  /** A job in `working` with a `failure`, tried again. Left out, there is no Try again. */
  onRetryTask?: (id: string) => unknown;
  /** With no job anywhere yet: a few to start with, each a press. */
  ideas?: readonly { title: string; who: string }[];
};

/** Its one address, for a router that names its places. */
export const AGENT_TASKS_APP_ROUTES = {
  "/": "tasks",
} as const;

/** Its own words. A pack gives them as "agent-tasks-app". */
export type AgentTasksAppLabels = SomeOf<typeof AGENT_TASKS_APP_LABELS>;
export const AGENT_TASKS_APP_LABELS = {
  title: "Tasks",
  hello: "Hello, {name}",
  /** Under it: the day, then these. What stands between ** is in ink. */
  today: "{day}. {what}.",
  both: "{needs}, {runs}",
  needs: { one: "**{count} thing** needs you", other: "**{count} things** need you" } as Plural,
  calm: "Nothing needs you",
  runs: { one: "**{count} job** is running", other: "**{count} jobs** are running" } as Plural,
  /** The filters, and a job's state. */
  show: "Show",
  all: "All",
  turn: "Your turn",
  running: "Running",
  waiting: "Waiting",
  finished: "Finished",
  failed: "Couldn't finish",
  find: "Find a job",
  noMatch: "No job matches that.",
  noneHere: "None right now.",
  /** The box: to an agent, and to you. */
  give: "Give {name} a job",
  yours: "Add a job of your own",
  /** Who the box gives to: the picker's name, and you in it. */
  who: "Who does it: {name}",
  you: "Me",
  /** The open job. */
  yourOwn: "Yours",
  did: "What it has done",
  made: "What it made",
  next: "Next: {title}",
  last: "Nothing else needs you.",
  retry: "Try again",
  list: "Back to the list",
  done: "Done",
  answer: "Type your answer",
  reply: "Or type your own answer",
  back: "What should {name} change?",
  close: "Not now",
  tick: "Done: {title}",
  /** The ways out. */
  pro: "{name}, a Pro page, opens in a new tab",
  more: "More in Pro",
  /** Its own three, by their `id` (links.ts). */
  chat: "Chat",
  agents: "Agents",
  workflow: "Workflow",
  /** With no job anywhere yet. */
  none: "No tasks yet",
  first: "Give your first job",
  firstHint: "Pick one to start, or type your own.",
};

export type AgentTasksAppProps = Omit<ComponentProps<"div">, "children"> & {
  /** Your agents, or the sample ones: `useSampleAgents(me)`. */
  agents: AgentTasks;
  /** You: your face in the list and in your menu, and the id your own jobs carry. */
  me: AgentTasksWho & UserMenuPerson;
  /** Your own mark, at the top row's start (24). */
  mark?: ReactNode;
  /** The theme and its change, for the top row's key and the menu under your face; `useTheme` (theme-switch) gives both. */
  theme?: UserMenuTheme;
  onThemeChange?: (theme: UserMenuTheme) => void;
  onSignOut?: () => unknown;
  /** The ways out to our Pro pages: `false` takes them out, a list puts yours in their place. */
  links?: readonly AgentTasksLink[] | false;
  /** The agents' faces drawn your way, everywhere in the app: `(face) => <Bot {...face} />`. */
  face?: AgentFaceSlot;
  language?: AgentTasksAppLanguage;
  /** The language's pack when you load it yourself (on the server): it skips the load. */
  words?: WordPack;
  labels?: AgentTasksAppLabels;
  /** Whose toasts its one region shows (the screen root's `toaster`). */
  toaster?: ScreenProps["toaster"];
};

export function AgentTasksApp({ language = "en", words, ...props }: AgentTasksAppProps) {
  const loaded = usePack(words ? "en" : language);
  const pack = words ?? loaded;
  return (
    <LanguageProvider locale={language === "en" ? undefined : language} words={pack}>
      <Tasks language={language} {...props} />
    </LanguageProvider>
  );
}

/* your face as wide as an agent's: 28 in the list, 36 on the open job */
const wide = (size: AgentFaceProps["size"]) =>
  size === 24 ? undefined : ({ "--mu-avatar-s": `var(--mu-size-${size === 28 ? "sm" : "lg"})` } as CSSProperties);
const TWICE = 500; // a second press this soon after an answer is the same press, never Undo or Next
/* the list's rows, as the arrows go through them */
const ROWS = ".mu-approvals-block-way, [data-task]:not([hidden] *)";

/** A sentence with what stands between ** in ink. */
const inked = (words: string) => words.split("**").map((w, i) => (i % 2 ? <b key={w}>{w}</b> : w));

/** Its own width's fold, whatever points at it: read before the first paint, as its frame does. */
function useFold(root: { current: HTMLElement | null }) {
  const [fold, setFold] = useState({ phone: false, one: false });
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => {
      const w = el.getBoundingClientRect().width;
      const phone = w < 600;
      const one = w < 960;
      setFold((was) => (was.phone === phone && was.one === one ? was : { phone, one }));
    };
    read();
    const ro = new ResizeObserver(read);
    ro.observe(el);
    return () => ro.disconnect();
  }, [root]);
  return fold;
}

/** Your own job's tick: it stands ticked while the answer is out, and empty again when that was no. */
function Tick({ label, onRun, onRefused }: TickProps) {
  const tick = useAction(onRun, { onError: onRefused });
  return (
    <Checkbox
      className="mu-agent-tasks-app-tick"
      checked={tick.busy}
      size={20}
      aria-label={label}
      onCheckedChange={() => void tick.run()}
    />
  );
}
type TickProps = { label: string; onRun: () => unknown; onRefused: (error: unknown) => unknown };

function Tasks({
  agents,
  me,
  mark,
  theme,
  onThemeChange,
  onSignOut,
  links = LINKS,
  face = AgentFace,
  language,
  labels,
  toaster,
  className,
  ...rest
}: Omit<AgentTasksAppProps, "language" | "words"> & { language: AgentTasksAppLanguage }) {
  const words = useWords("agent-tasks-app", AGENT_TASKS_APP_LABELS, labels);
  const loc = useLocale();
  const today = useToday();
  const root = useRef<HTMLDivElement>(null);
  const { phone, one } = useFold(root);
  const [picked, setPicked] = useState<string>();
  const [filter, setFilter] = useState<JobPlace | "all">("all");
  const [query, setQuery] = useState("");
  const [finding, setFinding] = useState(false); // a phone's Find, opened from its key
  const twice = useRef<number>(undefined);
  const { failed: no } = useWords("core-action", ACTION_WORDS);
  // a refusal is read out by what was pressed; this is what is seen
  const refused = () =>
    void (toaster || toast).add({ id: "tasks-refused", tone: "fail", title: no, silent: true, ms: 8000 });

  const { state = "ready", asks } = agents;
  const jobs = [...agents.working, ...agents.waiting, ...agents.finished];
  const askOf = (id: string) => asks.find((a) => a.task === id);
  const waiting = agents.waiting.filter((t) => !askOf(t.id));
  // one that could not finish waits for you too
  const broke = agents.working.filter((t) => t.failure);
  const going = agents.working.filter((t) => !t.failure);
  const needs = asks.length + broke.length;
  const ready = state === "ready";
  const empty = ready && !jobs.length;

  // the open job: the first that needs you, so the page opens full; then the one you pick, until you pick another
  const [job, setJob] = useState<string>();
  const [inside, setInside] = useState(false); // where the list and the job are a page each: the job's
  const open = jobs.find((t) => t.id === job);
  const first = [asks[0]?.task, ...jobs.map((t) => t.id)].find((id) => jobs.some((t) => t.id === id));
  if (ready && !open && first !== job) setJob(first);
  // one you gave just now is opened as it comes
  const [known, setKnown] = useState<ReadonlySet<string>>();
  const given = known && jobs.find((t) => !known.has(t.id));
  if (given) {
    setKnown(undefined);
    setJob(given.id);
  }
  const go = (id: string) => {
    setJob(id);
    setInside(true);
    // the pressed key goes as its row is the open one: focus stays on the row, or goes to the job's own page
    const row = document.activeElement?.closest<HTMLElement>("[data-ask]")?.querySelector<HTMLElement>(ROWS);
    if (one || row)
      requestAnimationFrame(() => focusBy(one ? root.current?.querySelector(".mu-agent-tasks-app-back") : row));
  };

  // Finished starts folded, and opens as a job arrives there, so its row is seen to land
  const done = agents.finished.length;
  const [fold, setFold] = useState<{ open: boolean; had?: number }>({ open: false });
  if (ready && fold.had !== done) setFold({ open: fold.open || done > (fold.had ?? done), had: done });
  const showDone = (open: boolean) => setFold((was) => ({ ...was, open }));

  const all = [...agents.team, me];
  // who the next job goes to: the first agent until you pick, also when the agents arrive after the first draw
  const giver = all.find((a) => a.id === picked) ?? agents.team[0] ?? me;
  // a face in the list: yours, or the agent's. The task list hands on a face's initial, so it carries whose it is
  const drawn = (f: AgentFaceProps) => {
    const who = all.find((a) => a.id === f.initial);
    // yours as your menu shows it, one initial, as wide as an agent's
    if (who?.id === me.id) return <Avatar size={24} style={wide(f.size)} name={me.name} src={me.src} />;
    return face({ ...f, initial: who?.initial ?? who?.name[0] ?? f.initial });
  };
  const inList = (t: AgentTasksTask): TasksBlockTask => ({ ...t, agent: { ...t.agent, initial: t.agent.id } });

  /** An ask answered, its job open to watch it: focus stays where it was, on what stands there now. */
  const answered = (id: string, run: () => unknown) => {
    clearTimeout(twice.current);
    twice.current = window.setTimeout(() => (twice.current = undefined), TWICE);
    const task = asks.find((a) => a.id === id)?.task ?? agents.answered.find((a) => a.id === id)?.task;
    if (task) setJob(task);
    const had = root.current?.contains(document.activeElement) && document.activeElement;
    const pane = had && !!had.closest(".mu-agent-tasks-app-ask, .mu-agent-tasks-app-choices");
    const out = run();
    if (had && task)
      requestAnimationFrame(() =>
        focusBy(
          root.current?.querySelector<HTMLElement>(
            pane ? ".mu-agent-tasks-app-ask button" : `[data-task="${CSS.escape(task)}"]`,
          ),
          { preventScroll: true },
        ),
      );
    return out;
  };
  // an ask can be answered in its row and on its page, a task of yours ticked in both: while one is out, the other waits
  // with it, and nothing goes twice
  // (an ask, a tick and a run tried again may carry one id: each is held as its own)
  const joined = useOnce();
  const approve = (ids: readonly string[]) => joined("ask", ids, (left) => agents.onApprove(left));
  const tick = (id: string) => joined("tick", [id], () => agents.onTick(id));
  const retry = agents.onRetryTask && ((id: string) => joined("retry", [id], () => agents.onRetryTask?.(id)));
  const once = (run: () => unknown) => (twice.current ? undefined : run());

  // Find: a job by its name, who does it, or what it is at
  const looked = query.trim().toLocaleLowerCase(loc);
  const shows = (t: AgentTasksTask) =>
    !looked ||
    [t.title, t.agent.name, t.step, askOf(t.id)?.title].some((w) => w?.toLocaleLowerCase(loc).includes(looked));
  const of = (place: JobPlace, list: readonly AgentTasksTask[]) =>
    filter === "all" || filter === place ? list.filter(shows) : [];
  const turn = of(
    "turn",
    asks.flatMap((a) => jobs.find((t) => t.id === a.task) ?? []),
  );
  const lists = {
    broke: of("turn", broke),
    running: of("running", going),
    waiting: of("waiting", waiting),
    finished: of("finished", agents.finished),
  };
  // an ask's row is its job's: the job's name, and under it what it asks. Its card is on the job's page, so one whose yes
  // is only the card's to give says Review here
  const rows = turn.flatMap((t): ApprovalsAsk[] => {
    const a = askOf(t.id);
    if (!a) return [];
    const { act = "approve" } = a;
    const read = act === "approve" && !!a.card && approvalOnlyOpen(a.card);
    return [{ ...a, title: t.title, detail: a.title, card: undefined, act: read ? "review" : act }];
  });
  const failed = lists.finished.filter((t) => t.tone === "fail").length;
  const others = lists.broke.length + lists.running.length + lists.waiting.length + lists.finished.length;
  // boxes come with two or more that can go together: beside one alone they would only push its face in
  const together = rows.filter((a) => !a.weighty && a.act === "approve").length > 1;
  const placeOf = (t: AgentTasksTask): JobPlace =>
    askOf(t.id)
      ? "turn"
      : t.failure || t.tone === "fail"
        ? "failed"
        : agents.working.includes(t)
          ? "running"
          : agents.finished.includes(t)
            ? "finished"
            : "waiting";
  const current = one ? undefined : open?.id;
  const next = asks.find((a) => a.task !== open?.id);

  // / finds, from anywhere on the page; up and down go through the whole list, from section to section, so they are
  // heard before each section's own list hears them
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || keyTaken(e)) return;
      const by = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
      let to: HTMLElement | null | undefined;
      if (e.key === "/") to = root.current?.querySelector<HTMLElement>(".mu-agent-tasks-app-top input");
      else if (by) {
        const list = (e.target as Element).closest?.(".mu-agent-tasks-app-list");
        const from = list && (e.target as Element).closest("li")?.querySelector<HTMLElement>(ROWS);
        const every = [...(list?.querySelectorAll<HTMLElement>(ROWS) ?? [])];
        // at either end it stays where it is
        if (from) to = every[every.indexOf(from) + by] ?? from;
      }
      if (!to) return;
      e.preventDefault();
      e.stopPropagation();
      focusBy(to);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, []);

  const ways = links || [];
  const labelOf = (l: AgentTasksLink) => l.label ?? words[l.id as "chat"] ?? l.id;
  const nameOf = (l: AgentTasksLink) => (l.pro ? fill(words.pro, { name: labelOf(l) }) : labelOf(l));
  const places: AppFramePlace[] = [
    { id: "tasks", label: words.title, icon: ListTodo },
    ...ways.map((l) => ({ id: l.id, label: nameOf(l), icon: l.icon, href: l.href, foot: true })),
  ];

  const faceOf = (a: AgentTasksWho, size: AgentFaceProps["size"]) => drawn({ size, tint: a.bot, initial: a.id });
  const named = (a: AgentTasksWho) => (a.id === me.id ? words.you : a.name);
  const whose = fill(words.who, { name: named(giver) });
  const pick = (
    <Menu
      pick={whose}
      aria-label={whose}
      side="top"
      trigger={
        phone ? (
          <Key intent="ghost" size={36} icon={faceOf(giver, 24)} label={whose} />
        ) : (
          <Key
            intent="ghost"
            size={36}
            icon={faceOf(giver, 24)}
            iconEnd={<Icon icon={ChevronDown} size={14} />}
            aria-label={whose}
          >
            {named(giver)}
          </Key>
        )
      }
    >
      <MenuRadioGroup value={giver.id} onValueChange={(id) => setPicked(id as string)}>
        {all.map((a) => (
          <MenuRadioItem key={a.id} value={a.id} icon={faceOf(a, 24)} closeOnClick>
            {named(a)}
          </MenuRadioItem>
        ))}
      </MenuRadioGroup>
    </Menu>
  );

  const paged = one && inside && !!open; // the job's own page
  const alone = one || state === "failed"; // one sheet: what could not load has nothing to stand beside it
  const top = (
    <div className="mu-agent-tasks-app-top">
      <div className="mu-agent-tasks-app-name">
        {paged ? (
          <Key
            intent="ghost"
            size={36}
            className="mu-agent-tasks-app-back"
            icon={<Icon icon={ChevronLeft} size={20} />}
            label={words.list}
            onClick={() => {
              setInside(false);
              requestAnimationFrame(() =>
                focusBy(
                  root.current?.querySelector(`[data-task="${job}"], [data-ask="${askOf(job ?? "")?.id}"] button`),
                ),
              );
            }}
          />
        ) : (
          mark != null && <span className="mu-agent-tasks-app-mark">{mark}</span>
        )}
        <span>{words.title}</span>
      </div>
      {!paged && (
        <SearchField
          size={phone ? 36 : 32}
          expanding={phone}
          open={!phone || finding}
          onOpenChange={setFinding}
          value={query}
          onValueChange={(q) => {
            setQuery(q);
            if (q) showDone(true);
          }}
          placeholder={words.find}
          aria-label={words.find}
          end={phone || query ? undefined : <Keycap>/</Keycap>}
        />
      )}
      <div className="mu-agent-tasks-app-end">
        {onThemeChange && !phone && <ThemeSwitch value={theme} onValueChange={onThemeChange} />}
        <UserMenu
          me={me}
          theme={theme}
          onThemeChange={phone ? onThemeChange : undefined}
          onSignOut={onSignOut}
          compact
        />
      </div>
    </div>
  );

  // English days are written the British way round, as its times are
  const day =
    today && dayWords(today, loc.startsWith("en") ? "en-GB" : loc, { weekday: "long", day: "numeric", month: "long" });
  const need = needs ? plural(needs, words.needs, loc) : words.calm;
  const what = going.length ? fill(words.both, { needs: need, runs: plural(going.length, words.runs, loc) }) : need;
  // on a phone the sections under them say how many
  const count = (n: number) => (ready && !phone ? n : undefined);
  const head = (
    <>
      <h1>{fill(words.hello, { name: me.name.split(" ")[0] ?? me.name })}</h1>
      <p>{day && ready ? inked(fill(words.today, { day, what })) : day || "\u00a0"}</p>
      {state !== "failed" && !empty && (
        <Tabs
          variant="panel"
          value={filter}
          onValueChange={(v) => {
            setFilter(v as JobPlace);
            if (v === "finished") showDone(true);
          }}
        >
          <TabList label={words.show}>
            <Tab value="all">{words.all}</Tab>
            <Tab value="turn" count={count(needs)}>
              {words.turn}
            </Tab>
            <Tab value="running" count={count(going.length)}>
              {words.running}
            </Tab>
            <Tab value="waiting" count={count(waiting.length)}>
              {words.waiting}
            </Tab>
            <Tab value="finished" count={count(agents.finished.length)}>
              {words.finished}
            </Tab>
          </TabList>
        </Tabs>
      )}
    </>
  );
  const give = (title: string, who: string) => {
    setKnown(new Set(jobs.map((t) => t.id)));
    return agents.onStart(title, who);
  };
  // refused, nothing came of it: the next job to arrive is not the one you gave
  const notGiven = () => setKnown(undefined);
  const by = (id?: string) => all.find((a) => a.id === id) ?? giver;
  // the first day: a few to pick from, beside the list, or under its words where there is no beside
  const ideas = empty && !!agents.ideas?.length && (
    <div className="mu-agent-tasks-app-body">
      <div className="mu-agent-tasks-app-first">
        <h2>{words.first}</h2>
        <p>{words.firstHint}</p>
      </div>
      <Choices
        of={agents.ideas.map((i) => ({ id: i.title, icon: faceOf(by(i.who), 28) }))}
        onPick={(title) => give(title, by(agents.ideas?.find((i) => i.title === title)?.who).id)}
        onRefused={() => {
          notGiven();
          refused();
        }}
      />
    </div>
  );
  const list = (
    <Moves className="mu-agent-tasks-app-list" job={Object.fromEntries(asks.map((a) => [a.id, a.task]))}>
      {(state === "loading" || (ready && rows.length > 0)) && (
        <ApprovalsBlock
          region={state === "loading" ? "loading" : undefined}
          asks={rows}
          current={(current && askOf(current)?.id) ?? null}
          onOpenChange={(id) => {
            const task = asks.find((a) => a.id === id)?.task;
            if (task) go(task);
          }}
          onAct={(a) => answered(a.id, () => approve([a.id]))}
          onApprove={together ? (ids) => (ids[0] ? answered(ids[0], () => approve(ids)) : undefined) : undefined}
          onActionError={refused}
          face={face}
          even
        />
      )}
      {ready && !empty && !rows.length && !others && (
        <p className="mu-agent-tasks-app-none">
          {!looked && filter === "turn" && <Mark mark="done" />}
          {looked ? words.noMatch : filter === "turn" ? words.calm : words.noneHere}
        </p>
      )}
      {(!ready || empty || others > 0) && (
        <TasksBlock
          region={state === "loading" ? "loading" : undefined}
          loadFailed={state === "failed"}
          loadCode={agents.code}
          onRetry={agents.onRetry}
          working={[...lists.broke, ...lists.running].map(inList)}
          waiting={lists.waiting.map(inList)}
          closed={{ done: lists.finished.length - failed, failed, tasks: lists.finished.map(inList) }}
          closedOpen={fold.open}
          onClosedOpenChange={showDone}
          even
          current={current}
          onOpen={(t) => go(t.id)}
          onRetryTask={retry && ((t) => retry(t.id))}
          onActionError={refused}
          after={(t) =>
            t.agent.id === me.id && (
              <Tick label={fill(words.tick, { title: t.title })} onRun={() => tick(t.id)} onRefused={refused} />
            )
          }
          face={drawn}
          labels={{ onHold: words.waiting, empty: words.none }}
        />
      )}
      {one && ideas}
      {phone && ways.length > 0 && ready && (
        <p className="mu-agent-tasks-app-more">
          <span>{words.more}</span>
          {ways.map((l) => (
            <Link key={l.id} href={l.href} variant="quiet" external rel="noopener">
              {labelOf(l)}
            </Link>
          ))}
        </p>
      )}
    </Moves>
  );
  const box = (
    <PromptComposer
      files={false}
      width="fill"
      start={<span className="mu-agent-tasks-app-pick">{pick}</span>}
      onSend={(text) => give(text, giver.id)}
      onActionError={notGiven}
      labels={{ placeholder: giver.id === me.id ? words.yours : fill(words.give, { name: giver.name }) }}
    />
  );
  const shown = useJob(
    open && {
      job: open,
      place: placeOf(open),
      mine: open.agent.id === me.id,
      ask: askOf(open.id),
      line: agents.answered.findLast((a) => a.task === open.id),
      next: next && jobs.find((t) => t.id === next.task)?.title,
      last: !needs,
      onNext: () => once(() => next && go(next.task)),
      words,
      lead: drawn({ size: 36, tint: open.agent.bot, initial: open.agent.id }),
      face,
      onApprove: (id) => answered(id, () => approve([id])),
      onAnswer: (id, text) => answered(id, () => joined("ask", [id], () => agents.onAnswer(id, text))),
      onSendBack:
        agents.onSendBack &&
        ((id, text) => answered(id, () => joined("ask", [id], () => agents.onSendBack?.(id, text)))),
      onUndo: agents.onUndo && ((id) => once(() => answered(id, () => agents.onUndo?.(id)))),
      onTick: tick,
      onRetry: retry,
      onRefused: refused,
    },
  );

  return (
    <Screen toaster={toaster}>
      <div
        data-slot="agent-tasks-app"
        data-path="/"
        data-view={AGENT_TASKS_APP_ROUTES["/"]}
        {...rest}
        ref={root}
        lang={language}
        data-mu-system
        className={cn("mu-agent-tasks-app", className)}
      >
        <AppFrameBlock
          data={{ title: words.title, places }}
          current="tasks"
          // each way out opens beside the app, never in its place
          renderLink={(p) => (
            <a href={p.href} target="_blank" rel="noopener">
              {p.label}
            </a>
          )}
          top={top}
          // this narrow, one page needs no bar of tabs
          rail={phone ? "" : undefined}
          pageOn="frame"
        >
          <div className="mu-agent-tasks-app-page" data-one={alone || undefined} data-phone={phone || undefined}>
            <div className="mu-agent-tasks-app-sheet" hidden={paged}>
              <div className="mu-agent-tasks-app-over">{head}</div>
              <div className="mu-agent-tasks-app-scroll">{list}</div>
              {state !== "failed" && <div className="mu-agent-tasks-app-foot">{box}</div>}
            </div>
            {(!alone || paged) && (
              <section key={open?.id} className="mu-agent-tasks-app-sheet" aria-label={open?.title}>
                <div className="mu-agent-tasks-app-scroll">
                  {state === "loading" ? <JobBones /> : ideas || shown?.main}
                </div>
                {shown?.foot}
              </section>
            )}
          </div>
        </AppFrameBlock>
      </div>
    </Screen>
  );
}
