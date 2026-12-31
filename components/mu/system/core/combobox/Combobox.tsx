"use client";
// @mu-release 1.0.0

/* ══ Combobox ══════════════════════════════════════════════
   Find one of many by typing (a run, a person, a filter): the field's
   well at 32 (44 on a phone) with a search glyph 16 at its start and,
   once there is something to take back, a clear key (a 24 ghost) at an
   even inset of 4, its corner 6 = 10 - 4. While hits are on their way
   a spinner takes the clear key's place.

   Its list is the menu's float and rows, at least 320 wide, under
   quiet group labels in the order the items first name them. Typing
   filters on each key with no animation (the answer is on the key):
   the typed letters of each hit in ink, the rest in ink-3; the first
   hit is under the keys, so Enter takes it. The first `limit` rows
   show, then a foot says how many more ("8 more · type to narrow").
   With no hit it says so and what to try, then offers its `actions`
   ("Search all runs for “zzq”", "New run named “zzq”").

   While hits are on their way and none has come, it says it is
   searching (never "no match"); with no items and nothing typed, its
   `empty` line; a search that failed (`failed`) says so at once, with a
   Retry row (`onRetry`). Matching folds case, spaces, hyphens and
   underscores ("gpt 4" finds "gpt-4") and reads an item's `keywords`;
   `filter` is your own test, or false for hits a server already chose.
   A row may carry a second line (`description`). Past `limit`, the foot
   is a row: picked, it shows every hit. With `multiple`, each pick is a
   removable chip under the field (Backspace in an empty field takes the
   last), the list stays open, and the form posts each.

   With one chosen its name sits in the field, taken whole when the
   field is come to or opened, or it is picked, so typing replaces it; a
   press in the open field puts the caret where it lands. Until something is typed
   the list is whole (to `limit`), the chosen row marked; Esc, or
   leaving, puts the name back.

   Esc clears what was typed first, then closes. Off with a `reason`
   it stays focusable and read-only, never opens, says why on the line
   under it, and is never sent with its form. On a phone it opens full
   screen over the keyboard: the field at the top with Cancel beside it,
   rows of 44, the list capped above the keyboard. */

import "../tokens.css";
import "../key/Key";
import { Combobox as Base } from "@base-ui/react/combobox";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type KeyboardEvent as Keys,
  type ReactNode,
  useId,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/utils";
import { ChipRow, type ChipRowLabels } from "../chip-row/ChipRow";
import { Field } from "../field/Field";
import { carry, PLACE, useOpen, usePhone } from "../float";
import { composing, pinInput } from "../input";
import { Key, type Step } from "../key/Key";
import { fill, useWords } from "../language";
import { GLYPH, glyph } from "../marks/Marks";
import { CHECK, hush } from "../menu/Menu";
// last, so its rules come after the field's, the float's and the menu's
import "./combobox.css";

const SEARCH = glyph(
  <>
    <circle cx="6.2" cy="6.2" r="3.8" />
    <path d="M9 9l2.8 2.8" />
  </>,
);

/** One row: what it is (`value`), what it reads (`label`), a 16 glyph, its end ("2m", "Run"), the group it heads
 * under ("Recent"), a second line (`description`) and more words it is found by (`keywords`). */
export type ComboboxItem = {
  value: string;
  label: string;
  icon?: ReactNode;
  end?: ReactNode;
  group?: string;
  disabled?: boolean;
  description?: ReactNode;
  keywords?: string[];
};
type Group = { value: string; items: ComboboxItem[] };
// a group of the list's own rows (the foot, Retry): no label
const OWN = "\0";
// case, accents, spaces, hyphens and underscores fold, so "lucia" finds "Lucía" and "gpt 4" finds "gpt-4"
const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .normalize()
    .replace(/[\s_-]+/g, " ");

