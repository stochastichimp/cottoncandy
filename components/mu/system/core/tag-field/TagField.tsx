"use client";
// @mu-release 1.0.0

/* ══ Tag field ═════════════════════════════════════════════
   Words of a person's own, kept as chips under the core field: type a
   word and press Enter or a comma (a full-width one too) and it becomes
   a chip; a pasted list ("design, billing, q2") becomes one chip each.
   Backspace in the empty field marks the last chip, and again removes
   it. Leaving the field with a word typed keeps it as words. A word the
   field already holds (case and accents set aside, never a mark that
   makes another word) stays as text, says
   so in the field's line and lights its chip; so does one the host
   refuses, in the host's words. Enter never adds while an input method
   composes. Off with a reason, or read-only, the chips carry no ×. The
   chips are the core chip row: the well, 6, the one line, 6, the
   chips; with `fold` they stop at two lines. In a form each tag is sent
   under `name`. */

import "../tokens.css";
import "./tag-field.css";
import {
  type ClipboardEvent,
  type CompositionEvent,
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { announce } from "../announcer/Announcer";
import { ChipRow, type ChipRowLabels } from "../chip-row/ChipRow";
import { Field, type FieldProps } from "../field/Field";
import { useValue } from "../float";
import { formatNumber, wordKey } from "../format";
import { composing, focusBy } from "../input";
import { fill, useWords } from "../language";
import { useLocale } from "../locale";

export type TagFieldLabels = {
  /** A word the field already holds, with `{tag}`. */
  repeat: string;
  /** No room for another, with `{max}`. */
  full: string;
  /** Why a form can't be sent while it is required, no tag is there and the words typed are none yet. */
  needed: string;
  /** Said to a screen reader when Backspace marks the last chip, with `{tag}`. */
  marked: string;
  /** A chip's × and what is said once it is gone, each with `{tag}`. */
  remove: string;
  removed: string;
  /** The chips, named for a screen reader when the field has no label. */
  tags: string;
  /** The chip row's own words (with `fold`). */
  row: Partial<ChipRowLabels>;
};

export const TAG_LABELS: TagFieldLabels = {
  repeat: "“{tag}” is a label already.",
  full: "{max} is the most. Remove one to add another.",
  needed: "Type a label and press Enter.",
  marked: "Backspace again removes “{tag}”.",
  remove: "Remove “{tag}”",
  removed: "Removed “{tag}”.",
  tags: "Labels",
  row: {},
};

export type TagFieldProps = Omit<
  FieldProps,
  "value" | "defaultValue" | "onChange" | "onCommit" | "onRevert" | "type" | "validate" | "count" | "valid" | "end"
> & {
  /** The tags, when you hold them (with onValueChange). */
  value?: string[];
  defaultValue?: string[];
  /** Told the tags after each word added or chip removed. */
  onValueChange?: (tags: string[]) => void;
  /** A word it won't take: why, in words. The word stays in the field as text. */
  refuse?: (tag: string, tags: string[]) => string | undefined;
  /** Leaving the field adds the word that stands in it, as Enter does: for a list that is sent, so nothing typed is
   *  left out. */
  addOnLeave?: boolean;
  /** Told the words that stand in the field and are no tag yet. */
  onTypedChange?: (typed: string) => void;
  /** The most it holds. */
  max?: number;
  /** Stop at two lines of chips; the rest wait behind "+N more", with "Clear all". */
  fold?: boolean;
  labels?: Partial<TagFieldLabels>;
  /** The locale its words are compared in; left out, the app's. */
  locale?: string;
};

// a comma, as each of the three languages types it, or a line's end in a pasted list
const BREAK = /[,，、\n]/;
const put = (words: string, tag: string) => fill(words, { tag });

export const TagField = forwardRef<HTMLInputElement, TagFieldProps>(function TagField(
  {
    value,
    defaultValue,
    onValueChange,
    refuse,
    addOnLeave,
    onTypedChange,
    max,
    fold,
    labels,
    locale,
    name,
    label,
    hint,
    error,
    className,
    onKeyDown,
    onBlur,
    onPaste,
    onCompositionEnd,
    ...rest
  },
  ref,
) {
  const L = useWords("core-tag-field", TAG_LABELS, labels);
  const at = useLocale(locale);
  const own = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => own.current as HTMLInputElement);
  const [tags, setTags] = useValue<string[]>(value, defaultValue ?? [], onValueChange);
  const [typed, setTyped] = useValue<string>(undefined, "", onTypedChange);
  // what the line says about the words that stayed, and the chip they repeat
  const [wrong, setWrong] = useState("");
  const [lit, setLit] = useState<string | null>(null);
  // the last chip, marked by a Backspace in the empty field
  const [marked, setMarked] = useState(false);
  const held = !!(rest.disabled && rest.reason);
  const still = !!rest.disabled || !!rest.readOnly;
  // required is met by a tag, never by the words that are none yet: the form waits, and says why
  const lacks = rest.required && !tags.length && typed ? wrong || L.needed : "";
  useEffect(() => own.current?.setCustomValidity(lacks), [lacks]);

  /* words become chips: each new one joins; the first that is a repeat, one too many or refused stays in the field
     as text with its reason, and `rest` (what was typed after the last comma) follows it or takes its place */
  const add = (words: string[], after = "") => {
    const next = [...tags];
    let stays = "";
    let why = "";
    let twin: string | undefined;
    for (const w of words.map((x) => x.trim()).filter(Boolean)) {
      const same = next.find((t) => wordKey(t, at) === wordKey(w, at));
      const no = same
        ? put(L.repeat, w)
        : max != null && next.length >= max
          ? L.full.replace("{max}", formatNumber(max, undefined, at))
          : refuse?.(w, next);
      if (!no) next.push(w);
      else if (!why) {
        stays = w;
        why = no;
        twin = same;
      }
    }
    if (next.length !== tags.length) setTags(next);
    setTyped(stays || after);
    setWrong(why);
    setLit(twin ?? null);
    setMarked(false);
  };
  const remove = (tag: string) => {
    setTags(tags.filter((t) => t !== tag));
    setMarked(false);
    if (tag === lit) setLit(null);
    announce(own.current, put(L.removed, tag));
    // the chip is gone, and its × with it: the field takes the focus back
    focusBy(own.current);
  };
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || composing(e) || still) return;
    const last = tags.at(-1);
    if (e.key === "Enter" && typed.trim()) {
      // a word typed: Enter makes it a chip and never sends the form
      e.preventDefault();
      add([typed]);
    } else if (e.key === "Backspace" && !typed && last != null) {
      if (marked) remove(last);
      else {
        setMarked(true);
        announce(own.current, put(L.marked, last));
      }
    } else if (e.key === "Escape" && (marked || typed)) {
      // Escape lets the marked chip go, then empties the words; with neither it is the page's own
      e.preventDefault();
      e.stopPropagation();
      if (marked) return setMarked(false);
      setTyped("");
      setWrong("");
      setLit(null);
    } else if (e.key.length === 1 || e.key === "Tab") setMarked(false);
  };
  const said = error || wrong;
  const title = typeof label === "string" ? label : (rest["aria-label"] ?? L.tags);
  return (
    <div data-mu-system="core" className={cn("mu-tag-field", className)}>
      <Field
        autoComplete="off"
        enterKeyHint="done"
        {...rest}
        ref={own}
        label={label}
        value={typed}
        hint={said ? undefined : hint}
        // one line under the well: the hint, the reason it is off or what is wrong; with none of them it takes no room,
        // unless you keep one yourself (`error=""`)
        data-line={error === "" ? undefined : "none"}
        error={said || (hint != null || held ? undefined : "")}
        // the chips are its value: the words typed are needed only while there are none
        required={rest.required && !tags.length}
        aria-required={rest.required || undefined}
        onChange={(e) => {
          const text = e.target.value;
          // while an input method composes, its 、 is still being chosen: the words are split once it ends
          if ((e.nativeEvent as InputEvent).isComposing) return setTyped(text);
          const parts = text.split(BREAK);
          const after = parts.pop() ?? "";
          if (parts.length) return add(parts, after.trimStart());
          setTyped(text);
          setWrong("");
          setLit(null);
          setMarked(false);
        }}
        onPaste={(e: ClipboardEvent<HTMLInputElement>) => {
          onPaste?.(e);
          const text = e.clipboardData.getData("text");
          if (e.defaultPrevented || still || !BREAK.test(text)) return;
          // a pasted list: every word of it a chip, joined to what was typed before the caret
          e.preventDefault();
          add(`${typed}${text}`.split(BREAK));
        }}
        onCompositionEnd={(e: CompositionEvent<HTMLInputElement>) => {
          onCompositionEnd?.(e);
          const parts = e.currentTarget.value.split(BREAK);
          const after = parts.pop() ?? "";
          if (parts.length) add(parts, after.trimStart());
        }}
        onKeyDown={keys}
        onBlur={(e: FocusEvent<HTMLInputElement>) => {
          onBlur?.(e);
          setMarked(false);
          if (addOnLeave && !still && typed.trim()) add([typed]);
        }}
      />
      <ChipRow
        role="group"
        aria-label={title}
        aria-labelledby={rest["aria-labelledby"]}
        fold={fold}
        labels={L.row}
        items={tags.map((t, i) => ({
          id: t,
          label: t,
          removeLabel: put(L.remove, t),
          marked: marked && i === tags.length - 1,
          lit: t === lit,
        }))}
        onRemove={still ? undefined : remove}
        onClear={
          still
            ? undefined
            : () => {
                setTags([]);
                // the row and its keys are gone: the field takes the focus back
                focusBy(own.current);
              }
        }
      />
      {name != null &&
        !held &&
        !rest.disabled &&
        tags.map((t) => <input key={t} type="hidden" name={name} value={t} />)}
    </div>
  );
});
