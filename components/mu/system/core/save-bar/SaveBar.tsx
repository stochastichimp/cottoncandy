"use client";
// @mu-release 1.0.0

/* ══ Save bar ══════════════════════════════════════════════
   A dirty form's one place to save, for a settings page that saves on
   Save rather than on change: "2 unsaved changes", Discard (ghost) and
   Save (the one solid key), both at 32. Left alone it floats at its
   column's foot: 600 at most (--mu-width-lg), 24 above the foot
   (--mu-space-6), the float's corner and shadow, held there while the
   column scrolls. `inline` sits in the flow at the form's end (a phone).
   At no unsaved change it is away; its place keeps its height, so the
   form never jumps. Save runs through the core action: busy while the
   host's promise is out ("Saving…"); a refusal keeps the bar, sets the
   run word failed and says why where the count was; a save that lands
   shows a mint tick and "Saved" for --mu-dwell, then the bar leaves.
   ⌘S or Ctrl+S saves while something is unsaved, from a field too,
   never mid-composition and never past a layer open over the page;
   with two bars unsaved at once (a form in a sheet over a page), the
   one whose form holds the focus answers, else the last unsaved that
   may save. Esc
   is not Discard. It arrives and leaves as a float does (an opacity and
   an 8 rise; under reduced motion a fade only); the words swap in the
   swap slot. */

import "../tokens.css";
import "./save-bar.css";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { reasonOf, useAction } from "../action";
import { Announcer } from "../announcer/Announcer";
import { type Plural, plural } from "../format";
import { Icon } from "../icon/Icon";
import { Check } from "../icon/icons";
import { focusBy, keyTaken } from "../input";
import { Key } from "../key/Key";
import { useWords } from "../language";
import { durationOf, useLatest } from "../motion";
import { SwapSlot } from "../swap-slot/SwapSlot";

export type SaveBarLabels = {
  /** The count's words by the plural rule: `{count}` is written in the locale. */
  changes?: Plural;
  discard?: string;
  save?: string;
  /** Save's words while the host's promise is out. */
  saving?: string;
  /** Shown with the tick for --mu-dwell once a save lands, then the bar leaves. */
  saved?: string;
  /** Said when a save is refused, before the refusal's own words; shown in place of the count when it gives none. */
  failed?: string;
  /** The region's name. */
  name?: string;
};

export const SAVE_BAR_LABELS = {
  changes: { one: "{count} unsaved change", other: "{count} unsaved changes" },
  discard: "Discard",
  save: "Save",
  saving: "Saving…",
  saved: "Saved",
  failed: "Couldn't save. Your changes are kept.",
  name: "Unsaved changes",
} satisfies Required<SaveBarLabels>;

export type SaveBarProps = Omit<ComponentPropsWithoutRef<"div">, "children"> & {
  /** The unsaved changes. At 0 the bar is away. */
  count: number;
  /** Saves them. A promise keeps Save busy; a refusal keeps the bar and says why. */
  onSave?: () => unknown;
  /** The host puts the fields back (the count goes to 0), then the bar leaves. */
  onDiscard?: () => void;
  /** A refused save is handed here, once; never rethrown. */
  onActionError?: (error: unknown) => void;
  /** Save is held and says why (`reason`), for example while a field fails its check. */
  disabled?: boolean;
  reason?: string;
  /** What a refused save still waits for, in your words ("1 field needs a look"), kept as it changes: shown in the
   *  refusal's place, and once it is empty the bar goes back to the count. Left out, a refusal stands until the next
   *  save. */
  problem?: string;
  /** `inline` sits in the flow at the form's end (a phone); left out, it floats at its column's foot. */
  variant?: "inline";
  labels?: SaveBarLabels;
};

/* the bars with something unsaved, in the order they got it. The chord is one bar's: the one whose form holds the
   focus, else the last one unsaved that may save */
type Bar = { root: { current: HTMLElement | null }; off: () => boolean };
const unsaved: Bar[] = [];
const answers = () => {
  const at = document.activeElement;
  const near = (b: Bar) => b.root.current?.closest("form") ?? b.root.current?.parentElement;
  return unsaved.findLast((b) => at && near(b)?.contains(at)) ?? unsaved.findLast((b) => !b.off());
};

/** What was typed on pages that come and go (a settings page's sections), held above them until it is saved: spread
 *  `unsaved(id, saved, onDraftChange)` on each page's form. `saved` is what the form changes, its words or its fields:
 *  once that says the same, the draft is let go. */
export function useUnsaved() {
  const [held, setHeld] = useState<Record<string, unknown>>({});
  return <T,>(id: string, now: unknown, told?: (draft: T) => void) => {
    const draft = held[id] as T | undefined;
    const same =
      draft && typeof draft === "object"
        ? Object.entries(draft).every(([k, v]) => v === (now as Record<string, unknown> | undefined)?.[k])
        : draft === now;
    if (draft !== undefined && same) setHeld({ ...held, [id]: undefined });
    return {
      defaultDraft: same ? undefined : draft,
      onDraftChange: (next: T) => {
        setHeld((was) => ({ ...was, [id]: next }));
        told?.(next);
      },
    };
  };
}

type Face = { kind: "count" | "saved" | "failed"; words: string };