/** One choice (the default). */
type One = {
  multiple?: false;
  /** The chosen value, when you hold it (with onValueChange). */
  value?: string | null;
  /** The value it starts with, then it holds its own. */
  defaultValue?: string | null;
  /** Called with the value just chosen (null when cleared). */
  onValueChange?: (value: string | null) => void;
  /** One is always chosen: there is no clear key, and words deleted or left half typed give the chosen name back. */
  keep?: boolean;
};
/** Several (a token field): each pick a removable chip under the field. */
type Many = {
  multiple: true;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  keep?: undefined;
};

export type ComboboxProps = Omit<ComponentPropsWithoutRef<"input">, "value" | "defaultValue" | "size" | "children"> & {
  /** The rows, in order; each `group` gets a label where it first appears. */
  items?: ComboboxItem[];
  /** Your own test of a row against what is typed, or false to show every row (hits a server already chose). */
  filter?: false | ((item: ComboboxItem, query: string) => boolean);
  /** What is typed, when you hold it (with onInputValueChange). */
  inputValue?: string;
  /** What it starts typed with. */
  defaultInputValue?: string;
  /** Called with each change to what is typed. */
  onInputValueChange?: (value: string) => void;
  /** With `multiple`: what is typed stays when the field is left, for words that count without a pick. Left out, the
   *  field is emptied. */
  keepTyped?: boolean;
  /** Open, when you hold it (with onOpenChange). */
  open?: boolean;
  /** Open on first render. */
  defaultOpen?: boolean;
  /** Called with the next open state. */
  onOpenChange?: (open: boolean) => void;
  /** How many rows show before the foot (6). */
  limit?: number;
  /** The foot's words for the rows left over. */
  more?: (count: number) => ReactNode;
  /** What it says when nothing matches. */
  none?: (query: string) => ReactNode;
  /** What to try then, in ink-3 under it. */
  noneHint?: ReactNode;
  /** Rows offered when nothing matches ("Search all runs for …"): picking one calls onAction, never chooses it. */
  actions?: (query: string) => ComboboxItem[];
  /** Called with the action row picked and what was typed. */
  onAction?: (value: string, query: string) => void;
  /** On the key's ladder: 24, 28, 32 (the default), 36, 40; or 44, the finger's step (always, on a phone). */
  size?: Step | 44;
  /** Its name, above it. */
  label?: ReactNode;
  /** The sign at the field's start; left out, the search glass (a field for addresses takes a mail sign). */
  icon?: ReactNode;
  /** A line under it. */
  hint?: ReactNode;
  /** What is wrong, in words; its line is kept (pass "" while all is well). */
  error?: ReactNode;
  /** Why it can't be used now (with `disabled`): it stays focusable, and says so on its line. */
  reason?: string;
  /** Hits are on their way: a spinner in the clear key's place. */
  busy?: boolean;
  /** The clear key's name. */
  clear?: string;
  /** The phone's Cancel key's words. */
  cancel?: string;
  /** What it says while busy and no hit has come. */
  searching?: ReactNode;
  /** What it says with no items and nothing typed. */
  empty?: ReactNode;
  /** The search failed: what happened, said at once; the list offers Retry when `onRetry` is given. */
  failed?: ReactNode;
  /** Called when Retry is picked. */
  onRetry?: () => void;
  /** The Retry row's words. */
  retry?: string;
  /** A chip's × name, from its label (several). */
  remove?: (label: string) => string;
  /** Several: the chips stop at two lines; the rest wait behind "+N more", with "Clear all". */
  fold?: boolean;
  /** Several, with `fold`: the chip row's words. */
  chips?: Partial<ChipRowLabels>;
} & (One | Many);

/** Its words, for a language pack ("core-combobox"); each has a prop of its own too. */
export const COMBOBOX_LABELS = {
  more: "Show {n} more",
  none: "No match for “{q}”",
  clear: "Clear",
  cancel: "Cancel",
  searching: "Searching",
  empty: "Nothing to choose yet",
  retry: "Try again",
  remove: "Remove “{label}”",
};

