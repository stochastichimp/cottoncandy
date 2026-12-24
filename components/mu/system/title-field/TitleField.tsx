"use client";
// @mu-release 1.0.0

/* ══ Title field ═════════════════════════════════════════════
   A title you rename where it stands: press it, type, and it is kept.

   The one idea: the title is the field. Two things lie in one place, set in one type to the pixel: the heading, which
   is what you see at rest, and the core's textarea over it, which nobody sees until it has the caret. A press lands in
   the textarea, so the browser itself puts the caret between the letters you pressed, a double press takes a word, and
   a finger gets its own handles. The heading gives the pair its size, so a long title wraps, and a longer one makes
   room as it is typed; nothing is measured.

   Enter keeps it, and so does leaving; Escape puts it back. After Enter the title rests with the keyboard still on it,
   so the next Tab goes on from here; a letter, Enter or a press starts again. A finger's keyboard goes away.

   Saving is silent: the new words stand at once. Only when the answer takes more than half a second does a thin line
   draw itself along their foot, once. Refused, your words stay and one line under them says so, with Try again and
   Undo (a finger has no Escape). Emptied, the old title shows through in the quiet ink, and leaving it so brings it
   back and says why.

   Built on the core: Textarea (its keys, its keyboard's room), Key, Mark, GrowRow, the action, the announcer. */

