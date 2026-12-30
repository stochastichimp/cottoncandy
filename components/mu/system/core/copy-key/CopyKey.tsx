"use client";
// @mu-release 1.0.0

/* ══ Copy key ══════════════════════════════════════════════
   A code a person quotes (an error's "auth/401/expired", an id, a key's
   prefix) with the one key that copies it. CopyCode is the code in mono
   12/18 at ink-2, cut at its end where the row runs out, and its key 4
   after it; CopyKey is the key alone, for a code drawn elsewhere (a
   device code in a well), a message, a block of code or a link. The key is
   a 24 quiet icon key, named "Copy" and the code; pressed, the text goes to
   the clipboard, its glyph becomes the tick in mint and "Copied" is said
   (politely, through the block's announcer) and stays for --mu-dwell, then
   the key reads Copy again. A clipboard that refuses shows it too: for the
   dwell the glyph is a cross in the fail ink and the key's name and tip
   read "Couldn't copy", said the same way. A second press inside the dwell
   copies again, says so again and starts the dwell over.

   Its forms: `words` draws the word after the glyph ("Copy", "Copied",
   "Couldn't copy"), the three faces in one cell as wide as the widest, so
   the key never changes width as it answers (`still`: only the glyph
   answers, the word stays Copy and the key is as wide as it); `size` 28 and `intent`
   raised for a key that stands in a row of keys; `tip` names an icon key
   in the core tooltip; `label` is its name at rest when the text is too
   long to say (a message). CopyCode's `wrap` (off by default) wraps a
   code whole over as many lines as it needs, never cut, its key on the
   first line: a value a person must copy in full (a key shown once). The glyphs (and faces) swap in place from a
   small blur. `write` copies your own way (a promise is waited on), and a
   `source` element is the fallback: when the clipboard refuses, its words
   are selected and copied the old way, and refused again they stay
   selected, to copy by hand. A refusal (or a throw, or a refused promise
   from `write` or `onCopied`) is handed to `onCopyError`, never rethrown.
   The one copy key of the system, for any text a person copies. */

import "../tokens.css";
import "./copy-key.css";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type MouseEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { settle } from "../action";
import { announce } from "../announcer/Announcer";
import { Icon, type IconGlyph } from "../icon/Icon";
import { Check, Copy, X } from "../icon/icons";
import { Key, type Step } from "../key/Key";
import { useWords } from "../language";
import { durationOf } from "../motion";
import { Tooltip } from "../tooltip/Tooltip";

export type CopyKeyLabels = {
  /** The key's name before the code ("Copy" → "Copy auth/401/expired"), and its word at rest with `words`. */
  copy?: string;
  /** Said, and the key's name, once the clipboard took it. */
  copied?: string;
  /** Said, and the key's name and tip, when the clipboard refused. */
  failed?: string;
  /** What is said when a copy is refused, when it says more than the key can show ("It is selected: copy it by
      hand."); `failed` by default. */
  refused?: string;
};

export type CopyKeyProps = Omit<ComponentPropsWithoutRef<"button">, "children" | "onCopy"> & {
  /** What goes to the clipboard. */
  text: string;
  /** Its words: Copy, Copied, Couldn't copy, and what a refusal says. */
  labels?: CopyKeyLabels;
  /** Its name at rest, when the text is too long to say (a message's copy key: "Copy"); else Copy and the text. */
  label?: string;
  /** Called with the text once the clipboard took it. A throw or a refused promise counts as a refused copy. */
  onCopied?: (text: string) => unknown;
  /** Copies your own way, in place of the clipboard (a promise is waited on; a throw or a refusal is refused). */
  write?: (text: string) => unknown;
  /** Where the text is drawn: when the clipboard refuses, its words are selected and copied the old way; refused
      again, they stay selected, to copy by hand. */
  source?: RefObject<HTMLElement | null>;
  /** A refused copy, handed back once; never rethrown. */
  onCopyError?: (error: unknown) => void;
  /** Draws the word after the glyph (Copy, Copied, Couldn't copy), the three in one cell as wide as the widest.
      `still`: the word stays Copy and only its sign turns into the tick (or the cross), so the key is as wide as that
      word; its name says Copied. */
  words?: boolean | "still";
  /** 24 (the default) or 28, a key in a row of 28 keys. */
  size?: Exclude<Exclude<Exclude<Step, 32>, 36>, 40>;
  /** ghost (the default, quiet), raised (a key that stands among raised keys) or solid (the one action of its card, as
   * a key shown once in a well). */
  intent?: "ghost" | "raised" | "solid";
  /** Its glyph at rest; two sheets by default. */
  sign?: IconGlyph;
  /** Its name in the core tooltip (an icon key in a row of icon keys). */
  tip?: boolean;
  /** With `disabled`: why it can't copy now ("Wait for the code to finish"), in the key's tip and description. */
  reason?: string;
};

type Said = "" | "ok" | "fail";