export const Combobox = forwardRef<HTMLInputElement, ComboboxProps>(function Combobox(
  {
    items = [],
    filter,
    multiple,
    value,
    defaultValue,
    onValueChange,
    keep,
    inputValue,
    defaultInputValue,
    onInputValueChange,
    keepTyped,
    open,
    defaultOpen,
    onOpenChange,
    limit = 6,
    more: moreOf,
    none: noneOf,
    noneHint,
    actions,
    onAction,
    icon,
    reason,
    busy,
    clear: clearIs,
    cancel: cancelIs,
    searching: searchingIs,
    empty: emptyIs,
    failed,
    onRetry,
    retry: retryIs,
    remove: removeOf,
    fold: capped,
    chips,
    name,
    required,
    disabled,
    readOnly,
    className,
    ...rest
  },
  ref,
) {
  const W = useWords("core-combobox", COMBOBOX_LABELS, {
    clear: clearIs,
    cancel: cancelIs,
    retry: retryIs,
  });
  const { clear, cancel, retry } = W;
  const more = moreOf ?? ((n: number) => fill(W.more, { n }));
  const none = noneOf ?? ((q: string) => fill(W.none, { q }));
  const remove = removeOf ?? ((label: string) => fill(W.remove, { label }));
  const searching = searchingIs ?? W.searching;
  const empty = emptyIs ?? W.empty;
  const bar = useRef<HTMLDivElement>(null);
  const pop = useRef<HTMLDivElement | null>(null);
  const uid = useId();
  // the choice (several: their values): held by you (with its handler) or by itself; a change you make never calls
  // you back
  const [mine, setMine] = useState<string | string[] | null>(defaultValue ?? (multiple ? [] : null));
  const picked = value === undefined ? mine : value;
  const setValue = (n: string | string[] | null) => {
    setMine(n);
    if (n !== picked) (onValueChange as ((v: unknown) => void) | undefined)?.(n);
  };
  // the choice is its values, never the rows on show: one whose row a search left out keeps the row it was last seen
  // with (none yet: its value, as a select reads; nothing while the rows are on their way), and its form still sends it
  const [seen] = useState(() => new Map<string, ComboboxItem>());
  const rowOf = (v: string) => {
    const row = items.find((i) => i.value === v) ?? seen.get(v);
    if (row) seen.set(v, row);
    return row ?? { value: v, label: busy && !multiple ? "" : v };
  };
  const many = multiple ? ((picked ?? []) as string[]).map(rowOf) : [];
  const [all, setAll] = useState(false);
  // a pick of the list's own row (the foot, Retry, an action) keeps what is typed
  const own$ = useRef(false);
  const [shown, setShown] = useOpen(open, defaultOpen, onOpenChange);
  const full = (usePhone() && shown) || undefined;
  const held = !!(disabled && reason);
  // nothing to change: off, or only to be read (its picks stay, with no way to remove one, and the list stays shut)
  const lock = disabled || readOnly;
  const chosen = multiple || !picked ? (items.find((i) => i.value === picked) ?? null) : rowOf(picked as string);
  // what is typed: held by you, or by itself until the choice changes, when the field reads the chosen name
  const [own, setOwn] = useState<[unknown, string]>([
    defaultInputValue == null ? Number.NaN : picked,
    defaultInputValue ?? "",
  ]);
  const typed = inputValue ?? (multiple || own[0] === picked ? own[1] : (chosen?.label ?? ""));
  const setTyped = (n: string) => {
    setOwn([picked, n]);
    onInputValueChange?.(n);
  };
  // one that is always chosen is read again, whatever was left typed
  const again = () => {
    if (keep && chosen && typed !== chosen.label) setTyped(chosen.label);
  };
  // what lights up is what the person typed, never the chosen name sitting in the field
  const said = typed.trim();
  const q = (chosen?.label === typed ? "" : said).toLowerCase();
  const hits =
    q && filter !== false
      ? items.filter((i) =>
          filter ? filter(i, said) : fold([i.label, ...(i.keywords ?? [])].join(" ")).includes(fold(q)),
        )
      : items;
  // busy with nothing yet is searching, never a miss; a failure is said over all else
  const wait = busy && !failed && !hits.length;
  const miss = q && !hits.length && !busy && !failed;
  const bare = !items.length && !q && !busy && !failed;
  const RETRY: ComboboxItem = { value: `${OWN}retry`, label: retry, group: OWN };
  const acts = failed ? (onRetry ? [RETRY] : []) : miss ? (actions?.(said) ?? []) : [];
  const cut = acts.length || failed ? [] : all ? hits : hits.slice(0, limit);
  // past the limit the foot is a row: picked, every hit shows
  const MORE: ComboboxItem = { value: `${OWN}more`, label: "", group: OWN };
  const rows = acts.length ? acts : hits.length > cut.length ? [...cut, MORE] : cut;
  const groups: Group[] = [];
  for (const i of rows) {
    const g = i.group ?? "";
    const at = groups.find((x) => x.value === g);
    if (at) at.items.push(i);
    else groups.push({ value: g, items: [i] });
  }
  // a hit's typed letters in ink (an action row, which matched nothing, reads plain)
  const lit = (s: string) => {
    const from = q && hits.length ? fold(s).indexOf(fold(q)) : -1;
    if (from < 0) return s;
    // a place in the folded words, back in the words as written
    const place = (n: number) => {
      let i = 0;
      while (i < s.length && fold(s.slice(0, i + 1)).length <= n) i++;
      return i;
    };
    const [a, b] = [place(from), place(from + fold(q).length)];
    return (
      <span className="mu-combo-hit">
        {s.slice(0, a)}
        <b>{s.slice(a, b)}</b>
        {s.slice(b)}
      </span>
    );
  };
  // one choice: the chosen name taken whole, once the press or key that asked is done with the caret, and only while
  // the field still has the focus (words taken in a field already left would draw the next Tab back to it)
  const whole = (name = chosen?.label) =>
    requestAnimationFrame(() => {
      const t = bar.current?.querySelector("input");
      if (t && t === document.activeElement && t.value === name) t.select();
    });
  // PageUp and PageDown move the keys' row a view's worth, an arrow at a time, each drawn before the next (the list
  // reads its row from what was drawn); the arrows stop at the ends, so a page key never wraps
  const keys = (e: Keys<HTMLInputElement>) => {
    if (composing(e)) return;
    // several: Backspace in an empty field takes the last chip
    if (multiple && !lock && e.key === "Backspace" && !typed && many.length)
      setValue(many.slice(0, -1).map((i) => i.value));
    // words that count without a pick: the space after a comma is typed, never a press on the list's row
    if (keepTyped && e.key === " " && !typed) (e as { preventBaseUIHandler?(): void }).preventBaseUIHandler?.();
    const p = pop.current;
    const down = e.key === "PageDown";
    if (!p || (!down && e.key !== "PageUp")) return;
    e.preventDefault();
    const t = e.currentTarget;
    for (let n = p.clientHeight / (p.querySelector<HTMLElement>(".mu-menu-item")?.offsetHeight || 1e9) - 1; n-- >= 1; )
      flushSync(() =>
        t.dispatchEvent(new KeyboardEvent("keydown", { key: `Arrow${down ? "Down" : "Up"}`, bubbles: true })),
      );
  };
  return (
    <Base.Root
      // its hidden form input keeps to the start edge, so right to left it never holds the page past it
      inputRef={pinInput()}
      items={groups}
      multiple={multiple}
      filter={null}
      // the first row is under the keys from the moment it opens (Base UI takes "always"; its Root types say boolean)
      autoHighlight={"always" as never}
      value={multiple ? many : chosen}
      // an action row picked is never chosen: it calls onAction with what was typed; the foot shows every hit, Retry
      // calls onRetry
      onValueChange={(v, d) => {
        // Esc with the list already shut takes back no choice; what stands round the field hears it
        if (d.reason === "escape-key") {
          if (!q) d.allowPropagation();
          return d.cancel();
        }
        // a single value cleared (its words deleted) comes as null: no row, never a list holding null
        const list = multiple ? ((v as ComboboxItem[] | null) ?? []) : v ? [v as ComboboxItem] : [];
        const i = list.find((x) => x.value.startsWith(OWN) || acts.includes(x));
        own$.current = !!i;
        // the host may hand over other rows in answer to the pick
        if (!i) for (const x of list) seen.set(x.value, x);
        if (i?.value === MORE.value) setAll(true);
        else if (i?.value === RETRY.value) onRetry?.();
        else if (i) onAction?.(i.value, said);
        else if (multiple) {
          // several: the pick joins the chips and what was typed goes, for the next
          setValue(list.map((x) => x.value));
          setTyped("");
        } else if (list[0] || !keep) {
          setValue(list[0]?.value ?? null);
          // the next search starts over the name just picked, never after it
          if (list[0]) whole(list[0].label);
        }
      }}
      inputValue={typed}
      // nothing new is no change: an input method's word that ends as it began (a composition cancelled) moves no row
      // back to the top; nor is a pick of the list's own row (the foot, Retry)
      onInputValueChange={(n, d) =>
        n === typed ||
        (!q && d.reason === "escape-key") ||
        (own$.current && (d.reason as string) === "item-press") ||
        (keepTyped && !n && (d.reason as string) === "input-clear" && !("isItemPress" in d && d.isItemPress))
          ? d.cancel()
          : setTyped(n)
      }
      loopFocus={false}
      open={shown}
      onOpenChange={(o, d) => {
        // held it never opens; Esc clears what was typed first, and the next Esc closes; the foot keeps it open
        // a press opens nothing until it is let go on the field (the field's click opens it): let go elsewhere, it
        // was never a press
        if (o && (held || readOnly || (d.reason as string) === "input-press")) return;
        // several: a pick keeps the list open
        if (!o && multiple && (d.reason as string) === "item-press" && !own$.current) return d.cancel();
        if (!o && own$.current && (d.reason as string) === "item-press") {
          own$.current = false;
          if (!acts.length || failed) return d.cancel();
        }
        if (!o && d.reason === "escape-key" && q) {
          d.cancel();
          setTyped(chosen?.label ?? "");
          // the chosen name is back, whole again
          whole();
        } else {
          setShown(o);
          if (!o) setAll(false);
          if (!o && (d.reason as string) !== "item-press") again();
        }
      }}
      name={held ? undefined : name}
      required={required}
      disabled={!held && disabled}
      readOnly={held || readOnly}
    >
      <div data-mu-system="core" className={cn("mu-combo", className)} data-full={full}>
        <div ref={bar} className="mu-combo-bar">
          <Base.Input
            ref={ref}
            render={
              <Field
                data-slot="combobox"
                data-mu-layer-trigger={held ? undefined : ""}
                {...rest}
                reason={reason}
                disabled={disabled}
                readOnly={readOnly}
                // several: the picks are its value, so the words typed are needed only while there are none
                required={required && !many.length}
                aria-required={required || undefined}
                aria-busy={busy || undefined}
                onFocus={(e) => {
                  rest.onFocus?.(e);
                  // by a press, its click has the say
                  if (!e.currentTarget.matches(":active")) whole();
                }}
                onBlur={(e) => {
                  rest.onBlur?.(e);
                  // left with its list already shut: the choice kept is read again
                  if (!shown) again();
                }}
                onClick={(e) => {
                  rest.onClick?.(e);
                  if (lock) return;
                  const { selectionStart: a, selectionEnd: b, value: v } = e.currentTarget;
                  // the press that opens it; words dragged over stay as dragged
                  if (!shown && !((Number(b) - Number(a)) % v.length)) whole();
                  setShown(true);
                }}
                start={icon ?? SEARCH}
                end={
                  busy ? (
                    <span className="mu-key-spin mu-combo-spin" aria-hidden="true" />
                  ) : (
                    (typed || many.length > 0) &&
                    !(lock || keep) && (
                      <Key
                        size={24}
                        intent="ghost"
                        label={clear}
                        icon={glyph(GLYPH.failed)}
                        tabIndex={-1}
                        // a press keeps focus in the field
                        onMouseDown={(e) => e.preventDefault()}
                        onClick={() => {
                          setTyped("");
                          setValue(multiple ? [] : null);
                        }}
                      />
                    )
                  )
                }
                onKeyDownCapture={hush}
                onKeyDown={keys}
              />
            }
          />
          {full && (
            <Key
              size={40}
              intent="ghost"
              onClick={() => {
                setShown(false);
                // and the keyboard goes down
                bar.current?.querySelector("input")?.blur();
              }}
            >
              {cancel}
            </Key>
          )}
        </div>
        {/* several: each pick a chip, its × named for it (none when nothing can change) */}
        <ChipRow
          className="mu-combo-chips"
          fold={capped}
          labels={chips}
          items={many.map((i) => ({ id: i.value, label: i.label, removeLabel: remove(i.label) }))}
          onRemove={lock ? undefined : (v) => setValue(many.flatMap((x) => (x.value === v ? [] : x.value)))}
          onClear={lock ? undefined : () => setValue([])}
        />
      </div>
      <Base.Portal>
        <Base.Positioner
          {...PLACE}
          align="start"
          data-mu-system="core"
          className="mu-float-pos"
          // under the well (a phone: under the bar, the window's width)
          anchor={() => (full ? bar.current : (bar.current?.querySelector(".mu-fbox") ?? null))}
          {...(full && { sideOffset: 0, collisionPadding: 0 })}
        >
          <Base.Popup
            ref={(el) => {
              pop.current = el;
              carry(bar.current, el);
            }}
            data-mu-system="core"
            data-mu-layer="combobox"
            data-full={full}
            className="mu-float mu-menu mu-combo-list"
          >
            {/* a failure is said at once; searching, no match and nothing yet politely */}
            {failed && (
              <div role="alert" className="mu-combo-none">
                <b>{failed}</b>
              </div>
            )}
            <Base.Status>
              {(wait || bare) && <div className="mu-combo-none">{wait ? searching : empty}</div>}
              {miss && (
                <div className="mu-combo-none">
                  <b>{none(said)}</b>
                  {noneHint}
                </div>
              )}
            </Base.Status>
            <Base.List>
              {(g: Group) => (
                <Base.Group key={g.value} items={g.items}>
                  {g.value && g.value !== OWN && <Base.GroupLabel className="mu-menu-label">{g.value}</Base.GroupLabel>}
                  <Base.Collection>
                    {(i: ComboboxItem) =>
                      i.value === MORE.value ? (
                        <Base.Item key={i.value} value={i} className="mu-menu-item mu-combo-more">
                          {more(hits.length - cut.length)}
                        </Base.Item>
                      ) : (
                        <Base.Item
                          key={i.value}
                          value={i}
                          disabled={i.disabled}
                          aria-describedby={i.description ? `${uid}${i.value}` : undefined}
                          className="mu-menu-item"
                        >
                          {i.icon}
                          <span className="mu-menu-words">{lit(i.label)}</span>
                          {i.end && <span className="mu-menu-end">{i.end}</span>}
                          <Base.ItemIndicator className="mu-menu-end">{CHECK}</Base.ItemIndicator>
                          {/* the menu's second line under the words */}
                          {i.description && (
                            <span id={`${uid}${i.value}`} className="mu-menu-reason">
                              {i.description}
                            </span>
                          )}
                        </Base.Item>
                      )
                    }
                  </Base.Collection>
                </Base.Group>
              )}
            </Base.List>
          </Base.Popup>
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
});
