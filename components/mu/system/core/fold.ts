"use client";
// @mu-release 1.0.0

/* ══ Fold ══════════════════════════════════════════════════
   An app's side opens and closes one way everywhere: a key at its top, one shortcut (⌘B, Ctrl+B off a Mac), and where
   it was left is remembered on this device. The app shell folds its sidebar with it and the nav rail opens with it, so
   a person learns it once.

   `useFold` holds that: folded or not (yours, or its own), the shortcut heard at the window (never from a field or
   under a layer), the remembered state read before the first paint, and `moving`, true from a person's press until the
   side has travelled, so a sheet animates a press and never a page that opens already folded.
   `SideFrame` is between the frame and the side: the frame says whether there is room to open, the side tells the frame
   it is open. `SideOpen` is the side telling what stands in it (a place, the usage meter, the bell) that there is room
   for its words.
   `useKept` is the memory alone, for anything a person arranges (an order, columns, a currency). */

import {
  createContext,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useValue } from "./float";
import { keyTaken } from "./input";
import { durationOf, useLatest } from "./motion";

/** The shortcut every side folds by, unless you give another: "mod" is ⌘ on a Mac, Ctrl elsewhere. */
export const FOLD_KEY = "mod+b";

/** Between a frame and the side in it: `room`, whether the side may open here; `tell`, the side saying it is open. */
export const SideFrame = createContext<{ room: boolean; tell?: (open: boolean) => void }>({ room: true });
/** The side is open, so what stands in it has room for its words. */
export const SideOpen = createContext(false);

/* this device's store, by key. Where it refuses (a private window), what was kept is held until the page goes */
const held = new Map<string, string>();
const read = (key: string) => {
  try {
    return localStorage.getItem(key) ?? held.get(key);
  } catch {
    return held.get(key);
  }
};
const heard = new Set<() => void>();
const write = (key: string, text: string) => {
  held.set(key, text);
  try {
    localStorage.setItem(key, text);
  } catch {
    // held above
  }
  for (const tell of heard) tell();
};
const listen = (tell: () => void) => {
  heard.add(tell);
  return () => heard.delete(tell);
};

/** What a person arranged for themselves, remembered on this device under `store` (a localStorage key): the value, once
 *  there is one, and `keep`. Without a `store` nothing is. */
export function useKept<T>(store: string | undefined): [T | undefined, (value: T) => void] {
  const text = useSyncExternalStore(
    listen,
    () => (store ? read(store) : undefined),
    () => undefined,
  );
  const value = useMemo(() => {
    try {
      return text ? (JSON.parse(text) as T) : undefined;
    } catch {
      // not ours to read: as if nothing were kept
    }
  }, [text]);
  return [value, (next) => store && write(store, JSON.stringify(next))];
}

/* "mod+b": does this press match it (⌘ on a Mac, Ctrl elsewhere; either is taken, as a person reaches) */
const matches = (spec: string, e: KeyboardEvent) => {
  const parts = spec.toLowerCase().split("+");
  const mod = parts.includes("mod");
  return (
    e.key.toLowerCase() === parts.at(-1) &&
    (mod ? e.metaKey || e.ctrlKey : !e.metaKey && !e.ctrlKey) &&
    e.shiftKey === parts.includes("shift") &&
    e.altKey === parts.includes("alt")
  );
};
/* "mod+b" in a keycap's signs, ⌘B: the core keycap draws Ctrl+B off a Mac */
const signsOf = (spec: string) => {
  const parts = spec.split("+");
  const key = (parts.at(-1) ?? "").toUpperCase();
  const mods = parts.slice(0, -1).map((m) => (m === "mod" ? "⌘" : m === "shift" ? "⇧" : "⌥"));
  return `${mods.join("")}${key}`;
};

export type UseFoldOptions = {
  /** The side: what the shortcut belongs to. */
  root: RefObject<HTMLElement | null>;
  /** Folded, held by you (with onFoldedChange). */
  folded?: boolean;
  /** Folded at first (a remembered fold wins). */
  defaultFolded?: boolean;
  onFoldedChange?: (folded: boolean) => void;
  /** The shortcut: "mod+<letter>". */
  foldKey?: string;
  /** The localStorage key it is remembered under; `false` remembers nothing. */
  foldStore?: string | false;
  /** With nothing remembered and no say of yours, it starts open where the window is this wide or wider. */
  openFrom?: number;
  /** Off: it has nothing to fold now, and the shortcut is not heard. */
  off?: boolean;
};

/** One side's fold: `folded`, `fold(next)`, `moving` while a press travels, and the shortcut as a keycap's `signs`. */
export function useFold({
  root,
  folded: held,
  defaultFolded = false,
  onFoldedChange,
  foldKey = FOLD_KEY,
  foldStore = false,
  openFrom,
  off,
}: UseFoldOptions) {
  const [folded, setFolded] = useValue(held, defaultFolded, onFoldedChange);
  const [moving, setMoving] = useState(false);
  const fold = (next: boolean) => {
    setMoving(true);
    setFolded(next);
    if (foldStore) write(foldStore, next ? "1" : "0");
  };
  useEffect(() => {
    if (!moving) return;
    const t = setTimeout(() => setMoving(false), durationOf(root.current, "--mu-enter", 200));
    return () => clearTimeout(t);
  }, [moving, root]);
  // a remembered fold, read before paint once mounted (no storage on the server): the first render's props, once
  const atMount = useRef({ held, foldStore, openFrom, setFolded });
  useLayoutEffect(() => {
    const { held: was, foldStore: store, openFrom: from, setFolded: set } = atMount.current;
    if (was !== undefined) return;
    const kept = store ? read(store) : undefined;
    if (kept === "1" || kept === "0") set(kept === "1");
    else if (from !== undefined && innerWidth >= from) set(false);
  }, []);
  // the shortcut at the window: never from a field, under a layer or mid-composition (keyTaken)
  const toggle = useLatest(() => fold(!folded));
  useEffect(() => {
    if (off) return;
    const hear = (e: KeyboardEvent) => {
      if (keyTaken(e, { mine: root.current ?? undefined }) || !matches(foldKey, e)) return;
      e.preventDefault();
      toggle.current();
    };
    addEventListener("keydown", hear);
    return () => removeEventListener("keydown", hear);
  }, [off, foldKey, toggle, root]);
  return { folded, fold, moving, signs: signsOf(foldKey) };
}
