"use client";
// @mu-release 1.0.0

/* ══ cottoncandy core: move history ════════════════════════
   Installed once, at components/mu/system/core/move-history.ts. The last
   moves a person made by hand, by keys or by a menu (a board's cards, a
   list's rows), taken back and made again.

   useMoveHistory(root, { keep, run }) keeps up to `keep` landed moves
   (0, the default: it keeps none and hears no key). ⌘Z or Ctrl+Z takes
   the last one back; ⇧⌘Z, Ctrl+Shift+Z or Ctrl+Y makes it again. The
   keys are heard on the part's own root, and on the page only where what
   held the focus in it is gone (a column hidden, a rule removed), while
   no input method composes, focus is out of every field and no handler
   took the key first. A new move forgets what was taken back.

   The host plays each one: run(move, back) moves it the other way (back)
   or the same way again, through its own path, so its refusal still
   decides. It returns what to say (the core says it, after "Undone." or
   "Redone."), true when there is nothing to say, false when it was
   refused (the move is forgotten, never offered again), or nothing when
   it cannot now (a carry is up: the move is kept). A move pushed while
   one plays is the play itself, and is not kept twice. */

import { type RefObject, useEffect, useRef } from "react";
import { announce } from "./announcer/Announcer";
import { keyTaken } from "./input";
import { useWords } from "./language";
import { useLatest } from "./motion";

/** What is said before a played move's own words, unless `labels` says otherwise: {move} is what run returned. */
export const MOVE_HISTORY_LABELS = { undone: "Undone. {move}", redone: "Redone. {move}" };

export type MoveHistoryLabels = Partial<typeof MOVE_HISTORY_LABELS>;

export type MoveHistoryOptions<M> = {
  /** How many moves it keeps; 0 (the default) keeps none and hears no key. */
  keep?: number;
  /** Play a move back (`back`) or again: the words to say, true (done, nothing to say), false (refused: it is
   *  forgotten) or nothing (not now: it is kept). */
  run: (move: M, back: boolean) => string | boolean | undefined;
  labels?: MoveHistoryLabels;
};

/** Which way a key plays the history: ⌘Z or Ctrl+Z "undo"; ⇧⌘Z, Ctrl+Shift+Z or Ctrl+Y "redo"; null for any other
 *  key, a key in a field or while an input method composes, or one another handler took. */
export function historyKey(e: KeyboardEvent): "undo" | "redo" | null {
  if (e.altKey || !(e.metaKey || e.ctrlKey) || keyTaken(e, { layers: false })) return null;
  const k = e.key.toLowerCase();
  if (k === "z") return e.shiftKey ? "redo" : "undo";
  return k === "y" && e.ctrlKey && !e.metaKey && !e.shiftKey ? "redo" : null;
}

/** The last `keep` moves, taken back and made again by ⌘Z and ⇧⌘Z on `root`. push(move) after each landed move. */
export function useMoveHistory<M>(root: RefObject<HTMLElement | null>, options: MoveHistoryOptions<M>) {
  const opts = useLatest(options);
  const words = useLatest(useWords("core-move-history", MOVE_HISTORY_LABELS, options.labels));
  const mem = useRef({ past: [] as M[], next: [] as M[], playing: false });
  const held = useRef<Node | null>(null);
  const keep = options.keep ?? 0;

  const push = (move: M) => {
    const m = mem.current;
    const most = opts.current.keep ?? 0;
    if (m.playing || most <= 0) return;
    m.past = [...m.past, move].slice(-most);
    m.next = [];
  };

  // one step: the last from one stack played, and on to the other once it is done
  const play = (back: boolean) => {
    const m = mem.current;
    const from = back ? m.past : m.next;
    const move = from[from.length - 1];
    if (move === undefined) return false;
    m.playing = true;
    let done: string | boolean | undefined;
    try {
      done = opts.current.run(move, back);
    } finally {
      m.playing = false;
    }
    if (done === undefined) return false;
    from.pop();
    if (done === false) return false;
    (back ? m.next : m.past).push(move);
    const { undone, redone } = words.current;
    if (typeof done === "string") announce(root.current, (back ? undone : redone).replace("{move}", done));
    return true;
  };

  useEffect(() => {
    const el = root.current;
    if (!el || keep <= 0) return;
    const onKey = (e: KeyboardEvent) => {
      const way = historyKey(e);
      if (!way) return;
      const m = mem.current;
      if (!(way === "undo" ? m.past : m.next).length) return;
      e.preventDefault();
      play(way === "undo");
    };
    const onFocus = (e: FocusEvent) => {
      held.current = e.target as Node;
    };
    // what held the focus went with the move itself: the page has it now, and the key is still this part's
    const onLost = (e: KeyboardEvent) => {
      const doc = el.ownerDocument;
      if (e.target === doc.body && held.current && !held.current.isConnected) onKey(e);
    };
    el.addEventListener("keydown", onKey);
    el.addEventListener("focusin", onFocus);
    el.ownerDocument.addEventListener("keydown", onLost);
    return () => {
      el.removeEventListener("keydown", onKey);
      el.removeEventListener("focusin", onFocus);
      el.ownerDocument.removeEventListener("keydown", onLost);
    };
  });

  return {
    push,
    /** Take the last move back: true when one was. */
    undo: () => play(true),
    /** Make the last taken-back move again: true when one was. */
    redo: () => play(false),
    /** Forget every move. */
    clear: () => {
      mem.current = { past: [], next: [], playing: false };
    },
  };
}
