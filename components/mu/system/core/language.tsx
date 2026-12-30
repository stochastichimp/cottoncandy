"use client";
// @mu-release 1.0.0

/* ══ cottoncandy core: the app's language, its locale and its words ══
   Installed once, at components/mu/system/core/language.tsx, with
   locale.tsx. <LanguageProvider locale="ja" words={pack}> names the
   locale for every figure below it (it renders LocaleProvider, so dates
   and numbers follow it through Intl) and gives every part its words
   from the pack: an object of item ids, each holding any of that item's
   words. A part reads them with useWords(id, ITS_LABELS, labels): its
   own labels prop first, then the pack, then its English, key by key.
   With no provider a part writes its English, exactly as before. The
   English stays in each part; a host loads only the language it shows
   (core/language.md, "Load one language"): each item's pack sits in its
   words/ folder and loadPacks merges the ones a page uses. A word may
   hold {blanks} that fill() writes in, so word order moves with the
   language. language.css keeps Japanese and Chinese lines by their own
   rules. */

import "./tokens.css";
import "./language.css";
import { createContext, type ReactNode, useContext, useMemo } from "react";
import { LocaleProvider, useLocale } from "./locale";

/** One item's words: a key to the words it shows. */
export type Words = Record<string, string>;
/** A part's words, nested: each key a word, a plural's forms (`{ one, other }`, by core/format's plural) or the words
 *  of a part it composes (a date field's `calendar`). Flat words are the same type. */
export type Labels = { readonly [key: string]: string | Labels | undefined };
/** Any of a part's words, at any depth: what its `labels` prop and a pack hold. */
export type SomeOf<T> = { [K in keyof T]?: T[K] extends string | undefined ? T[K] : SomeOf<T[K]> };
/** A language pack: an item's id to any of its words, nested as its English nests. An item's English is its own
 *  *_LABELS, never a pack. */
export type WordPack = Readonly<Record<string, Labels>>;

/* Lays each layer over the words below it, key by key and at every depth; a word left undefined falls through */
function lay(base: Labels | undefined, ...over: (Labels | undefined)[]): Labels {
  const out: Record<string, Labels[string]> = { ...base };
  for (const layer of over)
    for (const [k, v] of Object.entries(layer ?? {}))
      if (v !== undefined) out[k] = typeof v === "object" && typeof out[k] === "object" ? lay(out[k], v) : v;
  return out;
}

const Pack = createContext<WordPack | undefined>(undefined);

/** The words of the language on screen, every item's; undefined in English. A part reads its own with useWords. */
export const usePack = () => useContext(Pack);

/** The app's language for everything below it: `locale` for the figures (a BCP 47 id, "ja", "zh-Hans"), `words` for
 *  the parts. Inside another provider each item's words merge key by key, the inner one winning; left out, the one
 *  above passes through. */
export function LanguageProvider({
  locale,
  words,
  children,
}: {
  locale?: string;
  words?: WordPack;
  children: ReactNode;
}) {
  // context only: nothing is written while it renders, so two requests on one server never race
  const above = useContext(Pack);
  const pack = useMemo(() => (words && above ? (lay(above, words) as WordPack) : (words ?? above)), [above, words]);
  return (
    <LocaleProvider locale={locale}>
      <Pack.Provider value={pack}>{children}</Pack.Provider>
    </LocaleProvider>
  );
}

/** One item's pack module, as its words/<language>.ts default-exports it. */
export type PackModule = { default: WordPack };

/** Merges the packs a page uses (each item's words/<language>.ts, loaded on demand) into one pack; a later pack's word
 *  wins. A pack that fails to load is left out, so its items write their English. */
export async function loadPacks(loaders: readonly (() => Promise<PackModule>)[]): Promise<WordPack> {
  const mods = await Promise.all(loaders.map((load) => load().catch(() => undefined)));
  return lay({}, ...mods.map((m) => m?.default)) as WordPack;
}

/** Writes values into a word's {blanks}: fill("Theme: {choice}", { choice }). A blank with no value is left as it is,
 *  so a missing value shows rather than vanishing. */
export const fill = (word: string, values: Readonly<Record<string, string | number>>) =>
  word.replace(/\{(\w+)\}/g, (all, k: string) => (Object.hasOwn(values, k) ? String(values[k]) : all));

/** The test language, locale "en-XA": a word bracketed, its vowels accented and about a third longer, its {blanks}
 *  kept, so a word a part still writes itself shows in English at once and a longer language shows whether the layout
 *  holds. A word already in brackets (a test pack's), or none, is left as it is. */
export const testWord = (word: string) =>
  !word || word.startsWith("⟦")
    ? word
    : `⟦${word.replace(/\{\w+\}|[aeiouy]/gi, (c) => (c.length > 1 ? c : `${c}\u0301`))}${"·".repeat(Math.ceil(word.length / 3))}⟧`;

const tested = (l: Labels): Labels =>
  Object.fromEntries(
    Object.entries(l).map(([k, v]) => [k, typeof v === "string" ? testWord(v) : typeof v === "object" ? tested(v) : v]),
  );

/** A part's words: its own `labels` first, then the nearest pack's words for its id, then its English, key by key and
 *  at every depth (a composed part's words, a plural's forms). A word left `undefined` falls through to the next, never
 *  blanks it. Under the test language every word is a test word. */
export function useWords<T extends Labels>(id: string, english: T, own?: SomeOf<T>): T {
  const theirs = useContext(Pack)?.[id];
  const test = useLocale() === "en-XA";
  return useMemo(() => {
    const out = lay(english, theirs, own as Labels | undefined);
    return (test ? tested(out) : out) as T;
  }, [english, theirs, own, test]);
}
