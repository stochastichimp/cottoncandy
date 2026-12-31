"use client";
// @mu-release 1.0.0

/* ══ Textarea ══════════════════════════════════════════════
   Several lines of text in the field's well: padding 8 × 12, at least
   `rows` lines tall (3 by default: 76), growing with its words up to
   `maxRows`, then scrolling. It grows by itself where the browser sizes
   a field to its content, and by a measure on each change where it
   can't. The same edge and focus as the field: no ring, the edge steps
   up, invalid is red; 16/22 words to a finger. It wears the field's
   frame (core-field's useFieldFrame): a label, a hint, an error, a check
   (`validate`), the required mark, and with `count` how much is written
   at the end of the label's line ("120 of 500", of `maxLength`). Disabled
   with a `reason`, it stays focusable and read-only, says why on the
   hint's line, and is never sent with its form. With `onCommit` it
   takes its words when a person says so: Ctrl or ⌘ with Enter, or, with
   `commitOn="enter"`, Enter alone (Shift+Enter is then the new line);
   never while an input method composes. `onRevert` is Escape. */

import "../tokens.css";
import "./textarea.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type KeyboardEvent,
  useEffect,
  useLayoutEffect,
} from "react";
import { cn } from "@/lib/utils";
import { type FieldFrame, useFieldFrame } from "../field/Field";
import { composing } from "../input";

export type TextareaProps = ComponentPropsWithoutRef<"textarea"> &
  FieldFrame & {
    /** The most lines it grows to before it scrolls. */
    maxRows?: number;
    /** The words are taken, with what is written: Ctrl or ⌘ with Enter (never while an input method composes, nor
     * while held). */
    onCommit?: (value: string) => void;
    /** `"enter"`: Enter alone commits, and Shift+Enter is the new line (a chat's composer). */
    commitOn?: "mod-enter" | "enter";
    /** Escape: put the words back, or close the editor round it. Given only while there is something to undo, so an
     * Escape with nothing to undo still closes the layer round it. */
    onRevert?: () => void;
  };

const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { maxRows = 8, rows = 3, className, style, onInput, onCommit, commitOn, onRevert, ...rest },
  ref,
) {
  // the commit and revert keys, after the caller's own, never while composing
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    rest.onKeyDown?.(e);
    if (e.defaultPrevented || composing(e)) return;
    const mod = e.metaKey || e.ctrlKey;
    if (
      e.key === "Enter" &&
      onCommit &&
      !(rest.disabled && rest.reason) &&
      (commitOn === "enter" ? !e.shiftKey : mod)
    ) {
      e.preventDefault();
      onCommit(e.currentTarget.value);
    }
    if (e.key === "Escape" && onRevert) {
      e.preventDefault();
      e.stopPropagation();
      onRevert();
    }
  };
  // the field's frame: label, hint, error, check, held reason (on the hint's line), count
  const { props, wrap, framed, own, put } = useFieldFrame<HTMLTextAreaElement>({ ...rest, onKeyDown } as never, ref);
  // where the browser can't size a field to its content, measure it (the CSS caps it at maxRows)
  const fit = () => {
    const t = own.current;
    if (!t || CSS.supports("field-sizing", "content")) return;
    t.style.height = "auto";
    t.style.height = `${t.scrollHeight}px`;
  };
  useIso(fit, [rest.value]);
  return wrap(
    <textarea
      data-slot="textarea"
      {...(props as ComponentPropsWithoutRef<"textarea">)}
      ref={put}
      rows={rows}
      data-mu-system="core"
      style={{ "--mu-rows": rows, "--mu-textarea-rows": maxRows, ...style } as CSSProperties}
      className={cn("mu-textarea", !framed && className)}
      onInput={(e) => {
        onInput?.(e);
        fit();
      }}
    />,
    className,
  );
});
