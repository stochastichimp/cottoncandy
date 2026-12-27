"use client";
// @mu-release 1.0.0

/* ══ The sample agents ═════════════════════════════════════
   Four agents at a small sweet shop, for the app to work the moment it is installed: Dot on the website, Wren who
   writes, Tally on orders and money, Scout who looks things up. They think of nothing and send nothing: each job is a
   short list of beats below, told by a clock that stops while the tab is hidden, and a reload starts again.

   What a job has made is not theirs to draw: pass `made` and draw it from the job as it stands, or leave it out.

   This is the one file to replace. `useSampleAgents()` returns an `AgentTasks` (its shape is in AgentTasksApp.tsx):
   the lists the app draws, and what a person can do. Return the same from your own agents, a server, a queue, an AI
   SDK chat, and the app needs no other change. */

import { type ReactNode, useEffect, useReducer, useRef } from "react";
import { fill, useWords } from "../../core/language";
import type { PlanStep } from "../../mu-plan-list/PlanList";
import type { AgentTasks, AgentTasksAnswered, AgentTasksAsk, AgentTasksTask, AgentTasksWho } from "./AgentTasksApp";
import { type AgentTasksAppLanguage, usePack } from "./language";

const TEAM = {
  dot: { id: "dot", name: "Dot", bot: "navy" },
  wren: { id: "wren", name: "Wren", bot: "plum" },
  tally: { id: "tally", name: "Tally", bot: "sage" },
  scout: { id: "scout", name: "Scout", bot: "sand" },
} as const satisfies Record<string, AgentTasksWho>;
type Agent = keyof typeof TEAM;

/* the story's words: English here, the others in words/ */
export const SAMPLE_LABELS = {
  // a job: what it is, what it asks, its plan (p) with what each step found (n), its live steps (s) and how it ends
  menu: {
    title: "Put the menu online",
    ask: "Publish the spring menu",
    detail: "3 pages, can be undone",
    p1: "Read the new price list",
    n1: "14 prices",
    p2: "Set the three pages",
    n2: "09:20",
    p3: "Try every link",
    n3: "All 22 work",
    p4: "Publish them",
    s1: "Publishing New flavours",
    s2: "Publishing Gift boxes",
    s3: "Publishing Party tables",
    s4: "Opening all three on a phone",
    done: "3 pages live",
  },
  letter: {
    title: "Write the newsletter",
    ask: "Which opening line?",
    detail: "Two to pick from",
    a1: "Spring is here, and it tastes of pistachio.",
    a2: "Six new flavours. One short season.",
    p1: "Gather this week's news",
    n1: "4 stories",
    p2: "Pick an opening line",
    p3: "Write the rest",
    p4: "Prices checked by you",
    p5: "Lay it out",
    s1: "Writing the rest around it",
    s2: "Laying it out",
    hand: "Check the prices",
    note: "Six prices in the newsletter, all new this week. {name} goes on once they are checked.",
    done: "Ready for Friday",
  },
  boxes: {
    title: "Order the gift boxes",
    ask: "40 gift boxes",
    detail: "Carta, Thursday",
    pay: "Pay",
    from: "From",
    by: "By",
    day: "Thursday",
    with: "Paid with",
    card: "The shop's card",
    check: "Free to cancel until it ships",
    p1: "Count what is left",
    n1: "12 boxes",
    p2: "Ask three makers",
    n2: "$2.15 each",
    p3: "Pay for 40",
    p4: "File the receipt",
    s1: "Paying {name}",
    s2: "Filing the receipt",
    done: "Here on Thursday",
  },
  couriers: {
    title: "Compare five couriers",
    p1: "Pick five that carry food",
    n1: "5 of 11",
    p2: "Read their prices",
    p3: "Write the comparison",
    s1: "Reading {name}'s prices",
    s2: "Writing the comparison",
    done: "{name}, $1.20 less",
  },
  invoices: {
    title: "Match the invoices",
    p1: "Fetch the bank's list",
    n1: "61 lines",
    p2: "Match each invoice",
    n2: "43 of 43",
    p3: "List what is left over",
    n3: "None",
    done: "43 matched",
  },
  photos: {
    title: "Name the new photos",
    ask: "Rename 12 photos",
    detail: "Can be undone",
    p1: "Look at each photo",
    n1: "12",
    p2: "Give them their new names",
    s1: "Giving them their new names",
    done: "12 named",
  },
  suppliers: {
    title: "Tidy the supplier list",
    ask: "Hide two old suppliers",
    detail: "No orders for two years",
    p1: "Look up each one's last order",
    n1: "19",
    p2: "Hide two of them",
    s1: "Hiding them in the list",
    done: "2 hidden",
  },
  dot: {
    idea: "Check every link on the site",
    ask: "Put it on the site",
    p1: "Reading the page",
    p2: "Making the change",
    p3: "Putting it on the site",
    done: "Live now",
  },
  wren: {
    idea: "Write a welcome for new customers",
    ask: "Go on with the first draft",
    p1: "Reading your notes",
    p2: "Writing a first draft",
    p3: "Tidying the draft",
    done: "Draft ready",
  },
  tally: {
    ask: "Save the new figures",
    p1: "Opening the books",
    p2: "Adding it up",
    p3: "Saving the figures",
    done: "Saved",
  },
  scout: {
    idea: "Find three good box makers",
    ask: "Use these four sources",
    p1: "Looking around",
    p2: "Reading what it found",
    p3: "Writing it up",
    done: "Summary ready",
  },
  flowers: "Call the flower shop",
  readsAnswer: "Reading your answer",
  readsChange: "Reading what to change",
  changed: "Changed, nothing paid",
  done: "Done",
  waits: "Waits for you",
  afterTick: "After your tick",
  yours: "Yours",
  yoursNote: "You added this. Tick it when it is done.",
  forWho: "For {name}",
  web: "Website",
  words: "Words",
  money: "Orders and money",
  looks: "Looks things up",
  since: "since {time}",
  of: "{k} of {n}",
  byYou: "By you",
};
type Words = typeof SAMPLE_LABELS;