import "../core/tokens.css";
import "./title-field.css";
import { type ComponentProps, type MouseEvent, useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { reasonOf, settle } from "../core/action";
import { announce } from "../core/announcer/Announcer";
import { GrowRow } from "../core/grow-row/GrowRow";
import { focusBy } from "../core/input";
import { Key } from "../core/key/Key";
import { fill, type SomeOf, useWords } from "../core/language";
import { Mark } from "../core/marks/Marks";
import { Textarea } from "../core/textarea/Textarea";

/** page: what the whole page is about (24/28); section: a heading inside it (18/26); row: a name in a list (14/20). */
export type TitleFieldPlace = "page" | "section" | "row";

export type TitleFieldLabels = {
  /** The field's name to a screen reader: "Project name", "File name". */
  name: string;
  /** What an untitled one shows, in the quiet ink. */
  placeholder: string;
  /** Said to a reader once it is kept. */
  kept: string;
  /** The line under a refused one; the refusal's own words take its place when it brings some. */
  failed: string;
  retry: string;
  undo: string;
  /** The line after it was left empty. */
  empty: string;
};
/** Its English, and the language pack's keys for "title-field". */
export const TITLE_FIELD_LABELS: TitleFieldLabels = {
  name: "Title",
  placeholder: "Untitled",
  kept: "Renamed to {name}",
  failed: "This didn't save.",
  retry: "Try again",
  undo: "Undo",
  empty: "It can't be empty, so the old one is back.",
};

export type TitleFieldProps = Omit<ComponentProps<"div">, "children" | "defaultValue"> & {
  /** The title, held by you. */
  value?: string;
  /** The title it starts with, when it holds its own. */
  defaultValue?: string;
  /** The new title, trimmed and on one line, when a person keeps it. A promise is waited for; a throw or a refused
   *  promise keeps their words with a line under them (an Error's own message is that line). */
  onValueChange?: (value: string) => unknown;
  place?: TitleFieldPlace;
  /** The heading's level: 1 for a page, 2 for a section; a row is no heading unless you give it one. */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /** It can be read, not renamed. */
  readOnly?: boolean;
  /** The caret starts in it: something just made. */
  autoFocus?: boolean;
  /** A refusal, after the part has said it; never rethrown. */
  onActionError?: (error: unknown) => unknown;
  labels?: SomeOf<TitleFieldLabels>;
};

/** How long the line about an empty title stays (ms); its next edit folds it at once. */
const STAYS = 6000;
type Note = { is: "failed" | "empty"; words: string; text: string };

export function TitleField({
  value,
  defaultValue = "",
  onValueChange,
  place = "page",
  level = place === "page" ? 1 : place === "section" ? 2 : undefined,
  readOnly,
  autoFocus,
  onActionError,
  labels,
  className,
  ref,
  ...rest
}: TitleFieldProps) {
  const L = useWords("title-field", TITLE_FIELD_LABELS, labels);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const field = useRef<HTMLTextAreaElement>(null);
  const line = useId();

  const [own, setOwn] = useState(defaultValue);
  const now = value ?? own;
  // what is being typed (none: it rests); what is on its way; the line under it, kept while it folds
  const [draft, setDraft] = useState<string | null>(null);
  const [out, setOut] = useState<string | null>(null);
  const [note, setNote] = useState<Note>();
  const [open, setOpen] = useState(false);
  const refused = open && note?.is === "failed";
  const rests = out ?? (refused ? note.text : now);
  const shown = draft ?? rests;
  // a key and the blur it causes land in one turn, before a render: both read what was typed last
  const typed = useRef<string | null>(null);
  const type = (words: string | null) => {
    typed.current = words;
    setDraft(words);
  };
  // the newest one sent; an older answer changes nothing
  const sent = useRef(0);
  const pressed = useRef(false);
  const quiet = useRef(false);

  const say = (words: string) => root.current && announce(root.current, words);
  const tell = (next: Note) => {
    setNote(next);
    setOpen(true);
    say(next.words);
  };
  const send = (text: string) => {
    const id = ++sent.current;
    setOut(text);
    settle(
      () => onValueChange?.(text),
      () => {
        if (id !== sent.current) return;
        setOwn(text);
        setOut(null);
        setOpen(false);
        say(fill(L.kept, { name: text }));
      },
      (error) => {
        if (id === sent.current) {
          setOut(null);
          tell({ is: "failed", words: reasonOf(error) || L.failed, text });
        }
        onActionError?.(error);
      },
    );
  };
  /** Keeps what is typed. `again`: a refused title goes out once more even as it stands. */
  const keep = (again?: boolean) => {
    const text = (typed.current ?? rests).trim().replace(/\s+/g, " ");
    type(null);
    if (!text) {
      if (now) tell({ is: "empty", words: L.empty, text: now });
      return;
    }
    if (text === now) setOpen(false);
    else if (text !== rests || (again && refused)) send(text);
  };
  const back = () => {
    if (refused) {
      // a try still out answers nobody
      sent.current++;
      setOut(null);
    }
    type(null);
    setOpen(false);
  };
  /** After Enter, Escape or a key of the line: a keyboard stays on the title, a finger's goes away. */
  const stand = () => {
    if (matchMedia("(pointer: coarse)").matches) return field.current?.blur();
    if (document.activeElement === field.current) return;
    quiet.current = true;
    focusBy(field.current);
    quiet.current = false;
  };

  useEffect(() => {
    if (autoFocus) focusBy(field.current);
  }, [autoFocus]);
  useEffect(() => {
    if (!open || note?.is !== "empty") return;
    const t = setTimeout(() => setOpen(false), STAYS);
    return () => clearTimeout(t);
  }, [open, note]);

  // a press on a key leaves the caret where it is, so leaving never sends what Undo is about to put back
  const stay = (e: MouseEvent) => e.preventDefault();
  const Tag = level ? (`h${level}` as const) : "span";
  const heading = (
    <Tag className="mu-title-field-words" data-empty={!shown || undefined}>
      <bdi>{shown || now || L.placeholder}</bdi>
    </Tag>
  );
  return (
    <div
      data-slot="title-field"
      {...rest}
      ref={root}
      data-mu-system
      data-place={place}
      data-editing={draft !== null || undefined}
      data-readonly={readOnly || undefined}
      data-busy={out !== null || undefined}
      data-open={open || undefined}
      className={cn("mu-title-field", className)}
    >
      <div className="mu-title-field-box">
        {heading}
        {!readOnly && (
          <Textarea
            ref={field}
            className="mu-title-field-input"
            rows={1}
            dir="auto"
            aria-label={L.name}
            aria-busy={out !== null || undefined}
            aria-invalid={refused || undefined}
            aria-describedby={open ? line : undefined}
            placeholder={now || L.placeholder}
            value={shown}
            autoComplete="off"
            commitOn="enter"
            // resting with the keyboard still on it, Enter starts again
            onCommit={() => {
              if (typed.current === null) return type(rests);
              keep(true);
              stand();
            }}
            onRevert={
              refused || (draft !== null && draft !== rests)
                ? () => {
                    back();
                    stand();
                  }
                : undefined
            }
            onPointerDown={() => {
              pressed.current = document.activeElement !== field.current;
              if (!pressed.current && typed.current === null) type(rests);
            }}
            onFocus={(e) => {
              // from the keyboard the caret stands after the last letter; a press has put it where it landed. Safari
              // sets its own caret once it has told us, so it is said again a frame on
              const t = e.currentTarget;
              const end = () => t.value === rests && t.setSelectionRange(rests.length, rests.length);
              if (!pressed.current) {
                end();
                requestAnimationFrame(end);
              }
              pressed.current = false;
              if (!quiet.current) type(rests);
            }}
            onChange={(e) => {
              type(e.target.value.replace(/\s*\n\s*/g, " "));
              if (note?.is === "empty") setOpen(false);
            }}
            onBlur={(e) => {
              if (typed.current === null) return;
              // on to Try again or Undo: what is typed waits for that key
              if (refused && root.current?.contains(e.relatedTarget)) {
                setNote({ ...note, text: typed.current });
                return type(null);
              }
              keep();
            }}
          />
        )}
      </div>
      {!readOnly && (
        <GrowRow open={open} bleed>
          <div id={line} className="mu-title-field-line" data-state={note?.is === "failed" ? "failed" : undefined}>
            {note?.is === "failed" && <Mark mark="failed" />}
            <span className="mu-title-field-why" dir="auto">
              {note?.words}
            </span>
            {note?.is === "failed" && (
              <span className="mu-title-field-keys">
                <Key
                  size={24}
                  intent="ghost"
                  onMouseDown={stay}
                  busy={out !== null}
                  onClick={() => {
                    keep(true);
                    stand();
                  }}
                >
                  {L.retry}
                </Key>
                <Key
                  size={24}
                  intent="ghost"
                  className="mu-title-field-undo"
                  onMouseDown={stay}
                  onClick={() => {
                    back();
                    stand();
                  }}
                >
                  {L.undo}
                </Key>
              </span>
            )}
          </div>
        </GrowRow>
      )}
    </div>
  );
}
