"use client";
// @mu-release 1.0.0
/* The keys of a list, each on a record of its own. core/action's useAction is one key's: a second press while one is
   out does nothing, which is right for the same record and wrong for another. Here each record has its own answer: a
   press on another goes at once, the same one again does nothing, and only its own key waits. */

import { useCallback, useRef, useState } from "react";
import { type ActionOptions, settle, useAction } from "./action";
import { useFollow } from "./held-draft";
import { useLatest } from "./motion";

export type EachAction<A extends unknown[]> = {
  /** Runs it for one record; resolves true once it is done, false when refused or already out for that one. */
  run: (...args: A) => Promise<boolean>;
  /** Whether that record's answer is out: its key's `busy`. */
  busyOn: (of: string) => boolean;
  /** Whether any is out. */
  busy: boolean;
};

const idOf = (about: unknown) =>
  typeof about === "string" ? about : ((about as { id?: string } | null)?.id ?? JSON.stringify(about));

/** `useEach(fn, options, of)`: useAction for every row of a list. `of` names the record a run is about: its first
 *  argument (an id, or a record by its `id`) unless you say. A refusal is said and handed to `onError`, as useAction's is. */
export function useEach<A extends unknown[]>(
  fn: ((...args: A) => unknown) | undefined,
  options: ActionOptions = {},
  of: NoInfer<(...args: A) => string> = (...[about]) => idOf(about),
): EachAction<A> {
  const out = useRef(new Set<string>());
  const [, draw] = useState(0);
  // what a refusal says, and who hears of it, is useAction's own
  const { run: refuse } = useAction((error: unknown) => {
    throw error;
  }, options);
  const latest = useLatest({ fn, of });
  const run = useCallback(
    (...args: A) =>
      new Promise<boolean>((resolve) => {
        const { fn: act, of: name } = latest.current;
        const id = name(...args);
        if (!act || out.current.has(id)) return resolve(false);
        const end = (ok: boolean) => {
          if (out.current.delete(id)) draw((n) => n + 1);
          resolve(ok);
        };
        const waits = settle(
          () => act(...args),
          () => end(true),
          (error) => {
            end(false);
            void refuse(error);
          },
        );
        if (waits) {
          out.current.add(id);
          draw((n) => n + 1);
        }
      }),
    [latest, refuse],
  );
  return { run, busyOn: (id) => out.current.has(id), busy: out.current.size > 0 };
}

/** `turn(kind, ids, to, run, done)`: one change after another, for a list that says each and offers one Undo. Another
 *  goes once the one before it has its answer, so none is lost; the last one asked for the same ids, again, does nothing.
 *  `run` answers whether it went (useAction's `run`), and then `done` says so. */
export function useTurns() {
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const asked = useRef(new Map<string, string>());
  return useCallback(function turn<R>(
    kind: string,
    ids: readonly string[],
    to: unknown,
    run: () => Promise<R>,
    done?: (went: R) => unknown,
  ) {
    const of = `${kind} ${ids}`;
    const what = JSON.stringify([to]);
    if (asked.current.get(of) !== what) {
      asked.current.set(of, what);
      line.current = line.current
        .then(run)
        .then((ok) => ok && done?.(ok))
        .finally(() => {
          if (asked.current.get(of) === what) asked.current.delete(of);
        });
    }
    return line.current;
  }, []);
}

/** One value your app keeps, sent each time it is set (a list of tags): `[now, set]`. What is set shows at once and goes
 *  after the one before it; a refused one goes back to where your app has it. */
export function useSent<T>(saved: T, fn: (to: T) => unknown, options: ActionOptions = {}) {
  const [now, put] = useFollow(saved);
  const { run } = useAction(fn, options);
  const turn = useTurns();
  const set = (to: T) => {
    put(to);
    void turn("", [], to, async () => (await run(to)) || put(saved));
  };
  return [now, set] as const;
}
