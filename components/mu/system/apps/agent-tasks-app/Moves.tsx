"use client";
// @mu-release 1.0.0

/* The list's one motion: when a job changes section (you said yes, and Your turn's row is Running's), its row travels
   there, over the rest, and what is under it makes room at the same pace. It reads where everything stands just before
   React draws and plays from there, so a change that comes in on the way goes on from what is on screen. With less
   motion asked for, the core's times are 0 and nothing here runs. */

import { Component, type ComponentProps, createRef } from "react";
import "../../core/tokens.css";
import { durationOf } from "../../core/motion";

/* what moves: the sections, the asks and the jobs */
const ITEMS = ".mu-tasks-block-section, [data-ask], [data-task], .mu-agent-tasks-app-more, .mu-empty-view";
/* what grows: it holds the items, and the page under it follows its height */
const BOXES = ".mu-approvals-block";

/* a quarter longer than the core's own grow, and slow at both ends, so the eye goes with the row */
const LONG = 1.25;
const EASE = "cubic-bezier(0.5, 0, 0.15, 1)";

/** Each ask's job, so its row in Your turn and in Running is one thing. */
type JobOf = Readonly<Record<string, string>>;
type Look = { at: Map<string, DOMRect>; tall: Map<string, number>; in: Map<string, string>; said: string };

const sectionOf = (el: Element) => el.closest("section[aria-label]")?.getAttribute("aria-label") ?? "";
/** One name for a thing before and after it is drawn again. */
const nameOf = (el: HTMLElement, job: JobOf) => {
  const id = el.dataset.task ?? job[el.dataset.ask ?? ""];
  return id ? `task ${id}` : `${el.classList[0]} ${sectionOf(el)}`;
};
/** A job's row is its list item: the key after it goes with it. */
const bodyOf = (el: HTMLElement) => (el.dataset.task ? (el.closest("li") ?? el) : el);
const all = (root: Element, of: string) => [...root.querySelectorAll<HTMLElement>(of)];

function look(root: Element, job: JobOf): Look {
  const at = new Map<string, DOMRect>();
  const inside = new Map<string, string>();
  for (const el of all(root, ITEMS)) {
    const box = bodyOf(el).getBoundingClientRect();
    // a row folded away stood nowhere
    if (box.width) at.set(nameOf(el, job), box);
    inside.set(nameOf(el, job), sectionOf(el));
  }
  const tall = new Map(all(root, BOXES).map((el) => [nameOf(el, job), el.getBoundingClientRect().height]));
  // what stands where: the same words, nothing to play
  return { at, tall, in: inside, said: [...inside].join("|") };
}

type MovesProps = ComponentProps<"div"> & { job: JobOf };

export class Moves extends Component<MovesProps> {
  root = createRef<HTMLDivElement>();
  going: Animation[] = [];

  getSnapshotBeforeUpdate(was: MovesProps) {
    return this.root.current && look(this.root.current, was.job);
  }

  componentDidUpdate(_props: unknown, _state: unknown, was: Look | null) {
    const root = this.root.current;
    const { job } = this.props;
    if (!root || !was || look(root, job).said === was.said) return;
    for (const a of this.going) a.cancel();
    this.going = [];
    const ms = durationOf(root, "--mu-grow") * LONG;
    if (!ms) return;
    const play = (el: HTMLElement, frames: Keyframe[]) => {
      const a = el.animate(frames, { duration: ms, easing: EASE });
      this.going.push(a);
      return a;
    };
    // the boxes first, from the height they had: what follows is measured with them there
    for (const el of all(root, BOXES)) {
      const from = was.tall.get(nameOf(el, job));
      const to = el.getBoundingClientRect().height;
      if (from && Math.abs(from - to) >= 1) play(el, [{ height: `${from}px` }, { height: `${to}px` }]);
    }
    // every place is read before anything is moved; a thing inside one that moves goes the rest of its own way
    const now = all(root, ITEMS).map((el) => ({ el, body: bodyOf(el), to: bodyOf(el).getBoundingClientRect() }));
    const moved = new Map<Element, number>();
    for (const { el, body, to } of now) {
      const from = was.at.get(nameOf(el, job));
      if (!from) {
        // a section new to the page: its head comes, and each row in it goes its own way
        const head = body.matches(".mu-tasks-block-section") ? body.querySelector<HTMLElement>(":scope > *") : body;
        if (head) play(head, [{ opacity: 0 }, { opacity: 1 }]);
        continue;
      }
      const section = body.parentElement?.closest<HTMLElement>(".mu-tasks-block-section");
      const y = from.top - to.top - ((section && moved.get(section)) || 0);
      if (body !== section) moved.set(body, from.top - to.top);
      if (Math.abs(y) < 0.5) continue;
      const flies = nameOf(el, job).startsWith("task ") && was.in.get(nameOf(el, job)) !== sectionOf(el);
      const go = play(body, [{ transform: `translateY(${y}px)` }, { transform: "none" }]);
      if (!flies) continue;
      // from one section to another it goes over everything, on a paper of its own
      const over = section ? [body, section] : [body];
      for (const x of over) x.dataset.over = "";
      go.onfinish = go.oncancel = () => {
        for (const x of over) delete x.dataset.over;
      };
    }
  }

  componentWillUnmount() {
    for (const a of this.going) a.cancel();
  }

  render() {
    const { job: _job, ...rest } = this.props;
    return <div {...rest} ref={this.root} />;
  }
}
