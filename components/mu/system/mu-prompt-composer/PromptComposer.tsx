"use client";
// @mu-release 1.0.0

/* ══ Prompt composer ═══════════════════════════════════════
   The message box: files ride on top, / opens actions, and the one key
   sends, or stops while the agent works.

   Calm (one look, in screens and on the site alike): a core card padded
   --mu-space-2, at most --mu-width-lg wide. One line: a ghost + key (attach),
   the core textarea with its own well and edge taken off (the card is the
   field), the wave key for voice mode while nothing is typed, and the one key
   at 36: send (solid; off until there are words), or Stop (raised) while the
   agent works and nothing is typed. Focus steps the card's edge up to
   --mu-field-on through the core card's own tone layer, so it fades.

   Over the line, when there is something to show: the files as attachment
   chips, and while the agent works, the queue switch (Send now / After this
   step). On a phone (a coarse pointer) the switch takes its own line.

   No colour of its own: send lights in ink. Enter sends, Shift+Enter breaks
   the line, Escape stops the agent, / in an empty field asks for actions.

   Off (`disabled`, with a `reason`: a viewer, an archived chat, a limit
   reached), the keys hold and say why, and so does a quiet line under the
   card. While the link isn't online (`connection`), the words stay where
   they are: a send is held, not lost, the line under the card says where
   the link is, and a held send goes by itself once the link is back, as
   it was sent: what is written meanwhile stays for the next one.

   Opt-in, each left out by default: an item at the line's start (`start`,
   an agent picker say), the context meter (the core ring at 20 in a ghost
   key at 36, named by the share used: "Context: 38% full"), a dictation
   key (a ghost toggle at 36, pressed while it listens), and
   `layout="stacked"`: the words over a row of keys, 4 apart (start and +
   at its start; the meter, voice, dictation and the one key at its end),
   for more keys than a phone's one line holds. */