/** What happens to a job next, `after` so many ms of work. */
type Beat = { after: number } & (
  | { step: string; of?: [number, number]; now?: number }
  | { ask: Omit<AgentTasksAsk, "agent" | "task"> }
  | { hand: string; note: string; now: number }
  | { done: string }
);
export type SampleJob = {
  id: string;
  who: Agent | "me";
  title: string;
  stage: "working" | "waiting" | "finished";
  /** Its live step, how far it is, or the word at its row's end. */
  step?: string;
  of?: [number, number];
  word?: string;
  note?: string;
  /** The plan, each step with what it found, and which step of it is on. */
  plan?: readonly { title: string; note?: string }[];
  now?: number;
  beats: readonly Beat[];
  /** When it started. */
  since?: string;
  /** Your own words in it: an answer it goes on with. */
  said?: string;
  /** A step an agent handed you: the job that waits for it. */
  helps?: string;
};
type State = {
  /** The words it is told in. */
  w: Words;
  jobs: readonly SampleJob[];
  asks: readonly AgentTasksAsk[];
  answered: readonly AgentTasksAnswered[];
  /** What an answer can be taken back to: the ask, its place and its job as it was. */
  kept: Readonly<Record<string, { ask: AgentTasksAsk; at: number; job: SampleJob }>>;
  count: number;
};

type Steps = { [key: string]: string | undefined };
const plan = (of: Steps) =>
  [1, 2, 3, 4, 5].flatMap((n) => {
    const title = of[`p${n}`];
    return title ? [{ title, note: of[`n${n}`] }] : [];
  });

/** What each job does once you have said yes, by its ask. */
const after = ({ menu, letter, boxes, photos, suppliers }: Words): Record<string, readonly Beat[]> => ({
  menu: [
    { after: 0, step: menu.s1, of: [0, 3], now: 3 },
    { after: 2000, step: menu.s2, of: [1, 3] },
    { after: 2200, step: menu.s3, of: [2, 3] },
    { after: 2200, step: menu.s4, of: [3, 3] },
    { after: 2400, done: menu.done },
  ],
  line: [
    { after: 1800, step: letter.s1, now: 2 },
    { after: 4200, hand: letter.hand, note: fill(letter.note, { name: "Wren" }), now: 3 },
    { after: 0, step: letter.s2, now: 4 },
    { after: 4200, done: letter.done },
  ],
  boxes: [
    { after: 0, step: fill(boxes.s1, { name: "Carta" }), now: 2 },
    { after: 3200, step: boxes.s2, now: 3 },
    { after: 3000, done: boxes.done },
  ],
  photos: [
    { after: 0, step: photos.s1, of: [4, 12], now: 1 },
    { after: 1100, step: photos.s1, of: [8, 12] },
    { after: 1100, step: photos.s1, of: [11, 12] },
    { after: 1100, done: photos.done },
  ],
  suppliers: [
    { after: 0, step: suppliers.s1, now: 1 },
    { after: 2600, done: suppliers.done },
  ],
});