/** A dirty form's one place to save: the count, Discard and Save; ⌘S saves; a saved tick, then away. */
export const SaveBar = forwardRef<HTMLDivElement, SaveBarProps>(function SaveBar(
  { count, onSave, onDiscard, onActionError, disabled, reason, problem, variant, labels, className, ...rest },
  ref,
) {
  const L = useWords("core-save-bar", SAVE_BAR_LABELS, labels);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement);
  const [why, setWhy] = useState("");
  const [saved, setSaved] = useState(false);
  const save = useAction(onSave, {
    onError: (e) => {
      setWhy(reasonOf(e));
      onActionError?.(e);
    },
    words: { failed: `${L.failed} {reason}` },
    root,
  });
  const dirty = count > 0;
  const shown = dirty || saved;

  // a change after a save, within the dwell: the tick gives way to the new count at once
  const before = useRef(count);
  useEffect(() => {
    if (count > before.current) setSaved(false);
    before.current = count;
  }, [count]);
  // in the line of unsaved bars while dirty, so one bar answers the chord (answers, above)
  const me = useRef<Bar>({ root, off: () => !!live.current.disabled });
  useEffect(() => {
    if (!dirty) return;
    const mine = me.current;
    unsaved.push(mine);
    return () => {
      unsaved.splice(unsaved.indexOf(mine), 1);
    };
  }, [dirty]);

  // a save that lands: the tick and "Saved" for the dwell, then away
  useEffect(() => {
    if (!saved) return;
    const t = setTimeout(() => setSaved(false), durationOf(root.current, "--mu-dwell", 1400));
    return () => clearTimeout(t);
  }, [saved]);
  // discarded, or saved by the host some other way: a refusal no longer stands
  const { run: act, reset } = save;
  useEffect(() => {
    if (!dirty) reset();
  }, [dirty, reset]);
  // what it waited for was put right: the refusal is over
  const waited = useRef(problem);
  useEffect(() => {
    if (waited.current && problem === "") reset();
    waited.current = problem;
  }, [problem, reset]);
  // going away with focus inside: it stays in the bar's place, never on the page's start
  useEffect(() => {
    const el = root.current;
    if (!shown && el?.contains(document.activeElement) && document.activeElement !== el) focusBy(el);
  }, [shown]);

  const run = useCallback(async () => {
    if (await act()) setSaved(true);
  }, [act]);
  const live = useLatest({ dirty, disabled, busy: save.busy, run });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "s" || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey) return;
      const { dirty: d, disabled: off, busy, run: go } = live.current;
      if (!d || answers() !== me.current || keyTaken(e, { mine: root.current, fields: false })) return;
      e.preventDefault();
      if (!off && !busy) void go();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [live]);

  const face: Face = saved
    ? { kind: "saved", words: L.saved }
    : save.failed
      ? { kind: "failed", words: problem || why || L.failed }
      : { kind: "count", words: plural(Math.max(count, 0), L.changes) };
  // two cells that take turns, so a new count leaves as the next arrives (the swap row); away, they hold still, and
  // the bar arrives with its words already in place
  const [cells, setCells] = useState<{ a: Face; b: Face | null; on: "a" | "b"; shown: boolean }>({
    a: face,
    b: null,
    on: "a",
    shown,
  });
  const showing = cells.on === "a" ? cells.a : cells.b;
  if (cells.shown !== shown || (shown && (showing?.kind !== face.kind || showing.words !== face.words))) {
    setCells((c) =>
      !shown
        ? { ...c, shown }
        : !c.shown
          ? { a: face, b: null, on: "a", shown }
          : c.on === "a"
            ? { ...c, b: face, on: "b" }
            : { ...c, a: face, on: "a" },
    );
  }
  const cell = (f: Face | null, on: boolean) =>
    f && (
      <span className="mu-save-bar-words" data-on={on || undefined} data-face={f.kind}>
        {f.kind === "saved" && <Icon icon={Check} size={16} />}
        <span className="mu-save-bar-line">{f.words}</span>
      </span>
    );

  return (
    <div
      data-slot="save-bar"
      data-mu-system="core"
      {...rest}
      ref={root}
      tabIndex={-1}
      data-variant={variant ?? "float"}
      data-away={shown ? undefined : ""}
      data-busy={save.busy || undefined}
      data-state={save.failed && !saved ? "failed" : undefined}
      className={cn("mu-save-bar", className)}
    >
      {/* the region is the bar, so it leaves the reading order with it when the bar is away */}
      <section className="mu-save-bar-bar" aria-label={L.name} aria-busy={save.busy || undefined}>
        <SwapSlot className="mu-save-bar-slot">
          {cell(cells.a, cells.on === "a")}
          {cell(cells.b, cells.on === "b")}
        </SwapSlot>
        <span className="mu-save-bar-keys">
          <Key intent="ghost" size={32} disabled={save.busy || saved || !dirty} onClick={() => onDiscard?.()}>
            {L.discard}
          </Key>
          <Key
            intent="solid"
            size={32}
            busy={save.busy}
            busyLabel={L.saving}
            disabled={disabled || saved || !dirty}
            reason={disabled ? reason : undefined}
            aria-keyshortcuts="Meta+S Control+S"
            onClick={() => void run()}
          >
            {L.save}
          </Key>
        </span>
      </section>
      <Announcer words={saved ? L.saved : dirty && !save.failed ? face.words : ""} />
    </div>
  );
});