import {
  type ChangeEvent,
  type ClipboardEvent,
  type ComponentProps,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { type Attachment, AttachmentChip } from "../attachment-chip/AttachmentChip";
import { settle } from "../core/action";
import { Card } from "../core/card/Card";
import type { ChatAttachment } from "../core/chat-data";
import { formatBytes, formatPercent } from "../core/format";
import { Icon } from "../core/icon/Icon";
import { ArrowUp, AudioLines, Mic, Plus, Stop } from "../core/icon/icons";
import { composing, focusBy } from "../core/input";
import { Key } from "../core/key/Key";
import { Keycap } from "../core/keycap/Keycap";
import { useWords } from "../core/language";
import { lightName, useLight } from "../core/light";
import { useLocale } from "../core/locale";
import { Popover } from "../core/popover/Popover";
import { ProgressRing } from "../core/progress/Progress";
import type { Connection, Pressable } from "../core/states";
import { Textarea } from "../core/textarea/Textarea";
import { QueueSwitch, type QueueWhen } from "../queue-switch/QueueSwitch";
import "../core/tokens.css";
import "./prompt-composer.css";

/** A file in the box: the attachment chip's file, the File itself when a person picked or dropped it, and what the
 * upload resolved to. */
export type ComposerAttachment = Attachment & { file?: File; result?: unknown };

/** Sends one file up. Call onProgress (0–1) as it goes; reject to mark it failed. The signal aborts when it is taken
 * off. What it resolves to is kept on the attachment as `result`. */
export type ComposerUpload = (
  file: File,
  ctx: { onProgress: (progress: number) => void; signal: AbortSignal },
) => Promise<unknown>;

export type PromptComposerLabels = {
  /** The empty field's words; {…} draws a keycap. */
  placeholder: string;
  /** The empty field's words while the agent works. */
  working: string;
  attach: string;
  voice: string;
  send: string;
  stop: string;
  /** A file over `maxSize`: {max} is the limit. */
  tooLarge: string;
  /** Under the card while the link isn't online and nothing is held yet, one for each state. */
  connecting: string;
  reconnecting: string;
  offline: string;
  blocked: string;
  /** Under the card once a send is held for the link (blocked keeps its own words). */
  held: string;
  /** Under the card (and said politely) when the host refuses a send; the words and files are back. */
  failed: string;
  /** The context meter's name (`context`): {value} is the share used ("38%"); its `detail` follows after a comma. */
  context?: string;
  /** The dictation key's name (`onDictate`). */
  dictate?: string;
  /** Its name while it listens. */
  dictating?: string;
};
const LABELS: Required<PromptComposerLabels> = {
  placeholder: "Message the agent, or type {/} for actions",
  working: "Add something while the agent works, or press {esc} to stop",
  attach: "Attach files",
  voice: "Voice mode",
  send: "Send",
  stop: "Stop",
  tooLarge: "over {max}",
  connecting: "Sends once connected.",
  reconnecting: "Reconnecting. A send waits for the line.",
  offline: "You are offline. A send waits for the line.",
  blocked: "Your network blocks the connection.",
  held: "Held. It sends when the line is back.",
  failed: "Didn't send. Your words are back; send again.",
  context: "Context: {value} full",
  dictate: "Dictate",
  dictating: "Stop dictating",
};

export type PromptComposerSend = {
  /** While the agent works: now (steer it) or after the step it is on. Otherwise "now". */
  when: QueueWhen;
};

/** How full the agent's context is: the meter near the line's end. */
export type PromptComposerContext = {
  /** What is used, 0 to `max`. */
  value: number;
  /** 100 by default. */
  max?: number;
  /** Said after the share, in the key's name and tip ("76k of 200k"). */
  detail?: string;
  /** Pressed: open what fills it (a breakdown, a way to compact). Left out, the key only names the share. */
  onOpen?: () => void;
  /** What fills it, opened over the ring by the box itself: a `ContextJar`. With it, `onOpen` only hears the press. */
  panel?: ReactNode;
  /** The panel is a small card, 300 wide (a `compact` jar). */
  small?: boolean;
};

/** Pressable, and the root element's own props less what the part owns. */
type ComposerRoot = Pressable & Omit<ComponentProps<"div">, "children" | "defaultValue" | "onChange">;

export type PromptComposerProps = ComposerRoot & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (text: string) => void;
  attachments?: readonly ComposerAttachment[];
  defaultAttachments?: readonly ComposerAttachment[];
  onAttachmentsChange?: (attachments: ComposerAttachment[]) => void;
  /** Sends a picked, dropped or pasted file up. Left out, files are attached as they are. */
  upload?: ComposerUpload;
  /** The file picker's types ("image/*,.pdf"). */
  accept?: string;
  /** The largest file, in bytes: a bigger one stays as a chip that says why. */
  maxSize?: number;
  /** false: no + key, and nothing taken by drop or paste. */
  files?: boolean;
  /** The agent is working: the key is Stop while nothing is typed, Escape stops, and the queue switch shows. */
  busy?: boolean;
  onStop?: () => unknown;
  /** When words go while the agent works. */
  when?: QueueWhen;
  defaultWhen?: QueueWhen;
  onWhenChange?: (when: QueueWhen) => void;
  /** Sent (the key, or Enter). A throw or a promise that rejects puts the words and files back, the line under the
   * card says it didn't send, and the reason goes to onActionError. Left out, nothing leaves: the words stay and the
   * line says so. */
  onSend?: (text: string, attachments: ComposerAttachment[], send: PromptComposerSend) => unknown;
  /** The key that sends: `"enter"` (the default; Shift Enter breaks a line) or `"mod"`, ⌘ or Ctrl Enter, and a plain
   * Enter breaks a line. */
  sendKey?: "enter" | "mod";
  /** A refused send (a throw or a refused promise) is handed back here; never rethrown. */
  onActionError?: (error: unknown) => unknown;
  /** / typed in an empty field: open your actions (the slash menu). */
  onSlash?: () => void;
  /** The wave key: open voice mode. Left out, no wave key. */
  onVoice?: () => void;
  /** The field's form name. */
  name?: string;
  /** Focus the field when it mounts. */
  autoFocus?: boolean;
  /** Where the link to the server stands: while it isn't online the words stay, a send is held (and goes by itself
   * once the link is back), and the line under the card says where the link is. */
  connection?: Connection;
  /** Off: nothing can be typed, attached or sent; with a `reason` (a viewer, an archived chat, a limit reached), the
   * keys and the line under the card say why. */
  disabled?: boolean;
  /** The most lines the field grows to before it scrolls. */
  maxRows?: number;
  /** Opt-in: an item at the start of the keys (an agent picker, a key of your own at 36). */
  start?: ReactNode;
  /** Opt-in: the context meter, a 20 ring in a 36 ghost key before the voice key. */
  context?: PromptComposerContext;
  /** Opt-in: the dictation key, a 36 ghost toggle after the voice key; the words it hears are yours to set (`value`). */
  onDictate?: () => void;
  /** The dictation key is pressed: it listens. */
  dictating?: boolean;
  /** "line" (the default): one line. "stacked": the words over a row of keys, for more keys than a phone's line holds. */
  layout?: "line" | "stacked";
  /** `fill`: as wide as the place it stands in (a panel's foot, a wide row); left out, at most a page column (600). */
  width?: "fill";
  labels?: Partial<PromptComposerLabels>;
};

