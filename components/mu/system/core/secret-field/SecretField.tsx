"use client";
// @mu-release 1.0.0

/* ══ Secret field ══════════════════════════════════════════
   A key or a password in the core field's well: masked as dots, with an
   eye key at the well's end that shows and hides it (it stays pressed
   while shown) and, once there is something to copy, the core copy key,
   which copies it without showing it. Shown, the words are in mono, so
   0 and O, l and 1 can be told apart. The secret is never written into
   the page's markup: not as the field's value attribute, not in a key's
   name (the copy key is named by `labels.copy`, never by its text), and
   never in what a server renders.

   `saved` is a secret the host already holds. It never sits in the
   field: the well stays empty and the line under it says so ("Saved.
   Paste a new key to replace it."). The eye key fetches it through
   `onFetch` (the key is busy meanwhile), shows it read-only, and hiding
   empties the well and forgets it again; the copy key fetches it and
   copies it without showing it. A fetch that is refused says so in the
   line, and a saved secret with no `onFetch` can't be shown: its eye key
   is off and says why. Words typed into a saved field are a new secret,
   shown and copied like any other. It takes the core field's frame:
   label, hint, error, required, read-only, off with a reason. */

import "../tokens.css";
import "../field/Field"; // first, so the keys' gap and size in the well (secret-field.css) come after the field's own
import "../copy-key/CopyKey";
import "./secret-field.css";
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { settle } from "../action";
import { CopyKey } from "../copy-key/CopyKey";
import { Field, type FieldProps } from "../field/Field";
import { useOpen, useValue } from "../float";
import { Eye, EyeOff } from "../icon/icons";
import { focusBy } from "../input";
import { Key } from "../key/Key";
import { useWords } from "../language";

export type SecretFieldLabels = {
  /** The key that pastes into an empty field (`paste`). */
  paste?: string;
  /** The eye key's name while the secret is masked. */
  show?: string;
  /** The eye key's name while it is shown. */
  hide?: string;
  /** The copy key's name (never the secret itself). */
  copy?: string;
  /** Under an empty field that holds a saved secret. */
  saved?: string;
  /** Under the field while a saved secret is shown. */
  savedShown?: string;
  /** Said while a saved secret is fetched. */
  fetching?: string;
  /** Under the field when the fetch was refused. */
  failed?: string;
  /** Why the eye key is off when a saved secret can't be fetched (no `onFetch`). */
  unreadable?: string;
};

const WORDS: Required<SecretFieldLabels> = {
  paste: "Paste",
  show: "Show the key",
  hide: "Hide the key",
  copy: "Copy the key",
  saved: "Saved. Paste a new key to replace it.",
  savedShown: "Saved. Shown until you hide it.",
  fetching: "Fetching the key",
  failed: "Couldn't fetch the key. Try again.",
  unreadable: "A saved key can't be shown again.",
};

export type SecretFieldProps = Omit<
  FieldProps,
  "value" | "defaultValue" | "onChange" | "type" | "start" | "end" | "valid" | "count"
