"use client";
// @mu-release 1.0.0
/* ══ cottoncandy core: the answer and its act ══════════════
   Installed once, at components/mu/system/core/answer.tsx. The two ends
   of a card that answers one question: the answer over the picture, in
   a sentence and a line, and the one act under it, in what it does, one
   quiet line, and one key.

   The act runs through the core action (busy, a refusal said in place),
   and minds what a pair of keys that take turns needs: Undo stands where
   Approve stood, so the second click of a double click is never its
   press, and focus goes on to the key that took the place of the one
   pressed.

   It holds no words of its own. `Turns` is the chart base's two places
   (useFlip) for whatever a value draws. The item's root is the container
   its narrow layout reads. The page that explains it is answer.md. */

import "./tokens.css";
import "./answer.css";
import { type MouseEvent, type ReactNode, type RefObject, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useAction } from "./action";
import { useFlip } from "./chart";
import { focusBy } from "./input";
import { Key } from "./key/Key";
import { Bone } from "./skeleton/Skeleton";
import { SwapSlot } from "./swap-slot/SwapSlot";

export type TurnsProps<T> = {
  /** What stands here: a new one changes places with the last. */
  k: string;
  /** Which words of it: a new one with the same `k` changes them where they stand, as a count does. */
  id?: string;
  value: T;
  className?: string;
  children: (value: T) => ReactNode;
};

/** Two places that take turns, for whatever a value draws. */
export function Turns<T>({ k, id = k, value, className, children }: TurnsProps<T>) {
  const [last, setLast] = useState({ k, id, n: 0 });
  const now = last.id === id ? last : { k, id, n: last.n + (last.k === k ? 1 : 0) };
  if (now !== last) setLast(now);
  const s = useFlip(value, id, now.n);
  return (
    <SwapSlot className={cn("mu-answer-turn", className)}>
      <div data-on={!s.on || undefined}>{children(s.a)}</div>
      <div data-on={!!s.on || undefined}>{children(s.b)}</div>
    </SwapSlot>
  );
}

export type AnswerProps = {
  /** The answer in one sentence ("The price tool broke at 14:11"), and the one line under it. */
  title: string;
  line: string;
  /** Which answer it is: while it stays, new figures in the title change where they stand. Left out, its words. */
  k?: string;
  className?: string;
};

/** The answer, over the picture. */
export function Answer({ title, line, k = title, className }: AnswerProps) {
  return (
    <div className={cn("mu-answer", className)}>
      <Turns k={k} id={title} value={title}>
        {(words) => <p className="mu-answer-title">{words}</p>}
      </Turns>
      <Turns k={line} value={line}>
        {(words) => <p className="mu-answer-line">{words}</p>}
      </Turns>
    </div>
  );
}

/** The answer's shape while its card loads. */
export function AnswerBones() {
  return (
    <div className="mu-answer">
      <div className="mu-answer-title">
        <Bone width="min(13rem, 70%)" height={16} />
      </div>
      <div className="mu-answer-line">
        <Bone width="min(18rem, 90%)" />
      </div>
    </div>
  );
}

export type ActProps = {
  /** Which act stands here ("fix", "approved"): a new one takes the last one's place, its key's focus with it. */
  k: string;
  /** What it does, or what was done ("Read prices as numbers"), and one quiet line. */
  title: string;
  hint?: string;
  /** Its one key; left out, there is none. A promise from `onAct` keeps it busy. */
  action?: { words: string; solid?: boolean; onAct: () => unknown };
  /** Said in the line's place when the host refuses. */
  refused: string;
  /** The item's root, where a refusal is said. */
  root: RefObject<HTMLElement | null>;
  /** Where focus goes when the next act has no key: a selector in the root. */
  after?: string;
  className?: string;
};

/** The one act, under the picture. */
export function Act({ k, title, hint, action, refused, root, after, className }: ActProps) {
  const foot = useRef<HTMLDivElement>(null);
  const run = useAction(action?.onAct, { root, words: { failed: refused } });
  const { failed, reset } = run;
  const held = useRef(false);
  // the second click of a double click, or Enter still held, is never the next key's press
  const last = useRef(-1000);
  const press = (e: MouseEvent) => {
    const quick = e.timeStamp - last.current < 600;
    last.current = e.timeStamp;
    if (quick) return;
    held.current = !!foot.current?.contains(document.activeElement);
    run.run();
  };
  // the key that was pressed leaves with its words: focus goes on to the one that takes its place
  const acted = useRef(k);
  useEffect(() => {
    if (acted.current === k) return;
    acted.current = k;
    reset(); // an answer still out, or a refusal, is about the key that was here
    if (!held.current) return;
    held.current = false;
    const at = document.activeElement;
    if (at && at !== document.body && !root.current?.contains(at)) return;
    focusBy(foot.current?.querySelector("button") ?? (after ? root.current?.querySelector(after) : undefined));
  }, [k, reset, root, after]);
  const key = { size: 36, busy: run.busy, onClick: press, className: "mu-answer-key" } as const;
  return (
    <div ref={foot} className={cn("mu-answer-act", className)}>
      <Turns
        k={`${k}${failed}`}
        id={`${title}${hint ?? ""}${failed}`}
        value={[title, failed ? refused : hint] as const}
      >
        {([title, hint]) => (
          <>
            <p className="mu-answer-ask">{title}</p>
            {hint && <p className="mu-answer-hint">{hint}</p>}
          </>
        )}
      </Turns>
      {action &&
        (action.solid ? (
          <Key key={k} intent="solid" {...key}>
            {action.words}
          </Key>
        ) : (
          <Key key={k} {...key}>
            {action.words}
          </Key>
        ))}
    </div>
  );
}