let seq = 0;
const nextId = () => `file-${++seq}`;
/** A file that can go: one with no state is ready, as its chip shows it. */
const isReady = (a: ComposerAttachment) => (a.state ?? "ready") === "ready";
/** What is left in the field once `gone` has left it: what was typed on after it, or other words altogether. */
const leftOf = (now: string, gone: string) => {
  const on = now.startsWith(gone) ? now.slice(gone.length) : now;
  return /^\S/.test(on) ? now : on.trimStart();
};
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
/** Bytes in words: "2 kB", "1.4 MB" (in `at`, a locale of its own; left out, the page's): the core's formatBytes. */
export const fileSize = (bytes: number, at?: string) => formatBytes(bytes, at);

/** A core chat attachment as the box shows it: done is ready, its error the reason, an image's address its thumb. */
export const attachmentOf = (a: ChatAttachment, at?: string): ComposerAttachment => ({
  id: a.id,
  name: a.name,
  size: a.bytes === undefined ? undefined : fileSize(a.bytes, at),
  state: a.state === "done" || a.state === undefined ? "ready" : a.state,
  progress: a.progress,
  reason: a.error,
  image: a.mediaType?.startsWith("image/") ? (a.url ?? "") : undefined,
});

/** {x} in a label: a keycap. */
const withCaps = (words: string): ReactNode[] => {
  let at = 0;
  return words.split(/(\{[^}]+\})/).map((part) => {
    at += part.length;
    return part.startsWith("{") ? <Keycap key={at}>{part.slice(1, -1)}</Keycap> : part;
  });
};
const plain = (words: string) => words.replace(/\{([^}]+)\}/g, "$1");
/** The empty field's words: what comes after the first comma (or a Japanese or Chinese one, or a bracket) is a clause of its own, dropped whole (never cut before
 *  its keycap) when the row can't hold it, so a narrow field reads "Message the agent". */
const hintOf = (words: string): ReactNode => {
  const at = words.search(/, |[、，（]/);
  if (at < 0) return <span className="mu-prompt-composer-say">{withCaps(words)}</span>;
  return (
    <>
      <span className="mu-prompt-composer-say">{withCaps(words.slice(0, at))}</span>
      <span className="mu-prompt-composer-more">{withCaps(words.slice(at))}</span>
    </>
  );
};

/** The microphone's glyph while it listens: four bars that rise and fall. */
const Listening = () => (
  <span className="mu-prompt-composer-bars" aria-hidden="true">
    {[0, 1, 2, 3].map((i) => (
      <i key={i} />
    ))}
  </span>
);

