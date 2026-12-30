// @mu-release 1.0.0
/* Words on their way to your records. They stay on this device, one latest copy each, from before they are sent until
   your records have them, so a refusal, a closed page or a reload loses none. What says so once their page has gone is
   `useHeld` (held-said.tsx); one field of words, and not a page of them, is `useLine` (held-line.ts). */

// the latest copy that is being sent, or waits for the connection, by its place on the shelf
const out = new Map<string, string>();
// a device that keeps nothing (a private window, a full one): the words are only in their page
function onShelf<T>(does: (shelf: Storage) => T): T | undefined {
  try {
    return does(window.localStorage);
  } catch {
    return undefined;
  }
}

/** One person's drawer of words on this device, under a `root` that names your app, whose records they are and the person.
 *  They are private words on maybe a shared computer: `clear` it as somebody signs out. `onto`: words written over some
 *  that are still on their way, as they are to be held: they stand on what `under` stood on, so both are asked about if
 *  the first is refused. */
export function drawer<T>(root: string, onto: (words: T, under: T) => T = (words) => words) {
  const at = (key: string) => `${root} ${key}`;
  const drop = (key: string) => {
    onShelf((shelf) => shelf.removeItem(at(key)));
  };
  /** The latest words of `key` that your records don't have, on their way or not: what their writer reads meanwhile. */
  const latest = (key: string) =>
    onShelf((shelf) => JSON.parse(shelf.getItem(at(key)) ?? "null") as T | null) ?? undefined;
  /** The words of `key` that were never kept; none while they are on their way. Read them as a page opens, never from a
   *  copy you remember: an old one would go over newer words. */
  const heldAt = (key: string) => (out.has(at(key)) ? undefined : latest(key));
  /** Keeps them here: false, this device can't. */
  const keep = (key: string, words: T) => {
    out.delete(at(key));
    return !!onShelf((shelf) => {
      shelf.setItem(at(key), JSON.stringify(words));
      return true;
    });
  };
  return {
    root,
    latest,
    heldAt,
    keep,
    drop,
    /** Everything here that isn't on its way. */
    all: () =>
      (onShelf((shelf) => Object.keys(shelf)) ?? [])
        .filter((k) => k.startsWith(at("")))
        .map((k) => k.slice(at("").length))
        .flatMap((key) => {
          const words = heldAt(key);
          return words === undefined ? [] : [{ key, words }];
        }),
    clear: () => {
      onShelf((shelf) => {
        for (const k of Object.keys(shelf)) if (k.startsWith(at(""))) shelf.removeItem(k);
      });
    },
    /** Sends them by `send`, held until it answers; a refusal is thrown on, and they stay. Where they only wait for the
     *  connection, `send` answers with what lands `later`, and so does this. `kept`: nothing newer was written
     *  meanwhile. */
    send: async (key: string, words: T, send: () => unknown): Promise<{ kept?: boolean; later?: Promise<boolean> }> => {
      const mine = crypto.randomUUID();
      const end = () => out.get(at(key)) === mine && out.delete(at(key));
      const done = () => {
        const last = end();
        if (last) drop(key);
        return last;
      };
      const back = (error: unknown): never => {
        end();
        throw error;
      };
      const under = out.has(at(key)) ? latest(key) : undefined;
      keep(key, under ? onto(words, under) : words);
      out.set(at(key), mine);
      // at once: a page that closes has no later
      const answer = await new Promise((yes) => yes(send())).catch(back);
      const { later } = (answer ?? {}) as { later?: unknown };
      return later instanceof Promise ? { later: later.then(done, back) } : { kept: done() };
    },
  };
}
export type Drawer<T> = ReturnType<typeof drawer<T>>;

/** Your records had moved on (core-data's `StaleError`), said as it is or as the cause of your own error: ask whose words
 *  are to stand. */
export const isStale = (error: unknown): boolean =>
  error instanceof Error && (error.name === "StaleError" || isStale(error.cause));
