"use client";
// @mu-release 1.0.0

/* ══ Keys ══════════════════════════════════════════════════
   The keys of a heading, when they change with what it says: "Move them"
   becomes "Undo", "End the test" becomes "Test an outage". Without this
   one key turns into the next where it stands, its words gone before it is,
   and what stood beside it jumps under the pointer.

   Here the key that goes leaves whole, with its words; the one that comes
   rises in its place; the others glide to theirs, on one clock. One that
   stays and says something else (its words in a core-settle `Turn`) keeps
   its ground, which grows or shrinks to them. The keys
   are the page's own and there at once, so a press never waits.

   A person who presses twice means one thing: what has come under the
   pointer since the press doesn't take the second half. The focus of a key
   that goes is handed to the one in its place, with movement off too. */

import "./tokens.css";
import "./keys.css";
import { Component, createRef, type ReactNode } from "react";
import { sendTo, trip } from "./glide";
import { focusBy } from "./input";
import { stillAt } from "./motion";
import { framesOf, TRAVEL } from "./settle";

const [LEAVE, COME, BEAT] = [130, 300, 110]; // ms: a key goes, the others glide, one comes when that one is all but gone
const TWICE = 500; // ms: the second half of a double press comes within it
const EVEN = "cubic-bezier(0.42, 0, 0.58, 1)";
const HOLD = "backwards"; // a start is held through its delay
const BOTH = "both";
const SOFT = "linear"; // the trip is in the keyframes

export type KeysProps = {
  /** Which keys they are: another one when a key comes, goes or says something else. */
  at: string | number;
  /** What holds them turns at this same moment and brings them along (a page in a `Dissolve`): they don't move by
   *  themselves. */
  carried?: boolean;
  /** The keys, each with a `key` of its own: one that stays keeps it, one that comes or goes has another. */
  children: ReactNode;
};
type Stood = { el: HTMLElement; box: DOMRect; seen: string };
const boxOf = (el: Element) => el.getBoundingClientRect();

/* several headings that change at one press go through it step by step together, a step of reading, then one of writing,
   so the page is laid out twice, however many they are */
const rounds: Generator[] = [];
const together = (round: Generator) => {
  if (rounds.push(round) > 1) return;
  queueMicrotask(() => {
    for (let left = rounds.splice(0); left[0]; ) left = left.filter((one) => !one.next().done);
  });
};

/** The keys of a heading: one goes with its words, one comes, and those that stay glide. */
export class Keys extends Component<KeysProps> {
  root = createRef<HTMLSpanElement>();
  runs: Animation[] = [];
  press = { x: 0, y: 0, at: Number.NEGATIVE_INFINITY };
  every() {
    return [...(this.root.current?.children ?? [])].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && !el.classList.contains("mu-keys-out"),
    );
  }
  override getSnapshotBeforeUpdate(was: KeysProps) {
    if (was.at === this.props.at) return null;
    const keys = this.every().map((el): Stood => ({ el, box: boxOf(el), seen: getComputedStyle(el).opacity }));
    return { keys, focus: keys.findIndex(({ el }) => el.contains(document.activeElement)) };
  }
  override componentDidUpdate(_: KeysProps, __: unknown, old: { keys: Stood[]; focus: number } | null) {
    if (old) together(this.round(old));
  }
  *round(old: { keys: Stood[]; focus: number }) {
    const root = this.root.current;
    if (!root) return;
    const now = this.every();
    // out of the window nothing is seen to move, and measuring it lays the page out again
    const unseen = !!old.keys.length && old.keys.every(({ box }) => box.bottom < 0 || box.top > innerHeight);
    const still = unseen || this.props.carried || stillAt(root);
    for (const run of this.runs.splice(0)) run.cancel();
    yield;
    // one that says something longer or shorter: its ground goes along, and its neighbours with it
    const pairs = now.map((el) => ({ el, was: old.keys.find((k) => k.el === el)?.box, to: boxOf(el) }));
    yield;
    for (const { el, was, to } of pairs)
      if (!still && was && Math.abs(to.width - was.width) >= 0.5)
        this.runs.push(
          el.animate([{ width: `${was.width}px` }, { width: `${to.width}px` }], { duration: COME, easing: TRAVEL }),
        );
    yield;
    for (const one of pairs) one.to = boxOf(one.el);
    const near = boxOf(now[0]?.offsetParent ?? root.parentElement ?? root);
    yield;
    for (const { el, box, seen } of old.keys) {
      if (still || el.isConnected) continue;
      const out = el.cloneNode(true) as HTMLElement;
      for (const one of [out, ...out.querySelectorAll("[id]")]) one.removeAttribute("id");
      out.classList.add("mu-keys-out");
      out.ariaHidden = "true";
      out.inert = true;
      out.style.cssText += `;left:${box.x - near.x}px;top:${box.y - near.y}px;width:${box.width}px;height:${box.height}px`;
      root.prepend(out);
      out.animate([{ opacity: seen }, { opacity: 0 }], { duration: LEAVE, easing: EVEN, fill: BOTH }).onfinish = () =>
        out.remove();
    }
    const wait = TWICE - (performance.now() - this.press.at);
    for (const { el, was, to } of pairs) {
      const [dx, dy] = was ? [was.x - to.x, was.y - to.y] : [0, 0];
      if (was && !dx && !dy) continue;
      if (!still) {
        const [x, y] = [trip(dx), trip(dy)];
        for (const one of [x, y]) {
          one.to = Number.NaN;
          sendTo(one, 0, COME / 1000);
        }
        this.runs.push(
          el.animate(was ? framesOf(x, y, COME / 1000) : [{ opacity: 0 }, {}], {
            duration: COME,
            delay: was ? 0 : BEAT,
            easing: was ? SOFT : TRAVEL,
            fill: HOLD,
          }),
        );
      }
      // where it stood, where it goes and all it passes
      const { x, y } = this.press;
      const under =
        x >= to.x + Math.min(0, dx) && x <= to.right + Math.max(0, dx) && y >= to.y - 8 && y <= to.bottom + 8;
      if (wait <= 0 || !under) continue;
      el.style.pointerEvents = "none";
      setTimeout(() => {
        el.style.pointerEvents = "";
      }, wait);
    }
    const left = old.focus >= 0 && !old.keys[old.focus]?.el.isConnected && document.activeElement === document.body;
    if (left) focusBy(now[old.focus] ?? now.at(-1));
  }
  override render() {
    return (
      <span
        ref={this.root}
        data-mu-system="core"
        className="mu-keys"
        onPointerDownCapture={(e) => {
          this.press = { x: e.clientX, y: e.clientY, at: performance.now() };
        }}
      >
        {this.props.children}
      </span>
    );
  }
}