> & {
  /** The secret, when you hold it (with onValueChange). Never written into the markup. */
  value?: string;
  /** The secret it starts with, then it keeps its own. */
  defaultValue?: string;
  /** Every change to the words. */
  onValueChange?: (value: string) => void;
  /** Shown, when you hold it (with onShownChange). */
  shown?: boolean;
  /** Shown on first render, then it shows and hides on its own. */
  defaultShown?: boolean;
  /** Called with the next shown state: the eye key. */
  onShownChange?: (shown: boolean) => void;
  /** The host already holds a secret: the well stays empty and says so; show and copy fetch it (`onFetch`). */
  saved?: boolean;
  /** Fetches the saved secret, to show it or to copy it; a promise keeps the key busy, a refusal is said. */
  onFetch?: () => string | PromiseLike<string>;
  /** `false`: no copy key. */
  copy?: boolean;
  /** While it is empty, a key at its end that pastes what the clipboard holds, in place of the eye. */
  paste?: boolean;
  /** Its words. */
  labels?: SecretFieldLabels;
};

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export const SecretField = forwardRef<HTMLInputElement, SecretFieldProps>(function SecretField(
  {
    value,
    defaultValue = "",
    onValueChange,
    shown: shownGiven,
    defaultShown,
    onShownChange,
    saved,
    onFetch,
    copy = true,
    paste,
    labels,
    hint,
    error,
    className,
    ...rest
  },
  ref,
) {
  const L = useWords("core-secret-field", WORDS, labels);
  const own = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => own.current as HTMLInputElement);
  const [text, setText] = useValue<string>(value, defaultValue, onValueChange);
  const [shown, setShown] = useOpen(shownGiven, defaultShown, onShownChange);
  // a saved secret fetched to be shown; forgotten the moment it is hidden
  const [got, setGot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const off = !!rest.disabled;
  // the saved secret stands in while nothing new is typed
  const kept = !!saved && text === "";
  const open = shown && (!kept || got != null);
  const view = kept ? (open ? (got ?? "") : "") : text;
  // the words go in as the field's value, a property: never as an attribute, and never from the server
  useIso(() => {
    const el = own.current;
    if (el && el.value !== view) el.value = view;
  });

  const ask = (then: (key: string) => void) => {
    if (!onFetch) return;
    setBusy(true);
    setFailed(false);
    settle(
      onFetch,
      (key) => {
        setBusy(false);
        then(key);
      },
      () => {
        setBusy(false);
        setFailed(true);
      },
    );
  };
  const flip = () => {
    if (shown) {
      setGot(null);
      setShown(false);
    } else if (!kept) setShown(true);
    else
      ask((key) => {
        setGot(key);
        setShown(true);
      });
  };
  // shown from outside while it holds a saved secret: fetched once, then shown
  const wants = shown && kept && got == null && !busy && !failed && !!onFetch;
  const askRef = useRef(ask);
  useEffect(() => {
    askRef.current = ask;
  });
  useEffect(() => {
    if (wants) askRef.current(setGot);
  }, [wants]);

  const blind = kept && !onFetch;
  const eye = (
    <Key
      size={24}
      intent="ghost"
      icon={open ? <EyeOff /> : <Eye />}
      label={open ? L.hide : L.show}
      className="mu-secret-field-key"
      pressed={open}
      busy={busy || undefined}
      busyLabel={L.fetching}
      busyUnseen
      disabled={off || blind || (!kept && text === "")}
      reason={!off && blind ? L.unreadable : undefined}
      onClick={flip}
    />
  );
  // the copy key is named by its label, and hands the clipboard the words itself, so they are in no attribute
  const copies = copy && !off && (kept ? !!onFetch : text !== "");
  const copyKey = copies && (
    <CopyKey
      text=""
      label={L.copy}
      className="mu-secret-field-copy"
      write={() => {
        if (!kept) return navigator.clipboard.writeText(own.current?.value ?? "");
        const key = Promise.resolve(onFetch?.()).then((k) => k ?? "");
        // handed over inside the press, the words to come: a browser that refuses a write after an await still takes it
        return typeof ClipboardItem === "undefined"
          ? key.then((k) => navigator.clipboard.writeText(k))
          : navigator.clipboard.write([
              new ClipboardItem({ "text/plain": key.then((k) => new Blob([k], { type: "text/plain" })) }),
            ]);
      }}
    />
  );
  const said = error || (failed ? L.failed : undefined);
  return (
    <Field
      autoComplete="off"
      autoCapitalize="none"
      autoCorrect="off"
      spellCheck={false}
      {...rest}
      ref={own}
      data-mu-system="core"
      type={open ? "text" : "password"}
      data-secret={open ? "shown" : "masked"}
      readOnly={rest.readOnly || (kept && open)}
      className={cn("mu-secret-field", className)}
      hint={said ? undefined : kept ? (open ? L.savedShown : L.saved) : hint}
      error={said ?? error}
      onChange={(e) => {
        setFailed(false);
        setText(e.target.value);
        // the typed words were shown; emptied, the saved secret comes back hidden, never fetched unasked
        if (saved && !e.target.value && shown) setShown(false);
      }}
      end={
        paste && !kept && text === "" && !off ? (
          <Key
            size={24}
            intent="ghost"
            className="mu-secret-field-paste"
            onClick={() => {
              focusBy(own.current);
              // a browser that keeps the clipboard to itself: the field has the focus, and the person's own paste does it
              settle(
                () => navigator.clipboard.readText(),
                (t) => setText(t.trim()),
                () => {},
              );
            }}
          >
            {L.paste}
          </Key>
        ) : (
          <>
            {eye}
            {copyKey}
          </>
        )
      }
    />
  );
});