/* the clipboard, else the source's words selected and copied the old way; left selected when that is refused too */
async function toClipboard(text: string, source?: HTMLElement | null) {
  try {
    await navigator.clipboard.writeText(text);
  } catch (error) {
    const sel = typeof getSelection === "function" ? getSelection() : null;
    if (!source || !sel) throw error;
    sel.selectAllChildren(source);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch {
      ok = false;
    }
    if (!ok) throw error;
    sel.removeAllRanges();
  }
}

/** Its words; `refused` says `failed` unless you pass your own. */
export const COPY_KEY_LABELS = { copy: "Copy", copied: "Copied", failed: "Couldn't copy" };

/** The key that copies a text: a 24 quiet icon key; pressed, the mint tick and "Copied" for --mu-dwell. */
export const CopyKey = forwardRef<HTMLButtonElement, CopyKeyProps>(function CopyKey(
  {
    text,
    labels,
    label,
    onCopied,
    write,
    source,
    onCopyError,
    words,
    size = 24,
    intent = "ghost",
    sign = Copy,
    tip,
    className,
    onClick,
    ...rest
  },
  ref,
) {
  // what it says now, and each press's turn: a second press inside the dwell says it again and starts the dwell over
  const [said, setSaid] = useState<{ is: Said; n: number }>({ is: "", n: 0 });
  const at = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!said.is) return;
    const t = setTimeout(() => setSaid((s) => ({ ...s, is: "" })), durationOf(at.current, "--mu-dwell", 1400));
    return () => clearTimeout(t);
  }, [said]);
  const { copy: idle, copied, failed } = useWords("core-copy-key", COPY_KEY_LABELS, labels);
  const tell = (is: Exclude<Said, "">, words: string) => {
    setSaid((s) => ({ is, n: s.n + 1 }));
    announce(at.current, words);
  };
  const refuse = (error: unknown) => {
    tell("fail", labels?.refused ?? failed);
    onCopyError?.(error);
  };
  const press = () =>
    settle(
      () => (write ? write(text) : toClipboard(text, source?.current)),
      () =>
        settle(
          () => onCopied?.(text),
          () => tell("ok", copied),
          refuse,
        ),
      refuse,
    );
  const name = said.is === "ok" ? copied : said.is === "fail" ? failed : (label ?? `${idle} ${text}`);
  // the faces share one cell: the one on shows, the others are neither seen nor read
  const face = (is: Said, glyph: IconGlyph, word?: string) => (
    <span className="mu-copy-key-face" data-on={said.is === is || undefined} data-is={is || "rest"}>
      <Icon icon={glyph} size={14} />
      {word}
    </span>
  );
  const faces = (
    <span className="mu-copy-key-faces" aria-hidden={words ? undefined : true}>
      {face("", sign, words ? idle : undefined)}
      {face("ok", Check, words === "still" ? idle : words ? copied : undefined)}
      {face("fail", X, words === "still" ? idle : words ? failed : undefined)}
    </span>
  );
  const shared = {
    ...rest,
    ref,
    // a solid key is its own branch of the key's props (it may take a hold); a copy key never asks for one
    ...(intent === "solid" ? { intent: "solid" as const } : { intent }),
    size,
    "data-copied": said.is === "ok" || undefined,
    "data-failed": said.is === "fail" || undefined,
    onClick: (e: MouseEvent<HTMLButtonElement>) => {
      onClick?.(e);
      if (e.defaultPrevented || `${rest["aria-disabled"]}` === "true" || rest.disabled) return;
      press();
    },
  };
  const key = words ? (
    <Key {...shared} aria-label={words === "still" && said.is ? name : rest["aria-label"]}>
      {faces}
    </Key>
  ) : (
    <Key {...shared} icon={faces} label={name} />
  );
  return (
    <span data-slot="copy-key" data-mu-system="core" className={cn("mu-copy-key", className)} ref={at}>
      {tip && !words ? <Tooltip content={name}>{key}</Tooltip> : key}
    </span>
  );
});

export type CopyCodeProps = Omit<ComponentPropsWithoutRef<"span">, "children"> & {
  /** The code, as it is quoted and copied. */
  children: string;
  labels?: CopyKeyLabels;
  onCopied?: (text: string) => unknown;
  /** Wraps the code whole onto as many lines as it needs, never cut, its key 4 after it on the first line: for a
   *  value a person must copy in full and may read off the screen (a new key shown once). Off by default: the code is
   *  cut at its end where the row runs out. */
  wrap?: boolean;
};

/** A code with its copy key: mono 12/18 in ink-2, cut at its end where the row runs out (or, with `wrap`, wrapped
 *  whole), the key 4 after it. */
export const CopyCode = forwardRef<HTMLSpanElement, CopyCodeProps>(function CopyCode(
  { children, labels, onCopied, wrap, className, ...rest },
  ref,
) {
  const code = useRef<HTMLElement>(null);
  return (
    <span
      data-slot="copy-code"
      data-mu-system="core"
      data-wrap={wrap || undefined}
      {...rest}
      ref={ref}
      className={cn("mu-copy-code", className)}
    >
      <code ref={code} className="mu-copy-code-text">
        {children}
      </code>
      <CopyKey text={children} labels={labels} onCopied={onCopied} source={code} />
    </span>
  );
});