/** How it starts. */
const first = (w: Words): State => {
  const { menu, letter, boxes, couriers, invoices } = w;
  const waits = { stage: "waiting", word: w.waits, beats: [] } as const;
  const reads = (name: string) => fill(couriers.s1, { name });
  return {
    w,
    count: 0,
    answered: [],
    kept: {},
    asks: [
      { id: "menu", task: "menu", agent: TEAM.dot, title: menu.ask, detail: menu.detail, act: "approve" },
      {
        id: "line",
        task: "letter",
        agent: TEAM.wren,
        title: letter.ask,
        detail: letter.detail,
        act: "answer",
        choices: [letter.a1, letter.a2],
      },
      {
        id: "boxes",
        task: "boxes",
        agent: TEAM.tally,
        title: boxes.ask,
        amount: "$86",
        detail: boxes.detail,
        weighty: "pay",
        card: {
          action: boxes.pay,
          facts: [
            { label: boxes.from, value: "Carta" },
            { label: boxes.by, value: boxes.day },
            { label: boxes.with, value: boxes.card },
          ],
          checks: [boxes.check],
        },
      },
    ],
    jobs: [
      {
        id: "couriers",
        who: "scout",
        title: couriers.title,
        stage: "working",
        step: reads("Swift"),
        of: [2, 5],
        plan: plan(couriers),
        now: 1,
        since: "09:31",
        beats: [
          { after: 6500, step: reads("Parcel Co"), of: [3, 5] },
          { after: 6500, step: reads("Heron"), of: [4, 5] },
          { after: 6000, step: couriers.s2, of: [5, 5], now: 2 },
          { after: 5000, done: fill(couriers.done, { name: "Heron" }) },
        ],
      },
      {
        id: "invoices",
        who: "tally",
        title: invoices.title,
        stage: "finished",
        word: invoices.done,
        plan: plan(invoices),
        now: 3,
        since: "08:40",
        beats: [],
      },
      { id: "menu", who: "dot", title: menu.title, ...waits, plan: plan(menu), now: 3, since: "09:12" },
      { id: "letter", who: "wren", title: letter.title, ...waits, plan: plan(letter), now: 1, since: "09:04" },
      { id: "boxes", who: "tally", title: boxes.title, ...waits, plan: plan(boxes), now: 2, since: "09:26" },
      { id: "flowers", who: "me", title: w.flowers, ...waits, word: w.yours, note: w.yoursNote },
    ],
  };
};

/** Once your turn is empty: two small ones that can go together. */
const later = ({ waits, photos, suppliers }: Words): Pick<State, "jobs" | "asks"> => {
  const two = [
    ["photos", "dot", photos],
    ["suppliers", "scout", suppliers],
  ] as const;
  return {
    jobs: two.map(([id, who, of]) => ({
      id,
      who,
      title: of.title,
      stage: "waiting",
      word: waits,
      plan: plan(of),
      now: 1,
      beats: [],
    })),
    asks: two.map(([id, who, of]) => {
      return { id, task: id, agent: TEAM[who], title: of.ask, detail: of.detail, act: "approve" };
    }),
  };
};

type Act =
  | { type: "beat" | "tick"; id: string }
  | { type: "yes"; ids: readonly string[] }
  | { type: "words"; id: string; words: string; back?: boolean }
  | { type: "undo"; id: string }
  | { type: "start"; title: string; who: string }
  | { type: "later" }
  | { type: "again"; w: Words };

/** A job after its next beat, and what the beat brings with it. */
function beat(s: State, job: SampleJob): State {
  const [b, ...beats] = job.beats;
  if (!b) return s;
  const put = (next: Partial<SampleJob>, more: Partial<State> = {}): State => ({
    ...s,
    ...more,
    jobs: (more.jobs ?? s.jobs).map((j) => (j.id === job.id ? { ...j, beats, ...next } : j)),
  });
  if ("step" in b) return put({ step: b.step, of: b.of, now: b.now ?? job.now });
  // the last one finished stands first
  if ("done" in b) {
    const s2 = put({ stage: "finished", word: b.done, step: undefined, of: undefined, now: job.plan?.length });
    return { ...s2, jobs: [...s2.jobs.filter((j) => j.id === job.id), ...s2.jobs.filter((j) => j.id !== job.id)] };
  }
  const waits = { stage: "waiting", step: undefined, of: undefined } as const;
  if ("ask" in b) {
    const agent = TEAM[job.who as Agent];
    return put(
      { ...waits, word: s.w.waits, now: 2 },
      { asks: [...s.asks, { ...b.ask, agent, task: job.id } as AgentTasksAsk] },
    );
  }
  const mine: SampleJob = {
    id: `${job.id}-you`,
    who: "me",
    title: b.hand,
    stage: "waiting",
    word: fill(s.w.forWho, { name: TEAM[job.who as Agent].name }),
    note: b.note,
    helps: job.id,
    beats: [],
  };
  return put({ ...waits, word: s.w.afterTick, now: b.now }, { jobs: [mine, ...s.jobs] });
}

