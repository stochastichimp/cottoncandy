"use client";
// @mu-release 1.0.0

/* ══ Shortcut sheet ═════════════════════════════════════════════
   Every keyboard shortcut in one sheet, grouped by job, with a search over them.

   You look for what you want to do, not where it lives: a search on top, then the keys grouped by job (Anywhere,
   Chats, Composer, Asks), each a core row (36) with its keys at its end as core keycaps (24, one cap a key, 4
   apart). A long chord (three keys or more, LONG) drops under its words when they would fall under 160 (the row's
   `wrap`), so a narrow column never breaks a word to make room; a short one keeps its line. The groups come as data (`groups`), so the sheet lists only what the host really binds; it is read-only,
   nothing is rebound here.

   Signs or words: the keys are written once, with a Mac's signs, one character a key ("⌘K", "⇧↵", "⌥↓"). On a Mac
   the caps draw the signs; elsewhere they print the words that keyboard has (Ctrl, Alt, Shift), each its own cap, and
   the note under the list says which. `signs` holds it either way (held off a Mac, the signs are printed as typed);
   left out, it follows the device (a Mac's signs on the server and the first render, as the core keycap does, so
   hydration agrees).

   Searching: what is typed is matched against each shortcut's words, in the locale's lower case; the groups with no
   hit fold away, and every hit row is marked (the core row's selected wash). No hit says so in the empty view's
   words, with Clear search, which empties the field and puts the caret back in it.

   One or two columns by its own width (a container query on its root): two from 600 (the first fold), so a 760 page column and the
   720 dialog take two and a phone takes one; `cols` holds it. A touch screen has no keys, and the core keycap hides
   itself there (`pointer: coarse`), so the sheet says a keyboard is needed instead of a list nobody can press.

   ShortcutSheetDialog is its layer: the core Dialog (720, `xl`, no Cancel, titled "Keyboard shortcuts") at a desk,
   the core sheet from the foot on a phone (the Dialog's own phone form). With `hotkey` it opens on ⌘ / (Ctrl / off a
   Mac) from anywhere a key is free, and the same key closes it; useShortcutSheetKey is that key alone, for a host
   that holds the layer itself. A key heard at the window returns first when keyTaken says another owns it. */