export function PromptComposer({
  value,
  defaultValue = "",
  onValueChange,
  attachments,
  defaultAttachments = [],
  onAttachmentsChange,
  upload,
  accept,
  maxSize,
  files = true,
  busy = false,
  onStop,
  when,
  defaultWhen = "after",
  onWhenChange,
  onSend,
  sendKey = "enter",
  onActionError,
  onSlash,
  onVoice,
  name,
  autoFocus,
  connection,
  disabled = false,
  reason,
  maxRows = 8,
  start,
  context,
  onDictate,
  dictating = false,
  layout = "line",
  width,
  labels: given,
  className,
  ref,
  ...rest
}: PromptComposerProps) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const light = lightName(useLight(root));
  const labels = useWords("mu-prompt-composer", LABELS, given);
  const loc = useLocale();
  const field = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);

  const [ownText, setOwnText] = useState(defaultValue);
  const text = value ?? ownText;
  const setText = (t: string) => {
    said.current = t;
    if (value === undefined) setOwnText(t);
    onValueChange?.(t);
  };

  const [ownAtts, setOwnAtts] = useState<ComposerAttachment[]>(() => [...defaultAttachments]);
  const atts: ComposerAttachment[] = attachments ? [...attachments] : ownAtts;
  // the latest list, for uploads that finish after a render
  const live = useRef(atts);
  // and the latest words, for a send that fails at once or after more was typed
  const said = useRef(text);
  useIso(() => {
    live.current = atts;
    said.current = text;
  });
  const setAtts = (next: ComposerAttachment[]) => {
    live.current = next;
    if (attachments === undefined) setOwnAtts(next);
    onAttachmentsChange?.(next);
  };
  const patch = (id: string, change: Partial<ComposerAttachment>) =>
    setAtts(live.current.map((a) => (a.id === id ? { ...a, ...change } : a)));

  const [ownWhen, setOwnWhen] = useState<QueueWhen>(defaultWhen);
  const queue = when ?? ownWhen;
  const setQueue = (w: QueueWhen) => {
    if (when === undefined) setOwnWhen(w);
    onWhenChange?.(w);
  };

  // uploads in flight, and the thumbs this box made: both let go when a file leaves or the box goes
  const aborts = useRef(new Map<string, AbortController>());
  const thumbs = useRef(new Map<string, string>());
  useEffect(() => {
    const a = aborts.current;
    const t = thumbs.current;
    return () => {
      for (const c of a.values()) c.abort();
      for (const u of t.values()) URL.revokeObjectURL(u);
    };
  }, []);
  const letGo = (id: string) => {
    aborts.current.get(id)?.abort();
    aborts.current.delete(id);
    const u = thumbs.current.get(id);
    if (u) URL.revokeObjectURL(u);
    thumbs.current.delete(id);
  };

  const take = (list: FileList | null) => {
    if (!files || disabled || !list || list.length === 0) return;
    const added: ComposerAttachment[] = [];
    for (const file of Array.from(list)) {
      const id = nextId();
      const image = file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined;
      if (image) thumbs.current.set(id, image);
      const big = maxSize !== undefined && file.size > maxSize;
      added.push({
        id,
        name: file.name,
        size: fileSize(file.size, loc),
        image,
        file,
        state: big ? "too-large" : upload ? "uploading" : "ready",
        reason: big ? labels.tooLarge.replace("{max}", fileSize(maxSize, loc)) : undefined,
        progress: 0,
      });
    }
    setAtts([...live.current, ...added]);
    if (!upload) return;
    for (const a of added) {
      if (a.state !== "uploading" || !a.file) continue;
      const c = new AbortController();
      aborts.current.set(a.id, c);
      upload(a.file, { onProgress: (p) => patch(a.id, { progress: p }), signal: c.signal }).then(
        (result) => {
          if (c.signal.aborted) return;
          aborts.current.delete(a.id);
          patch(a.id, { state: "ready", progress: 1, result });
        },
        () => {
          if (c.signal.aborted) return;
          aborts.current.delete(a.id);
          patch(a.id, { state: "failed" });
        },
      );
    }
  };
  const remove = (id: string) => {
    letGo(id);
    setAtts(live.current.filter((a) => a.id !== id));
    focusBy(field.current);
  };

  const words = text.trim();
  const going = atts.some((a) => a.state === "uploading");
  const ready = !disabled && !going && (words.length > 0 || atts.some(isReady));
  // something to send: a held send is let go only with nothing left
  const pending = words.length > 0 || atts.some((a) => isReady(a) || a.state === "uploading");
  const stopping = busy && words.length === 0 && atts.length === 0;
  // the link: anything but online holds a send (the words stay), and a held send goes once it is back
  const link = connection === undefined || connection === "online" ? null : connection;
  const [held, setHeld] = useState<{ text: string; atts: ComposerAttachment[] } | null>(null);
  const why = disabled ? reason : link ? (held && link !== "blocked" ? labels.held : labels[link]) : undefined;

  // a refused send: the line under the card says so until the next send or keystroke
  const [failed, setFailed] = useState(false);
  const send = () => {
    if (!ready || held) return;
    // nobody to send to: the words stay, and the line says that they didn't go
    if (!onSend) return setFailed(true);
    const now = { text, atts: live.current };
    if (link) setHeld(now);
    else go(now);
  };
  // it leaves the box as it was sent; what was written or attached since is the next one's
  const go = (sent: { text: string; atts: ComposerAttachment[] }) => {
    setHeld(null);
    setFailed(false);
    const its = (a: ComposerAttachment) => sent.atts.some((x) => x.id === a.id);
    const was = { text: sent.text, atts: live.current.filter(its) };
    const ok = was.atts.filter(isReady);
    if (!was.text.trim() && !ok.length) return;
    setText(leftOf(said.current, was.text));
    setAtts(live.current.filter((a) => !its(a)));
    settle(
      () => onSend?.(was.text.trim(), ok, { when: busy ? queue : "now" }),
      () => {
        // sent: its uploads are done with; a sent image's thumb stays good (the message may show it) until the box goes
        for (const a of was.atts) aborts.current.delete(a.id);
      },
      (error) => {
        // not sent: the words and files come back, before anything typed since, the line says so, the host hears why
        const since = said.current;
        setText(since.trim() ? `${was.text}\n${since}` : was.text);
        setAtts([...was.atts, ...live.current]);
        setFailed(true);
        onActionError?.(error);
      },
    );
  };

  // the link is back: a held send goes, as it was when it was held
  const goRef = useRef(go);
  // the newest one, kept after each draw (never during it); it runs before the effect below
  useEffect(() => {
    goRef.current = go;
  });
  // it waits for the link, and for the box unlocked (a lock while held keeps the hold, and it goes once unlocked)
  useEffect(() => {
    if (!link && held && !disabled) goRef.current(held);
  }, [link, held, disabled]);
  // nothing left to send (it was cleared or taken back): nothing is held
  if (held && !pending && !disabled) setHeld(null);

  const keys = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    // a key a list over the box took (composer-menu) is not the box's
    if (e.defaultPrevented || composing(e)) return;
    if (e.key === "Enter" && !e.shiftKey && (sendKey === "enter" || e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      send();
    } else if (e.key === "Escape" && busy) {
      // it stops the agent, and a panel round the box stays open
      e.preventDefault();
      e.stopPropagation();
      onStop?.();
    }
  };
  const typed = (e: ChangeEvent<HTMLTextAreaElement>) => {
    const t = e.target.value;
    setFailed(false);
    if (onSlash && text === "" && t === "/") {
      onSlash();
      return;
    }
    setText(t);
  };
  const pasted = (e: ClipboardEvent<HTMLTextAreaElement>) => {
    if (!files || e.clipboardData.files.length === 0) return;
    e.preventDefault();
    take(e.clipboardData.files);
  };
  const [over, setOver] = useState(false);
  const dragging = (e: DragEvent<HTMLDivElement>) => {
    if (!files || disabled || !e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    setOver(true);
  };
  const dropped = (e: DragEvent<HTMLDivElement>) => {
    if (!files || disabled) return;
    e.preventDefault();
    setOver(false);
    take(e.dataTransfer.files);
  };

  const hint = busy ? labels.working : labels.placeholder;
  const showQueue = busy && !stopping;
  // the row over the words grows in when it arrives; one there from the start stands still
  const above = atts.length > 0 || showQueue;
  const [still, setStill] = useState(above);
  if (still && !above) setStill(false);
  // the context meter: full (or over) the ring holds whole and quiet, never the tick a finished job draws
  const ctxMax = context?.max ?? 100;
  const ctxShare = context && ctxMax > 0 ? Math.max(0, context.value / ctxMax) : 0;
  const ctxName = context
    ? `${labels.context.replace("{value}", formatPercent(ctxShare, loc))}${context.detail ? `, ${context.detail}` : ""}`
    : "";
  return (
    <div
      data-mu-system
      data-slot="mu-prompt-composer"
      data-light={light}
      data-busy={busy || undefined}
      data-drop={over || undefined}
      data-disabled={disabled || undefined}
      data-connection={connection}
      data-held={!!held || undefined}
      data-layout={layout === "stacked" ? "stacked" : undefined}
      data-width={width}
      {...rest}
      ref={root}
      className={cn("mu-prompt-composer", className)}
    >
      <Card
        onDragOver={dragging}
        onDragLeave={() => setOver(false)}
        onDrop={dropped}
        className="mu-prompt-composer-card"
      >
        {above && (
          <div className="mu-prompt-composer-above" data-still={still || undefined}>
            <div className="mu-prompt-composer-ctx">
              {atts.map((a) => (
                <AttachmentChip
                  key={a.id}
                  className="mu-prompt-composer-file"
                  name={a.name}
                  size={a.size}
                  state={a.state}
                  progress={a.progress}
                  image={a.image}
                  reason={a.reason}
                  onRemove={disabled ? undefined : () => remove(a.id)}
                />
              ))}
              {showQueue && <QueueSwitch value={queue} onValueChange={setQueue} className="mu-prompt-composer-queue" />}
            </div>
          </div>
        )}
        <div className="mu-prompt-composer-line">
          {start != null && <div className="mu-prompt-composer-start">{start}</div>}
          {files && (
            <>
              <Key
                intent="ghost"
                size={36}
                icon={<Icon icon={Plus} />}
                label={labels.attach}
                disabled={disabled}
                reason={reason}
                onClick={() => picker.current?.click()}
              />
              <input
                ref={picker}
                type="file"
                multiple
                accept={accept}
                hidden
                tabIndex={-1}
                onChange={(e) => {
                  take(e.target.files);
                  e.target.value = "";
                }}
              />
            </>
          )}
          <div className="mu-prompt-composer-field">
            <Textarea
              ref={field}
              rows={1}
              maxRows={maxRows}
              name={name}
              autoFocus={autoFocus}
              value={text}
              disabled={disabled}
              aria-label={plain(labels.placeholder)}
              aria-placeholder={plain(hint)}
              onChange={typed}
              onKeyDown={keys}
              onPaste={pasted}
            />
            {text === "" && (
              <span className="mu-prompt-composer-hint" aria-hidden="true">
                {hintOf(hint)}
              </span>
            )}
          </div>
          {context &&
            (() => {
              const ring = (
                <ProgressRing
                  size={20}
                  kind="meter"
                  value={Math.min(Math.max(0, context.value), ctxMax)}
                  max={ctxMax}
                  state={ctxShare >= 1 ? "paused" : "running"}
                  aria-hidden="true"
                />
              );
              // a key only when it opens something, off with the box; else the meter alone, named
              const opens = (context.onOpen || context.panel) && (
                <Key
                  intent="ghost"
                  size={36}
                  icon={ring}
                  label={ctxName}
                  onClick={context.onOpen}
                  disabled={disabled}
                  reason={disabled ? reason : undefined}
                  className="mu-prompt-composer-context"
                />
              );
              if (opens && context.panel)
                return (
                  <Popover
                    side="top"
                    align="end"
                    aria-label={ctxName}
                    trigger={opens}
                    data-small={context.small || undefined}
                    className="mu-prompt-composer-panel"
                  >
                    {context.panel}
                  </Popover>
                );
              return (
                opens || (
                  <span role="img" aria-label={ctxName} className="mu-prompt-composer-context">
                    {ring}
                  </span>
                )
              );
            })()}
          {onVoice && words.length === 0 && (
            <Key
              intent="ghost"
              size={36}
              icon={<Icon icon={AudioLines} />}
              label={labels.voice}
              disabled={disabled}
              reason={reason}
              onClick={onVoice}
              className="mu-prompt-composer-voice"
            />
          )}
          {onDictate && (
            <Key
              intent="ghost"
              size={36}
              // listening, the key says so: bars in the microphone's place
              icon={dictating ? <Listening /> : <Icon icon={Mic} />}
              label={dictating ? labels.dictating : labels.dictate}
              pressed={dictating}
              disabled={disabled}
              reason={reason}
              onClick={onDictate}
              className="mu-prompt-composer-dictate"
            />
          )}
          {stopping ? (
            <Key
              intent="raised"
              size={36}
              icon={<Icon icon={Stop} />}
              label={labels.stop}
              disabled={disabled}
              reason={reason}
              onClick={() => onStop?.()}
              className="mu-prompt-composer-halt"
            />
          ) : (
            <Key
              intent="solid"
              size={36}
              icon={<Icon icon={ArrowUp} />}
              label={labels.send}
              // off with its reason while locked, or once a send is held for the link (the line under the card says
              // it too, so a tap on touch reads it there); until there are words, plainly off
              disabled={disabled || !!held}
              reason={why}
              aria-disabled={!ready || undefined}
              onClick={send}
            />
          )}
        </div>
      </Card>
      {/* why it is off, where the link is, or that a send was refused: polite, and quiet in ink-3 */}
      <p className="mu-prompt-composer-why" role="status">
        {why ?? (failed ? labels.failed : undefined)}
      </p>
    </div>
  );
}
