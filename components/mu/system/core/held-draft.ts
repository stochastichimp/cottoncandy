"use client";
// @mu-release 1.0.0
/* The fields a person changed and hasn't saved, over a record your app has: a form with one Save. They stay with their
   own record, and each is let go once your app shows it saved, so an old value never comes back over a newer one, nor
   over another record. Words that must outlive their page are `drawer`'s (held.ts). */

import { useEffect, useRef, useState } from "react";
import { settle, thenable } from "./action";

export type DraftOptions<T extends object> = {
  /** Which record it is (its id), where the same form shows one after another. */
  of?: string;
  /** The record as your app has it now. */
  saved: T;
  /** The changed fields, held by you with `onDraftChange`; left out, held here from `defaultDraft`. */
  draft?: Partial<T>;
  defaultDraft?: Partial<T>;
  /** Told each change, and what is left once a saved field is let go. */
  onDraftChange?: (draft: Partial<T>) => void;
};

/** What was sent last for a record, over what it stood on then; `out` while your app's answer is. */
type Sent<T> = { values: Partial<T>; was: T; out: boolean };

/** `[held, setHeld, send]`: the fields changed on this record, how they change, and `send(changes, run)` for the save:
 *  it runs it, hands its answer on, and knows from then that they were taken. A refusal keeps them. */
export function useDraft<T extends object>({ of = "", saved, draft, defaultDraft, onDraftChange }: DraftOptions<T>) {
  const [own, setOwn] = useState<Record<string, Partial<T>>>({ [of]: defaultDraft ?? {} });
  const [sent, setSent] = useState<Record<string, Sent<T> | undefined>>({});
  // a draft of yours that hasn't changed as the record did is still the last one's: it isn't shown on this one, nor sent
  const says = JSON.stringify(draft);
  const [begun, setBegun] = useState({ of, says });
  const stray = draft !== undefined && begun.of !== of && begun.says === says;
  if (!stray && (begun.of !== of || begun.says !== says)) setBegun({ of, says });
  const all: Partial<T> = (stray ? undefined : (draft ?? own[of])) ?? {};
  // let go: a field your app shows as it was typed, or one it took and has said something else of since
  const last = sent[of];
  const keys = Object.keys(all) as (keyof T)[];
  const left = keys.filter(
    (k) => last?.out || !(all[k] === saved[k] || (last && last.values[k] === all[k] && last.was[k] !== saved[k])),
  );
  const held: Partial<T> =
    left.length < keys.length ? (Object.fromEntries(left.map((k) => [k, all[k]])) as Partial<T>) : all;
  const setHeld = (next: Partial<T>) => {
    if (draft === undefined) setOwn((was) => ({ ...was, [of]: next }));
    onDraftChange?.(next);
  };
  // said once for each draft, so an app that keeps the old one is not told for ever
  const told = useRef<string>(undefined);
  useEffect(() => {
    const now = JSON.stringify(all);
    if (held === all || told.current === now) return;
    told.current = now;
    setHeld(held);
  });
  const send = (values: Partial<T>, run: () => unknown) => {
    const mark = (to: Sent<T> | undefined) => setSent((was) => ({ ...was, [of]: to }));
    const answer = run();
    mark({ values, was: saved, out: thenable(answer) });
    if (!thenable(answer)) return answer;
    return Promise.resolve(answer).then(
      (value) => {
        mark({ values, was: saved, out: false });
        return value;
      },
      (error: unknown) => {
        mark(undefined);
        throw error;
      },
    );
  };
  return [held, setHeld, send] as const;
}

/** One value a person moves over your app's own: what they set stands until your app says the same, and from then on
 *  yours shows, whatever becomes of it. With `of`, the record's id, what was set for the last one is gone. `first` is
 *  what stands set as it opens. */
export function useFollow<T>(saved: T, of = "", first?: T) {
  const [held, setHeld] = useState<{ of: string; to: T } | undefined>(
    first === undefined ? undefined : { of, to: first },
  );
  const own = held?.of === of && JSON.stringify(held.to) !== JSON.stringify(saved) ? held : undefined;
  if (held && !own) setHeld(undefined);
  return [own ? own.to : saved, (to: T) => setHeld({ of, to })] as const;
}

/** The same for several, each sent as it is let go (a page of limits): `[now, set, send]`, `now` by their ids; `set`
 *  only moves one, as under a hand. A refused one goes back to where your app has it, and `onError` hears why. */
export function useFollows<T>(
  from: readonly { id: string; value: T }[],
  onSend?: (id: string, to: T) => unknown,
  onError?: (error: unknown) => unknown,
) {
  const [held, setHeld] = useState<Readonly<Record<string, T>>>({});
  const saved = Object.fromEntries(from.map((x) => [x.id, x.value]));
  const own = Object.fromEntries(Object.entries(held).filter(([id, to]) => to !== saved[id]));
  if (Object.keys(own).length < Object.keys(held).length) setHeld(own);
  const set = (id: string, to: T) => setHeld((h) => ({ ...h, [id]: to }));
  const send = (id: string, to: T) => {
    set(id, to);
    settle(
      () => onSend?.(id, to),
      () => {},
      (error) => {
        setHeld(({ [id]: now, ...others }) => (now === undefined || now === to ? others : { ...others, [id]: now }));
        onError?.(error);
      },
    );
  };
  return [{ ...saved, ...own }, set, send] as const;
}
