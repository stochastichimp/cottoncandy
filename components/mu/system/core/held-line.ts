"use client";
// @mu-release 1.0.0
/* One field of words, written where it stands (a name, a day's note): sent after a pause, as it is left and as it goes,
   one save at a time. It goes over what the field said when it was begun, so words somebody else wrote since are never
   written over unasked. */
import { useCallback, useEffect, useRef, useState } from "react";
import { reasonOf, useAction } from "./action";
import { isStale } from "./held";
import { useLatest } from "./motion";

export type LineOptions = {
  /** What your records say. */
  value: string;
  /** Words written here that they never took, and what the field said when they were begun. */
  unsent?: { words: string; over?: string };
  /** Refuse with core-data's `StaleError` when it no longer says `over`. */
  send?: (words: string, over: string) => unknown;
  /** Read out when it is refused, and shown when the refusal has no reason of its own. */
  failed: string;
  onError?: (error: unknown) => void;
  /** Left blank, it has again what it had: a name. */
  named?: boolean;
  /** How long after the last letter it goes, in ms: 900. */
  rest?: number;
};
export function useLine({ value, unsent, send, failed, onError, named, rest = 900 }: LineOptions) {
  const [words, setWords] = useState(unsent?.words);
  // stands until they are kept: a press on its key leaves the field first, which sends them again
  const [why, setWhy] = useState("");
  const [stale, setStale] = useState(false);
  // what is still to be sent, and what the field said when it was begun
  const late = useRef(unsent?.words);
  const over = useRef(unsent?.over);
  const out = useRef(false);
  // the words as they were last kept from here, until the records say them too
  const mine = useRef<{ value: string; to: string }>(undefined);
  const keep = useAction((one: { words: string; over: string }) => send?.(one.words, one.over), {
    words: { failed },
    onError: (error) => {
      setWhy(reasonOf(error) || failed);
      setStale(isStale(error));
      onError?.(error);
    },
  });
  const latest = useLatest(value);
  const now = () => (mine.current?.value === latest.current ? mine.current.to : latest.current);
  // one at a time: what is written while one is out goes after it, and what is refused goes again as the field is left
  const put = useLatest(async () => {
    while (late.current !== undefined && !out.current) {
      const to = late.current;
      const text = to.trim();
      if (named && !text) return;
      late.current = undefined;
      over.current ??= now();
      out.current = true;
      const from = over.current;
      const kept = text === from.trim() || (await keep.run({ words: text, over: from }));
      out.current = false;
      if (!kept) {
        late.current ??= to;
        // told to keep them while they were out: a press on that key leaves the field first, which sends them too
        if (over.current !== from) continue;
        return;
      }
      setWhy("");
      setStale(false);
      mine.current = { value: latest.current, to: text };
      over.current = late.current === undefined ? undefined : text;
      // the records say it now, unless more was written meanwhile
      setWords((was) => (was === to ? undefined : was));
    }
  });
  const go = useCallback(() => void put.current(), [put]);
  useEffect(() => {
    if (words === undefined) return;
    const t = setTimeout(go, rest);
    return () => clearTimeout(t);
  }, [words, go, rest]);
  // what was never kept goes as the field opens
  useEffect(() => {
    go();
    return go;
  }, [go]);
  return {
    words: words ?? value,
    write: (to: string) => {
      over.current ??= now();
      late.current = to;
      setWords(to);
    },
    /** It is left: it goes now. */
    leave: () => {
      if (named && !words?.trim()) {
        late.current = undefined;
        over.current = undefined;
        setWords(undefined);
        setWhy("");
      } else go();
    },
    failed: !!why,
    /** Its key waits; one that asks whose words are to stand never does, or the press that leaves the field is lost. */
    busy: keep.busy && !stale,
    why,
    /** Somebody else's words stand there: `again` sends these over them, so its key asks that ("Keep mine"). */
    stale: !!why && stale,
    again: () => {
      if (stale) over.current = value;
      go();
    },
  };
}
