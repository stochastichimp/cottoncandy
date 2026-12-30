"use client";
// @mu-release 1.0.0
/* One answer at a time for each record, wherever it is pressed: a yes in a list, on the record's own page and in a bar
   over them all are one press. While the answer is out, every other press on that record waits with it. */

import { useCallback, useLayoutEffect, useRef } from "react";
import { type ActionOptions, settle, thenable, useAction } from "./action";

/** `once(kind, ids, run)`: runs `run` with the ids that aren't on their way, and hands its answer on; with none left,
 *  the answer that is out, so a key pressed second is busy until the first one lands. `kind` keeps two sorts of record
 *  with one id apart ("ask", "task"). */
export function useOnce() {
  const out = useRef(new Map<string, unknown>());
  return useCallback((kind: string, ids: readonly string[], run: (left: string[]) => unknown) => {
    const at = (id: string) => `${kind} ${id}`;
    const left = ids.filter((id) => !out.current.has(at(id)));
    if (!left.length) return ids[0] === undefined ? undefined : out.current.get(at(ids[0]));
    const sent = run(left);
    if (!thenable(sent)) return sent;
    for (const id of left) out.current.set(at(id), sent);
    const back = () => {
      for (const id of left) out.current.delete(at(id));
    };
    settle(() => sent, back, back);
    return sent;
  }, []);
}

const TWICE = 500;

/** Where the next record opens in the place of the one that was answered, its key stands under the same finger. Asked
 *  with a record's id as its key is pressed, this is false for a second press this soon after another's answer: that
 *  press was the last one's, never the next one's unread. `still` says whether the last one is there yet (a list of
 *  keys, where another row may be pressed as fast as you like). */
export function useFresh(still?: (id: string) => boolean) {
  const last = useRef({ id: "", at: Number.NEGATIVE_INFINITY });
  return (id: string) => {
    const { id: was, at } = last.current;
    const now = performance.now();
    if (was !== id && now - at < TWICE && !still?.(was)) return false;
    last.current = { id, at: now };
    return true;
  };
}

/** Both, for a page where the next one opens as this one is answered: `answer(id, run, done)`. `done` hears once that it
 *  went, and never of a press that wasn't sent. */
export function useAnswers(still?: (id: string) => boolean) {
  const once = useOnce();
  const fresh = useFresh(still);
  return (id: string, run: () => unknown, done?: () => void) => {
    if (!fresh(id)) return;
    let mine = false;
    const sent = once("", [id], () => {
      mine = true;
      return run();
    });
    if (mine && done) settle(() => sent, done, Boolean);
    return sent;
  };
}

/** useAction for a key that stays as another record comes under it (`of`, its id): the key is let go then, and what was
 *  sent for the last one still answers there. */
export function useActionOf<A extends unknown[]>(
  of: string | undefined,
  fn: ((...args: A) => unknown) | undefined,
  options?: ActionOptions,
) {
  const action = useAction(fn, options);
  const { reset } = action;
  const was = useRef(of);
  useLayoutEffect(() => {
    if (was.current !== of) reset();
    was.current = of;
  }, [of, reset]);
  return action;
}
