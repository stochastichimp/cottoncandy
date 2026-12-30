"use client";
// @mu-release 1.0.0
/* A page more than one person, or one person on two devices, writes. Its words go over the revision they were begun on,
   never over one that came in since: refused, they stay on that one, so writing on can't send them over somebody else's,
   until their writer says to keep them. */
import { useEffect, useRef, useState } from "react";
import { isStale } from "./held";

type Lines = readonly { kind: string; text?: string }[];

/** `revision`: the page's, as your records have it now. `begun`: the one that words held from before were begun on. */
export function useOver(revision?: number, begun?: number) {
  const over = useRef(begun);
  // after a save the page is one further, whenever it is read again
  const least = useRef(0);
  const base = useRef(revision);
  const [stale, setStale] = useState(false);
  const after = (from?: number) => (from === undefined ? least.current || undefined : Math.max(from, least.current));
  return {
    /** Call it in an effect at each drawing, with the lines drawn and the lines your records have. While they are the
     *  same, but for an empty one at the end, nothing is written here: what is begun next goes over what is seen now. */
    seen: (drawn: Lines, kept: Lines) => {
      if (drawn.every((line, i) => line === kept[i] || (i >= kept.length && line.text === ""))) base.current = revision;
    },
    /** Sends the page by `send`, with the revision to send it over: refuse with core-data's `StaleError` when the page
     *  has moved on from that. */
    save: async (send: (revision?: number) => unknown) => {
      over.current ??= after(base.current ?? revision);
      let from = over.current;
      const refused = (error: unknown): unknown => {
        // told to keep them while they were out: a press on that key leaves the page first, which sends them too
        if (from !== over.current) return go();
        setStale(isStale(error));
        throw error;
      };
      const go = async () => {
        from = over.current;
        await send(from);
      };
      await go().catch(refused);
      if (from !== undefined) least.current = from + 1;
      over.current = undefined;
      setStale(false);
    },
    /** Somebody else's words stand there. */
    stale,
    /** Their writer says to keep them: what is sent next goes over what stands there now. */
    keep: () => {
      over.current = after(revision);
    },
  };
}

type Written = { blocks: Lines; why: string; again?: () => void; keep?: string };
/** Round what page-view's `usePage` gives (`kept`: the lines your records have). While somebody else's words stand in the
 *  page's place it says so (`beaten`), and its key, now `keepMine`, sends these over them. */
export function useOthers<E extends Written>(
  over: ReturnType<typeof useOver>,
  edit: E,
  kept: Lines,
  { beaten, keepMine }: { beaten: string; keepMine: string },
): E {
  useEffect(() => over.seen(edit.blocks, kept));
  const { again } = edit;
  if (!over.stale || !again) return edit;
  const ask = () => {
    over.keep();
    again();
  };
  return { ...edit, why: beaten, keep: keepMine, again: ask };
}
