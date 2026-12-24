"use client";
// @mu-release 1.0.0
/* ══ cottoncandy core: the action ══════════════════════════
   Installed once, at components/mu/system/core/action.ts. The one way a
   system part runs what a person pressed when the host's answer may come
   later: a value, a throw or any thenable (a promise from any library).
   A second press while it is out does nothing; a refusal sets `failed`,
   is said politely through the block's announcer and is handed to
   onError, never rethrown; an answer that lands after the part has gone,
   or while it is hidden, frees the key and says what happened, but nothing
   is said or shown (a refusal still reaches onError). No toast and no
   optimistic layer: what was there stays until the answer says
   otherwise. The page that explains it is action.md. */

import { type RefObject, useCallback, useEffect, useRef, useState } from "react";
import { announce } from "./announcer/Announcer";
import { useWords } from "./language";
import { useLatest } from "./motion";

/** The words an action says: `failed` is read politely when the host refuses; `{reason}` in it is the reason the
 *  refusal gave (`reasonOf`). */
export type ActionWords = { failed: string };
/** Its words, for a language pack ("core-action"). */
export const ACTION_WORDS: ActionWords = { failed: "That didn't work. Nothing changed." };

/** The words a refusal gave: an Error's message or a plain string, else none (""). */
export const reasonOf = (error: unknown) =>
  (error instanceof Error ? error.message : typeof error === "string" ? error : "").trim();

/** A promise from any library: anything with a `then`. */
export const thenable = (r: unknown): r is PromiseLike<unknown> =>
  (typeof r === "object" || typeof r === "function") &&
  r !== null &&
  typeof (r as PromiseLike<unknown>).then === "function";

/** Runs `fn` and hands its answer on: `done(value, waited)` at once for a value, or when a thenable resolves;
 *  `refused(error)` for a throw or a refusal. Never throws. True while it waits on a thenable. For a part that keeps
 *  more than one action out at once (a row each, the latest switch); one key at a time is `useAction`. */
export function settle<T>(
  fn: () => T,
  done: (value: Awaited<T>, waited: boolean) => void,
  refused: (error: unknown) => void,
): boolean {
  let r: unknown;
  try {
    r = fn();
  } catch (error) {
    refused(error);
    return false;
  }
  if (!thenable(r)) {
    done(r as Awaited<T>, false);
    return false;
  }
  // a thenable is adopted, so one whose own then throws is a refusal too
  Promise.resolve(r).then((value) => done(value as Awaited<T>, true), refused);
  return true;
}

export type ActionOptions = {
  /** A refusal (a throw or a refused thenable) is handed here, once; never rethrown. */
  onError?: (error: unknown) => unknown;
  /** The words it says (`failed`, read politely on a refusal). */
  words?: Partial<ActionWords>;
  /** The element it speaks from: the part's root, so the words go through its block's announcer. */
  root?: RefObject<Element | null>;
};

export type Action<A extends unknown[]> = {
  /** Runs the action; resolves true once it is done (false when refused or locked), hidden or gone meanwhile too. Never rejects. */
  run: (...args: A) => Promise<boolean>;
  /** Waiting on the host's thenable: write `data-busy` and `aria-busy` (core/states.md). */
  busy: boolean;
  /** The last run was refused, until the next run or `reset()`: the part's `failed` state (core/states.md). */
  failed: boolean;
  /** Back to where it stood: not failed, free to press; an answer still out is dropped (a refusal still reaches
   *  onError). */
  reset: () => void;
};

/** One key's action: a second press while it is out does nothing; a refusal sets `failed`, is said and handed to
 *  `onError`; an answer after unmount says nothing, and still frees the key and answers run(). */
export function useAction<A extends unknown[] = []>(
  fn: ((...args: A) => unknown) | undefined,
  options: ActionOptions = {},
): Action<A> {
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  // the run that is out (0: none); an answer from any other (one out before a reset) is dropped
  const out = useRef(0);
  const runs = useRef(0);
  const alive = useRef(false);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);
  const W = useWords("core-action", ACTION_WORDS);
  const latest = useLatest({ fn, plain: W.failed, ...options });
  const run = useCallback(
    (...args: A) =>
      new Promise<boolean>((resolve) => {
        const act = latest.current.fn;
        if (out.current || !act) return resolve(false);
        const id = ++runs.current;
        setFailed(false);
        /* the lock and busy follow the run: whichever answer is this run's frees them, even while the part is hidden
           (its effects cleaned up, its state kept) or gone, and run() answers with what really happened (a host that
           approved while the part was hidden is approved); what it says and shows (failed, the words) only while it
           is here. True while this run is still the one out (or it never waited) */
        let waited = false;
        const own = () => {
          const ours = !waited || out.current === id;
          if (ours && waited) {
            out.current = 0;
            setBusy(false);
          }
          return ours;
        };
        const waits = settle(
          () => act(...args),
          () => resolve(own()),
          (error) => {
            const { onError, words, root, plain } = latest.current;
            if (own() && alive.current) {
              setFailed(true);
              const said = (words?.failed ?? plain).replace("{reason}", reasonOf(error)).trim();
              announce(root?.current ?? null, said);
            }
            // answered first, so an onError that throws never leaves run() hanging or rejected; its throw is reported
            resolve(false);
            try {
              onError?.(error);
            } catch (thrown) {
              queueMicrotask(() => {
                throw thrown;
              });
            }
          },
        );
        if (waits) {
          waited = true;
          out.current = id;
          setBusy(true);
        }
      }),
    [latest],
  );
  const reset = useCallback(() => {
    out.current = 0;
    setBusy(false);
    setFailed(false);
  }, []);
  return { run, busy, failed, reset };
}