import "../core/tokens.css";
import "./shortcut-sheet.css";
import {
  type ComponentProps,
  type ReactElement,
  type RefObject,
  useEffect,
  useEffectEvent,
  useRef,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import { Dialog } from "../core/dialog/Dialog";
import { useOpen, useValue } from "../core/float";
import { Icon } from "../core/icon/Icon";
import { Search } from "../core/icon/icons";
import { composing, focusBy, keyTaken } from "../core/input";
import { asWords, Keycap } from "../core/keycap/Keycap";
import { fill, type SomeOf, useWords } from "../core/language";
import { useLocale } from "../core/locale";
import { Row } from "../core/row/Row";
import { SectionHead } from "../core/section-head/SectionHead";
import { EmptyView } from "../empty-view/EmptyView";
import { SearchField } from "../search-field/SearchField";

/** One shortcut: what it does, in words, and its keys written with a Mac's signs, one character a key ("⌘K", "⇧↵"). */
export type Shortcut = { id?: string; label: string; keys: string };

/** A job's shortcuts under its title ("Chats", "Composer"). */
export type ShortcutGroup = { id?: string; title: string; items: readonly Shortcut[] };

/** Its words; a pack gives them as "shortcut-sheet". `{query}` is what was typed. */
export type ShortcutSheetLabels = {
  title: string;
  search: string;
  clear: string;
  close: string;
  noMatch: string;
  noMatchHint: string;
  touch: string;
  touchHint: string;
  signsNote: string;
  wordsNote: string;
};

export const SHORTCUT_SHEET_LABELS: ShortcutSheetLabels = {
  title: "Keyboard shortcuts",
  search: "Find a shortcut",
  clear: "Clear search",
  close: "Close",
  noMatch: "No shortcut for “{query}”",
  noMatchHint: "Try a verb: send, stop, attach.",
  touch: "Shortcuts need a keyboard",
  touchHint: "Attach one to this device and they show here.",
  signsNote: "Shown for a Mac. On Windows and Linux, ⌘ is Ctrl.",
  wordsNote: "Shown for Windows and Linux.",
};

export type ShortcutSheetProps = Omit<ComponentProps<"div">, "children"> & {
  /** The shortcuts, grouped by job, in the order shown. */
  groups: readonly ShortcutGroup[];
  /** What is typed in its search (held by you, with onQueryChange). */
  query?: string;
  /** What is typed at first (it holds the rest). */
  defaultQuery?: string;
  /** Every change to the search, and "" when it is cleared. */
  onQueryChange?: (query: string) => void;
  /** true draws a Mac's signs (⌘ ⌥ ⇧), false the words (Ctrl, Alt, Shift); left out, the device's own. */
  signs?: boolean;
  /** One or two columns; left out, by its own width (two from 600). */
  cols?: 1 | 2;
  /** A touch screen with no keyboard: it says one is needed. Left out, read from the device (`pointer: coarse`). */
  touch?: boolean;
  /** false: no search over them, for a handful that is read at a glance. */
  search?: boolean;
  /** Its groups' heading level: 3 under a dialog's or a page's title (the default), 2 or 4 where the page wants. */
  level?: 2 | 3 | 4;
  labels?: SomeOf<ShortcutSheetLabels>;
};

/* a Mac's signs on the server and the first render (the core keycap's rule), so hydration agrees */
const never = () => () => {};
const isApple = () =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
const COARSE = "(pointer: coarse)";
const watchCoarse = (on: () => void) => {
  const m = matchMedia(COARSE);
  m.addEventListener("change", on);
  return () => m.removeEventListener("change", on);
};
/** The device's keyboard: a Mac's signs, and whether a finger is all it has. */
function useDevice() {
  const apple = useSyncExternalStore(never, isApple, () => true);
  const coarse = useSyncExternalStore(
    watchCoarse,
    () => matchMedia(COARSE).matches,
    () => false,
  );
  return { apple, coarse };
}

/* a chord this long drops under its words on a narrow column: two caps fit beside any words, four ("Ctrl Alt Shift ↓",
   about 170) would leave a 320 column's words a word wide */
const LONG = 3;

/** One shortcut's keys as caps: one cap a key, each sign a word off a Mac (⌘ is Ctrl, ⌥ Alt, ⇧ Shift). The core cap
 *  turns a sign it is given as words into the device's own words, so signs held off a Mac go in as a node: the sign as
 *  typed, never turned (`held`). */
function Keys({ keys, signs, held }: { keys: string; signs: boolean; held: boolean }) {
  // each cap keyed by its words and how many of them came before (a chord seldom repeats a key, but may)
  const seen = new Map<string, number>();
  const caps = [...keys].map((sign) => {
    const k = signs ? sign : asWords(sign);
    const n = (seen.get(k) ?? 0) + 1;
    seen.set(k, n);
    return { k, id: `${k}${n}` };
  });
  return (
    <span className="mu-shortcut-sheet-keys">
      {caps.map(({ k, id }) => (
        <Keycap key={id} size={24}>
          {held ? [k] : k}
        </Keycap>
      ))}
    </span>
  );
}

export function ShortcutSheet({
  groups,
  query,
  defaultQuery = "",
  onQueryChange,
  signs: asked,
  cols,
  touch: held,
  search = true,
  level = 3,
  labels,
  className,
  ref,
  ...rest
}: ShortcutSheetProps) {
  const L = useWords("shortcut-sheet", SHORTCUT_SHEET_LABELS, labels);
  const locale = useLocale();
  const device = useDevice();
  const signs = asked ?? device.apple;
  const touch = held ?? device.coarse;
  const [typed, setTyped] = useValue(query, defaultQuery, onQueryChange);
  const field = useRef<HTMLInputElement>(null);
  const q = typed.trim().toLocaleLowerCase(locale);
  const shown = groups
    .map((g) => ({ ...g, items: q ? g.items.filter((s) => s.label.toLocaleLowerCase(locale).includes(q)) : g.items }))
    .filter((g) => g.items.length > 0);
  const empty = !touch && shown.length === 0;

  return (
    <div
      data-slot="shortcut-sheet"
      {...rest}
      ref={ref}
      data-mu-system
      data-cols={cols}
      data-touch={touch || undefined}
      data-empty={empty || undefined}
      className={cn("mu-shortcut-sheet", className)}
    >
      {touch ? (
        // a touch screen has no keys (the core keycap hides itself there): the sheet says so, once
        <p className="mu-shortcut-sheet-touch">
          <b>{L.touch}</b>
          {L.touchHint}
        </p>
      ) : (
        <>
          {search && (
            <SearchField
              ref={field}
              size={32}
              landmark={false}
              shortcut={false}
              placeholder={L.search}
              labels={{ search: L.search, clear: L.clear }}
              value={typed}
              onValueChange={setTyped}
            />
          )}
          {shown.length === 0 ? (
            <EmptyView
              align="start"
              icon={<Icon icon={Search} />}
              title={fill(L.noMatch, { query: typed.trim() })}
              hint={L.noMatchHint}
              action={{
                label: L.clear,
                onAction: () => {
                  setTyped("");
                  if (field.current) focusBy(field.current);
                },
              }}
            />
          ) : (
            <div className="mu-shortcut-sheet-cols">
              {shown.map((g) => (
                <section key={g.id ?? g.title} className="mu-shortcut-sheet-group">
                  <SectionHead name={g.title} level={level} />
                  {g.items.map((s) => (
                    <Row
                      key={s.id ?? s.label}
                      size={36}
                      still
                      wrap={[...s.keys].length >= LONG}
                      selected={q ? true : undefined}
                      trail={<Keys keys={s.keys} signs={signs} held={signs && !device.apple} />}
                    >
                      {s.label}
                    </Row>
                  ))}
                </section>
              ))}
            </div>
          )}
          <p className="mu-shortcut-sheet-note">{signs ? L.signsNote : L.wordsNote}</p>
        </>
      )}
    </div>
  );
}

/* ── the key that opens it: ⌘ / on a Mac, Ctrl / elsewhere (a layout that types / with Shift still counts) ── */
const isSheetKey = (e: KeyboardEvent) => {
  if (composing(e)) return false; // an input method composing owns every key
  return (e.metaKey || e.ctrlKey) && !e.altKey && (e.key === "/" || (e.code === "Slash" && !e.shiftKey));
};

/** ⌘ / (Ctrl /) heard at the window, from anywhere a key is free (a field too: it types nothing there); `mine` is the
 *  sheet's own layer, so the same key pressed inside it closes it. Elsewhere it returns first when keyTaken says
 *  another owns the key (a field's input method, another layer open over the page). */
export function useShortcutSheetKey(
  onKey: () => void,
  { enabled = true, mine }: { enabled?: boolean; mine?: RefObject<Element | null> } = {},
) {
  // the newest handler, read when the key comes, never written during render
  const fire = useEffectEvent(onKey);
  useEffect(() => {
    if (!enabled) return;
    const k = (e: KeyboardEvent) => {
      if (!isSheetKey(e)) return;
      // pressed in its own open layer, the key is its own (keyTaken would count the layer's scrim as another's)
      const own = mine?.current && e.target instanceof Node && mine.current.contains(e.target);
      if (own ? e.defaultPrevented : keyTaken(e, { fields: false })) return;
      e.preventDefault();
      // a held key opens it once (its repeats would open and close it in turn)
      if (e.repeat) return;
      fire();
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [enabled, mine]);
}

export type ShortcutSheetDialogProps = Omit<ShortcutSheetProps, "level"> & {
  /** Open, when you hold it (with onOpenChange). */
  open?: boolean;
  /** Open on first render, then it opens and closes on its own. */
  defaultOpen?: boolean;
  /** Called with the next open state: the trigger, the ×, Escape, a press outside or ⌘ /. */
  onOpenChange?: (open: boolean) => void;
  /** What opens it: one element that takes a ref (a Key). Leave it out to open it from state or the key. */
  trigger?: ReactElement;
  /** Opens (and closes) it on ⌘ / from anywhere a key is free: opt in where your app owns that key. */
  hotkey?: boolean;
};

/** The sheet as a layer: the core Dialog at a desk (720, no Cancel), the core sheet from the foot on a phone. */
export function ShortcutSheetDialog({
  open,
  defaultOpen,
  onOpenChange,
  trigger,
  hotkey,
  labels,
  className,
  ref,
  ...sheet
}: ShortcutSheetDialogProps) {
  const L = useWords("shortcut-sheet", SHORTCUT_SHEET_LABELS, labels);
  const [shown, setShown] = useOpen(open, defaultOpen, onOpenChange);
  const popup = useRef<HTMLDivElement>(null);
  useShortcutSheetKey(() => setShown(!shown), { enabled: !!hotkey, mine: popup });
  return (
    <Dialog
      ref={popup}
      title={L.title}
      size="xl"
      noCancel
      open={shown}
      onOpenChange={setShown}
      trigger={trigger}
      labels={{ close: L.close }}
      className={cn("mu-shortcut-sheet-dialog", className)}
    >
      <ShortcutSheet {...sheet} ref={ref} labels={labels} />
    </Dialog>
  );
}