/** The asks answered: each becomes a line, and its job goes on with its beats. */
function answer(
  s: State,
  ids: readonly string[],
  how: AgentTasksAnswered["how"],
  next: (job: SampleJob) => Partial<SampleJob>,
) {
  let now = s;
  for (const id of ids) {
    const at = now.asks.findIndex((a) => a.id === id);
    const ask = now.asks[at];
    const job = now.jobs.find((j) => j.id === ask?.task);
    if (!ask || !job) continue;
    const going: SampleJob = { ...job, stage: "working", word: undefined, ...next(job) };
    now = {
      ...now,
      asks: now.asks.filter((a) => a.id !== id),
      answered: [...now.answered, { id, title: ask.title, how, task: job.id }],
      kept: { ...now.kept, [id]: { ask, at, job } },
      // it goes to the end of what runs
      jobs: [...now.jobs.filter((j) => j.id !== job.id), going],
    };
    if (going.beats[0]?.after === 0) now = beat(now, going);
  }
  return now;
}

function next(s: State, act: Act): State {
  const { w } = s;
  switch (act.type) {
    case "again":
      return first(act.w);
    case "later": {
      const more = later(w);
      return { ...s, count: s.count || 1, jobs: [...s.jobs, ...more.jobs], asks: [...s.asks, ...more.asks] };
    }
    case "beat": {
      const job = s.jobs.find((j) => j.id === act.id);
      return job ? beat(s, job) : s;
    }
    case "yes":
      return answer(s, act.ids, "approved", (job) => ({ beats: after(w)[job.id] ?? job.beats }));
    case "words":
      return answer(s, [act.id], act.back ? "declined" : "answered", () =>
        act.back
          ? { step: w.readsChange, beats: [{ after: 4200, done: w.changed }] }
          : { said: act.words, step: w.readsAnswer, beats: after(w)[act.id] ?? [{ after: 4200, done: w.done }] },
      );
    case "undo": {
      const was = s.kept[act.id];
      if (!was) return s;
      const asks = [...s.asks];
      asks.splice(was.at, 0, was.ask);
      const rest = s.jobs.filter((j) => j.id !== was.job.id && j.helps !== was.job.id);
      const waits = rest.findIndex((j) => j.stage === "waiting");
      const jobs = [...rest];
      jobs.splice(waits < 0 ? jobs.length : waits, 0, was.job);
      return { ...s, asks, jobs, answered: s.answered.filter((a) => a.id !== act.id) };
    }
    case "tick": {
      const mine = s.jobs.find((j) => j.id === act.id);
      if (!mine) return s;
      const done: SampleJob = { ...mine, stage: "finished", word: w.byYou };
      const jobs = [done, ...s.jobs.filter((j) => j.id !== mine.id)];
      const job = jobs.find((j) => j.id === mine.helps && j.stage === "waiting");
      if (!job) return { ...s, jobs };
      const going: SampleJob = { ...job, stage: "working", word: undefined };
      return beat({ ...s, jobs: [...jobs.filter((j) => j.id !== job.id), going] }, going);
    }
    case "start": {
      const id = `job-${s.count + 2}`;
      const title = act.title.trim();
      const count = s.count + 1;
      if (!(act.who in TEAM)) {
        const mine: SampleJob = {
          id,
          who: "me",
          title,
          stage: "waiting",
          word: w.yours,
          note: w.yoursNote,
          beats: [],
        };
        return { ...s, count, jobs: [mine, ...s.jobs] };
      }
      const g = w[act.who as Agent];
      const job: SampleJob = {
        id,
        who: act.who as Agent,
        title,
        stage: "working",
        step: g.p1,
        plan: plan(g),
        now: 0,
        beats: [
          { after: 3000, step: g.p2, now: 1 },
          { after: 4200, ask: { id, title: g.ask, detail: w.photos.detail, act: "approve" } },
          { after: 0, step: g.p3, now: 2 },
          { after: 4500, done: g.done },
        ],
      };
      return { ...s, count, jobs: [...s.jobs, job] };
    }
  }
}

