"use client";
// @mu-release 1.0.0
/* What your app says of words whose page has gone before they were kept (held.ts): by the page's name, with the way back
   to them. */
import { useEffect, useMemo, useRef, useState } from "react";
import type { Drawer } from "./held";
import { Key } from "./key/Key";
import { fill } from "./language";
import { useLatest } from "./motion";
import { toast } from "./toast/Toast";

/** What `useHeld` says, in your app's words: "Your last words on {title} weren't saved". */
export type HeldLabels = { unsent: string; open: string; again: string; drop: string; keep?: string };
/** What some words were written on. */
export type HeldPage<T = unknown> = {
  title: string;
  /** Why they were refused, only where there is more to say than that they weren't saved. */
  why?: string;
  /** Goes to their page, which puts them back in their place; left out, the message offers to send them again. */
  open?: () => void;
  /** No page can ask whose words are to stand: these, sent instead, take the others' place (`labels.keep`). */
  keep?: T;
};
export type HeldOptions<T> = {
  held: Drawer<T>;
  /** Your records are here, so a page can be named. */
  ready: boolean;
  /** What stands open, by its keys (a page's name and its words may each have one); none where no words are written. */
  open: readonly string[];
  send: (key: string, words: T) => unknown;
  about: (key: string, words: T, error?: unknown) => HeldPage<T> | undefined;
  labels: HeldLabels;
  /** A page that says itself what is to be done about its words: their message goes as it opens. */
  says?: boolean;
};

/** Sends what a page writes, held by the app and not by the page. `write` is a page's own: it sends its last words by the
 *  one it was drawn with, as it closes. Key the page by `turn`, so it is drawn afresh with what is held for it. */
export function useHeld<T>({ held, ready, open, send, about, labels, says }: HeldOptions<T>) {
  // each opening of a page is its own
  const keys = open.join("\n");
  const here = useMemo(() => new Set(keys ? keys.split("\n") : []), [keys]);
  const now = useLatest(here);
  const [turn, setTurn] = useState(0);
  // an open page whose words are deleted is drawn afresh on what is saved: as it closes it sends nothing more of them
  const deleted = useRef<string>(undefined);
  useEffect(() => {
    if (turn) deleted.current = undefined;
  }, [turn]);
  const toastOf = (key: string) => `${held.root} ${key}`;

  const again = useRef<(key: string, words: T) => void>(undefined);
  const say = useLatest((key: string, words: T, error?: unknown) => {
    const page = about(key, words, error);
    if (!page) return;
    const id = toastOf(key);
    const onDrop = () => {
      held.drop(key);
      toast.close(id);
      if (!now.current.has(key)) return;
      deleted.current = key;
      setTurn((n) => n + 1);
    };
    const { open: go } = page;
    const onOpen = () => {
      // open already: drawn afresh, with what is held in it
      if (now.current.has(key)) setTurn((n) => n + 1);
      else go?.();
    };
    toast.add({
      ...{ id, tone: "fail", title: fill(labels.unsent, { title: page.title }) },
      detail: (
        <>
          {page.why && `${page.why} `}
          <Key size={24} intent="ghost" onClick={onDrop}>
            {labels.drop}
          </Key>
        </>
      ),
      action: go
        ? { label: labels.open, onClick: onOpen }
        : page.keep && labels.keep
          ? { label: labels.keep, onClick: () => again.current?.(key, page.keep ?? words) }
          : { label: labels.again, onClick: () => again.current?.(key, words) },
    });
  });
  const write = async (key: string, words: T, away?: boolean) => {
    if (deleted.current === key) return;
    const lost = (error: unknown) => say.current(key, words, error);
    try {
      const { kept, later } = await held.send(key, words, () => send(key, words));
      const landed = (last?: boolean) => last && toast.close(toastOf(key));
      // where it waited, its page has long been told that it is kept
      if (later) later.then(landed, lost);
      else landed(kept);
    } catch (error) {
      if (away || now.current !== here) lost(error);
      throw error;
    }
  };
  useEffect(() => {
    again.current = (key, words) => void write(key, words, true).catch(() => undefined);
  });
  // what the last visit left here; an open page has its own words back already
  const left = useLatest(() => {
    for (const { key, words } of held.all()) if (!here.has(key)) say.current(key, words);
  });
  useEffect(() => {
    if (ready) left.current();
  }, [ready, left]);
  const close = useLatest(() => {
    if (says) for (const key of here) toast.close(toastOf(key));
  });
  useEffect(() => {
    if (here) close.current();
  }, [here, close]);
  return { write, turn };
}
