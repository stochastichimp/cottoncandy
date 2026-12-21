"use client";
// @mu-release 1.0.0

/* ══ File pick ═════════════════════════════════════════════
   The one way a system part takes files from a person: a key that opens
   the system's picker (the page's one native file input, hidden behind
   it), and a well round it that takes files dropped from the desktop.
   While files are held over it, its edge and words change; let go, and
   each file is checked against `accept`, `maxSize` and `many`: the ones
   that fit go to `onFiles`, the rest are said in words under it (a polite
   status, so a reader hears them too). With `face="key"` it is the key
   alone, still a drop target, its refusals said under it. With
   `face="bare"` it draws nothing of its own: a drop target round what it
   holds (a whole panel), the picker opened by a key of the host's
   through `opener`, its refusals still said in its status line.

   Off (`disabled`), the key stays focusable and says why (`reason`), the
   well says it too, and a drop is refused, never opened by the browser. */

import "../tokens.css";
import "./file-pick.css";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactNode,
  type Ref,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { formatList } from "../format";
import { Icon } from "../icon/Icon";
import { Upload } from "../icon/icons";
import { Key, type Step } from "../key/Key";
import { type SomeOf, useWords } from "../language";

export type FilePickLabels = {
  /** The key's words. */
  pick: string;
  /** The well's words. */
  drop: string;
  /** The key's and the well's words when `many` is off. */
  pickOne: string;
  dropOne: string;
  /** The well's words while files are held over it. */
  over: string;
  /** Refused, not a kind `accept` takes; `{names}` is the files' names, listed. */
  type: string;
  /** Refused, over `maxSize`. */
  size: string;
  /** Refused, past the first when `many` is off. */
  count: string;
};
export const FILE_PICK_LABELS: FilePickLabels = {
  pick: "Choose files",
  drop: "Drop files here",
  pickOne: "Choose a file",
  dropOne: "Drop a file here",
  over: "Let go to add",
  type: "Not a kind this takes: {names}.",
  size: "Too large: {names}.",
  count: "One file at a time; left out: {names}.",
};

export type FilePickProps = ComponentPropsWithoutRef<"div"> & {
  /** The files that fit, picked or dropped (never an empty list). */
  onFiles: (files: File[]) => void;
  /** What it takes, as the file input's `accept`: ".pdf,.csv,image/*". Dropped files are checked by it too. */
  accept?: string;
  /** Many files at once; off, the first that fits is taken and the rest said. */
  many?: boolean;
  /** The largest file it takes, in bytes. */
  maxSize?: number;
  disabled?: boolean;
  /** Why it is off: on the key, and in the well. */
  reason?: string;
  /** A second line in the well: what it takes ("PDF or CSV, up to 10 MB"). */
  hint?: ReactNode;
  /** `"zone"`: the key in a well that takes drops; `"key"`: the key alone (a drop target too); `"bare"`: no key and
   *  no well, a drop target round its children (open the picker with `opener`). */
  face?: "zone" | "key" | "bare";
  /** A ref it fills with the call that opens the picker, for a key of your own. Off, the call does nothing. */
  opener?: Ref<() => void>;
  /** The key's step. */
  size?: Step;
  labels?: SomeOf<FilePickLabels>;
};

/** Does a file fit an `accept` list: an extension (".pdf"), a family ("image/*") or a type ("text/csv"). */
export const fileFits = (file: File, accept?: string) =>
  !accept ||
  accept.split(",").some((a) => {
    const want = a.trim().toLowerCase();
    const type = file.type.toLowerCase();
    if (want[0] === ".") return file.name.toLowerCase().endsWith(want);
    return want.endsWith("/*") ? type.startsWith(want.slice(0, -1)) : type === want;
  });

export const FilePick = forwardRef<HTMLDivElement, FilePickProps>(function FilePick(
  {
    onFiles,
    accept,
    many = false,
    maxSize,
    disabled,
    reason,
    hint,
    face = "zone",
    opener,
    size = 32,
    labels,
    className,
    children,
    ...rest
  },
  ref,
) {
  const L = useWords("core-file-pick", FILE_PICK_LABELS, labels);
  // one file: its own key and well words, unless the host's labels name `pick` or `drop` (they did before pickOne)
  const words = many ? L : { ...L, pick: labels?.pick ?? L.pickOne, drop: labels?.drop ?? L.dropOne };
  const el = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLDivElement);
  const input = useRef<HTMLInputElement>(null);
  const open = () => {
    if (!disabled) input.current?.click();
  };
  useImperativeHandle(opener, () => open);
  const [over, setOver] = useState(false);
  const [note, setNote] = useState("");

  const take = (list: FileList | null) => {
    const kind: File[] = [];
    const big: File[] = [];
    const fit: File[] = [];
    for (const f of list ?? []) (!fileFits(f, accept) ? kind : maxSize != null && f.size > maxSize ? big : fit).push(f);
    const left = many ? [] : fit.splice(1);
    setNote(
      (
        [
          [words.type, kind],
          [words.size, big],
          [words.count, left],
        ] as const
      )
        .filter(([, out]) => out.length)
        .map(([say, out]) => say.replace("{names}", formatList(out.map((f) => f.name))))
        .join(" "),
    );
    if (fit.length) onFiles(fit);
  };
  // the drop's four events, on the element itself (a drop is a pointer's alone: the key is the way in by keys); files
  // held over it, never a dragged row or words; off, a drop is still caught, so the browser never opens the file
  useEffect(() => {
    const at = el.current;
    if (!at) return;
    const files = (e: DragEvent) => !!e.dataTransfer?.types.includes("Files");
    const held = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      (e.dataTransfer as DataTransfer).dropEffect = disabled ? "none" : "copy";
      setOver(!disabled);
    };
    const gone = (e: DragEvent) => {
      if (!at.contains(e.relatedTarget as Node | null)) setOver(false);
    };
    const drop = (e: DragEvent) => {
      if (!files(e)) return;
      e.preventDefault();
      setOver(false);
      if (!disabled) take((e.dataTransfer as DataTransfer).files);
    };
    const on = [
      ["dragenter", held],
      ["dragover", held],
      ["dragleave", gone],
      ["drop", drop],
    ] as const;
    for (const [type, fn] of on) at.addEventListener(type, fn);
    return () => {
      for (const [type, fn] of on) at.removeEventListener(type, fn);
    };
  });

  return (
    <div
      data-slot="file-pick"
      {...rest}
      ref={el}
      data-mu-system="core"
      data-face={face}
      data-over={over || undefined}
      data-disabled={disabled || undefined}
      className={cn("mu-file-pick", className)}
    >
      {face === "zone" && (
        <>
          <Icon icon={Upload} className="mu-file-pick-icon" />
          <div className="mu-file-pick-words">{over ? words.over : words.drop}</div>
          {(disabled ? reason : hint) != null && <div className="mu-file-pick-hint">{disabled ? reason : hint}</div>}
        </>
      )}
      {face !== "bare" && (
        <Key
          size={size}
          icon={face === "key" ? <Icon icon={Upload} /> : undefined}
          disabled={disabled}
          reason={reason}
          onClick={open}
        >
          {words.pick}
        </Key>
      )}
      <input
        ref={input}
        type="file"
        hidden
        tabIndex={-1}
        accept={accept}
        multiple={many}
        onChange={(e) => {
          take(e.target.files);
          // the same file picked again is a change too
          e.target.value = "";
        }}
      />
      <p role="status" className="mu-file-pick-note">
        {note}
      </p>
      {children}
    </div>
  );
});