const DOES = { dot: "web", wren: "words", tally: "money", scout: "looks" } as const;
type Made = (job: SampleJob) => ReactNode;
/** A job as the app draws it. */
function taskOf(j: SampleJob, me: AgentTasksWho, w: Words, made?: Made): AgentTasksTask {
  return {
    id: j.id,
    title: j.title,
    agent: j.who === "me" ? me : { ...TEAM[j.who], does: w[DOES[j.who]] },
    step: j.step,
    progress: j.of && { value: j.of[0], max: j.of[1] },
    word: j.word,
    note: j.note,
    since: j.since && fill(w.since, { time: j.since }),
    made: made ? made(j) : j.said,
    plan: j.plan?.map(({ title, note }, i) => {
      const now = j.now ?? 0;
      const status: PlanStep["status"] =
        i < now ? "done" : i > now ? "pending" : j.stage === "waiting" ? "waiting" : "current";
      const far = j.of && fill(w.of, { k: j.of[0], n: j.of[1] });
      return { id: title, title, status, note: status === "done" ? note : status === "current" ? far : undefined };
    }),
  };
}

const TEAM_LIST = Object.values(TEAM);
const LATER = "photos"; // the first of the later jobs
const LOOK = 200; // how often the clock looks at the jobs, ms

/** The sample agents, ready for the app's `agents`. `me` is the person whose jobs stand beside theirs; `language` is
 *  the app's own, and its story starts again in it; `made` draws what a job has made so far, once it has. */
export function useSampleAgents(me: AgentTasksWho, language: AgentTasksAppLanguage = "en", made?: Made): AgentTasks {
  const w = useWords(
    "agent-tasks-sample",
    SAMPLE_LABELS,
    usePack(language)?.["agent-tasks-sample"] as Partial<Words> | undefined,
  );
  const [s, act] = useReducer(next, w, first);
  if (s.w !== w) act({ type: "again", w });
  // how long each job has worked towards its next beat
  const worked = useRef(new Map<string, { beats: readonly Beat[]; ms: number }>());
  const shown = useRef(s);
  useEffect(() => {
    shown.current = s;
  });
  const quiet = !s.asks.length && !s.jobs.some((j) => j.id === LATER);
  const busy = quiet || s.jobs.some((j) => j.stage === "working");
  useEffect(() => {
    if (!busy) return;
    let last = performance.now();
    let still = 0;
    const every = setInterval(() => {
      const now = performance.now();
      const ms = Math.min(now - last, 2 * LOOK);
      last = now;
      if (document.hidden) return;
      const { jobs, asks } = shown.current;
      still = asks.length ? 0 : still + ms;
      if (still > 4000 && !jobs.some((j) => j.id === LATER)) return act({ type: "later" });
      const due = jobs.filter((j) => {
        const [b] = j.beats;
        if (j.stage !== "working" || !b) return false;
        const was = worked.current.get(j.id);
        const at = (was?.beats === j.beats ? was.ms : 0) + ms;
        worked.current.set(j.id, { beats: j.beats, ms: at });
        return at >= b.after;
      });
      // one a look, so two jobs never move the list in the same breath
      if (due[0]) act({ type: "beat", id: due[0].id });
    }, LOOK);
    return () => clearInterval(every);
  }, [busy]);

  const at = (stage: SampleJob["stage"]) => s.jobs.filter((j) => j.stage === stage).map((j) => taskOf(j, me, w, made));
  return {
    team: TEAM_LIST,
    working: at("working"),
    waiting: at("waiting"),
    finished: at("finished"),
    asks: s.asks,
    answered: s.answered,
    onStart: (title, who) => act({ type: "start", title, who }),
    onApprove: (ids) => act({ type: "yes", ids }),
    onAnswer: (id, words) => act({ type: "words", id, words }),
    onSendBack: (id, words) => act({ type: "words", id, words, back: true }),
    onUndo: (id) => act({ type: "undo", id }),
    onTick: (id) => act({ type: "tick", id }),
    ideas: (["scout", "wren", "dot"] as const).map((who) => ({ who, title: w[who].idea })),
  };
}
