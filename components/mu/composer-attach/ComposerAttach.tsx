"use client";

/* ══ Composer attach · Soft goo ═══════════════════════════════
   A chat composer made of one liquid body. Drag a photo over it and
   its top edge swells up to meet it; let go and the photo docks on
   the edge as a bead ringed by its upload's progress; press send and
   the beads and your words pinch off together and rise as a message.

   The goo: the body, the swell, the docked beads and the rising
   message are plain divs inside one wrapper under an SVG filter (a
   blur of 9, then an alpha threshold, then the source drawn atop), so
   whatever touches merges. Each body's own lit top edge (night) rides
   through. Words, keys, rings and photos sit on a layer above.

   Geometry (the soft-goo family): the body is 52 tall (a hero body),
   radius 26; the + and send keys are wells inset 6, 40 round
   (radius 26 − 6, concentric). Beads are 60 (BEAD) and dock DOCK 14
   into the body, so each is joined to it (well within the goo's
   reach) and reads as attached; they sit STEP 70 apart from the + key
   so they never join each other. The swell is 36 wide and rises 34
   above the edge over the next free dock.

   Send waits for uploads: pressing it while a photo is going up says
   so in words and sends the moment the last one lands, as it was when
   you pressed: what is typed or docked since is the next message. If one fails,
   nothing sends itself any more: once it is up on a retry (or taken
   off) the send key is live, a line says so, and you press. The pinch:
   the beads and a message body rise RISE 104 on spring.glide and
   thin out as they leave; a drop below the goo's reach is a
   deliberate pinch-off. If `onSend` rejects, the words and photos
   come back, before any you have added since, and it says so.

   Reduced motion: no swell and no rise; beads appear docked, the
   message leaves at once, the words land. */

import "../foundation.css";
import "./composer-attach.css";
import { AnimatePresence, LazyMotion } from "motion/react";
import * as m from "motion/react-m";
import {
  type ComponentProps,
  type CSSProperties,
  type DragEvent,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { settle, spring, swap, time, useLatest, useStill } from "../motion";

// motion's features load after the first paint, in a chunk of their own
const features = () => import("./motion-features").then((f) => f.default);

export type ComposerAttachFile = {
  id: string;
  file: File;
  state: "uploading" | "done" | "failed";
  /** 0–1, as the upload reports it */
  progress: number;
  /** what the upload resolved with */
  result?: unknown;
  /** an object URL of an image, for its thumbnail */
  preview?: string;
};
export type ComposerAttachUpload = (
  file: File,
  ctx: { onProgress: (progress: number) => void; signal: AbortSignal },
) => unknown;
export type ComposerAttachState = "idle" | "over" | "uploading" | "docked" | "sending" | "sent" | "failed";
export type ComposerAttachLabels = {
  placeholder?: string;
  /** While a file is held over it. */
  over?: string;
  /** While photos go up, before the percent. */
  uploading?: string;
  /** Pressed send while photos go up. */
  waiting?: string;
  sent?: string;
  /** A photo that didn't upload. */
  failed?: string;
  /** `onSend` rejected. */
  notSent?: string;
  /** The send that a failed photo stopped can go now: it waits for your press. */
  ready?: string;
};

export type ComposerAttachProps = Omit<
  ComponentProps<"div">,
  "children" | "onDragEnter" | "onDragOver" | "onDragLeave" | "onDrop"
> & {
  /** Sends one file: report progress (0–1), stop when `signal` aborts, return a promise. */
  upload?: ComposerAttachUpload;
  /** Sends the message once every file is up. Return a promise: if it rejects, the words and files come back. */
  onSend?: (text: string, files: ComposerAttachFile[]) => unknown;
  /** The text, if you hold it. */
  value?: string;
  defaultValue?: string;
  onValueChange?: (text: string) => void;
  /** The input's form name. */
  name?: string;
  /** The types it takes, as an input's `accept`. */
  accept?: string;
  /** The largest file it takes, in bytes. */
  maxSize?: number;
  /** Hand the success light to the brand's --mu-signal. */
  accent?: boolean;
  disabled?: boolean;
  labels?: ComposerAttachLabels;
};

const H = 52;
const BEAD = 60;
const DOCK = 14; // how far a docked bead sinks into the body
const STEP = 70;
const RISE = 104;
const UP = 170; // the goo layer's room above the body, for the swell, the beads and the rise
let seq = 0;

const ext = (f: File) => (f.name.split(".").pop() ?? "").slice(0, 4).toUpperCase();
const takes = (f: File, accept: string) =>
  accept.split(",").some((raw) => {
    const a = raw.trim().toLowerCase();
    return a.startsWith(".")
      ? f.name.toLowerCase().endsWith(a)
      : a.endsWith("/*")
        ? f.type.startsWith(a.slice(0, -1))
        : f.type === a;
  });
/* what is left in the field once `gone` has left it: what was typed on after it, or other words altogether */
const leftOf = (now: string, gone: string) => {
  const on = now.startsWith(gone) ? now.slice(gone.length) : now;
  return /^\S/.test(on) ? now : on.trimStart();
};
const Mark = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden className="ca-mark">
    <path d={d} />
  </svg>
);
const TICK = "M5 12.5l4.5 4.5L19 7.5";
const CROSS = "M7 7l10 10M17 7 7 17";

export function ComposerAttach({
  upload,
  onSend,
  value,
  defaultValue = "",
  onValueChange,
  name,
  accept = "image/*",
  maxSize,
  accent,
  disabled,
  labels,
  className,
  ref,
  ...rest
}: ComposerAttachProps) {
  const still = useStill();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const input = useRef<HTMLInputElement>(null);
  const filter = `ca${useId().replace(/[^\w-]/g, "")}`;
  const [own, setOwn] = useState(defaultValue);
  const text = value ?? own;
  const [files, setFiles] = useState<ComposerAttachFile[]>([]);
  const list = useRef<ComposerAttachFile[]>([]);
  const [ctrl] = useState(() => new Map<string, AbortController>());
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const [waiting, setWaiting] = useState(false);
  // what waits, as it was when send was pressed: its words and its files' ids
  const waits = useRef<{ text: string; ids: string[] }>(undefined);
  const [stopped, setStopped] = useState(false); // a failed photo stopped the send that was asked for
  const wait = (on?: { text: string; ids: string[] }) => {
    waits.current = on;
    setWaiting(!!on);
  };
  const [phase, setPhase] = useState<"" | "sending" | "sent" | "failed">("");
  const [flight, setFlight] = useState<{ key: number; text: string; files: ComposerAttachFile[] }>();
  const [w, setW] = useState(0);
  const live = useLatest({ upload, onSend, onValueChange });
  const said = useRef(text); // the newest words, a write of ours at once
  useLayoutEffect(() => {
    said.current = text;
  });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.offsetWidth));
    ro.observe(el);
    return () => {
      ro.disconnect();
      for (const f of list.current) {
        ctrl.get(f.id)?.abort();
        if (f.preview) URL.revokeObjectURL(f.preview);
      }
    };
  }, [ctrl]);

  const commit = (next: ComposerAttachFile[]) => {
    list.current = next;
    setFiles(next);
  };
  const patch = (id: string, p: Partial<ComposerAttachFile>) =>
    commit(list.current.map((f) => (f.id === id ? { ...f, ...p } : f)));
  const type = (t: string) => {
    said.current = t;
    setOwn(t);
    live.current.onValueChange?.(t);
  };

  const send = (item: ComposerAttachFile) => {
    const ac = new AbortController();
    ctrl.set(item.id, ac);
    patch(item.id, { state: "uploading", progress: 0 });
    let out: Promise<unknown>;
    try {
      out = Promise.resolve(
        live.current.upload?.(item.file, {
          onProgress: (p) => {
            if (!ac.signal.aborted) patch(item.id, { progress: Math.min(1, Math.max(0, p)) });
          },
          signal: ac.signal,
        }),
      );
    } catch (e) {
      out = Promise.reject(e);
    }
    const land = (p: Partial<ComposerAttachFile>) => {
      if (ac.signal.aborted) return;
      patch(item.id, p);
      const w = waits.current;
      if (!w?.ids.includes(item.id)) return;
      /* send waits for uploads: it goes the moment the last one lands. A failure ends the wait there and then, so a
         retry that works never sends by itself */
      if (p.state === "failed") stop(w.text);
      else if (!goesUp(w.ids)) go(w);
    };
    out.then(
      (result) => land({ state: "done", progress: 1, result }),
      () => land({ state: "failed" }),
    );
  };
  const goesUp = (ids: string[]) => list.current.some((f) => f.state === "uploading" && ids.includes(f.id));
  /* words that didn't go stand in the field again, before any typed since */
  const putBack = (words: string) => {
    const since = leftOf(said.current, words);
    const all = since.trim() ? `${words} ${since}`.trim() : words;
    if (all !== said.current.trim()) type(all);
  };
  /* the send that waited is yours to press again */
  const stop = (words: string) => {
    wait();
    setStopped(true);
    putBack(words);
  };
  const take = (incoming: File[]) => {
    const fresh = incoming
      .filter((f) => takes(f, accept) && !(maxSize && f.size > maxSize))
      .map(
        (file): ComposerAttachFile => ({
          id: `a${++seq}`,
          file,
          state: "uploading",
          progress: 0,
          preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
        }),
      );
    setPhase(incoming.length > fresh.length ? "failed" : "");
    commit([...list.current, ...fresh]);
    for (const f of fresh) send(f);
  };
  const remove = (f: ComposerAttachFile) => {
    ctrl.get(f.id)?.abort();
    if (f.preview) URL.revokeObjectURL(f.preview);
    commit(list.current.filter((x) => x.id !== f.id));
    // the last one it waited for is off: the wait ends, and the send is yours to press again
    const w = waits.current;
    if (w?.ids.includes(f.id) && !goesUp(w.ids)) stop(w.text);
  };

  const busy = files.some((f) => f.state === "uploading");
  const bad = files.some((f) => f.state === "failed");
  const ready = !disabled && !bad && (!!text.trim() || files.length > 0);
  /* the message leaves, as it was when send was pressed: it pinches off, and comes back if the send is refused */
  const go = ({ text, ids }: { text: string; ids: string[] }) => {
    const L = live.current;
    const sent = { key: ++seq, text, files: list.current.filter((f) => ids.includes(f.id)) };
    wait();
    setStopped(false);
    setFlight(sent);
    setPhase("sending");
    commit(list.current.filter((f) => !ids.includes(f.id)));
    type(leftOf(said.current.trimStart(), text));
    let out: Promise<unknown>;
    try {
      out = Promise.resolve(L.onSend?.(sent.text, sent.files));
    } catch (e) {
      out = Promise.reject(e);
    }
    out.then(
      () => {
        for (const f of sent.files) if (f.preview) URL.revokeObjectURL(f.preview);
        setPhase("sent");
      },
      () => {
        commit([...sent.files, ...list.current]);
        putBack(sent.text);
        setPhase("failed");
      },
    );
  };
  const press = () => {
    if (!ready || waits.current) return;
    const now = { text: said.current.trim(), ids: files.map((f) => f.id) };
    if (busy) wait(now);
    else go(now);
  };

  const state: ComposerAttachState = over
    ? "over"
    : phase === "failed" || bad
      ? "failed"
      : waiting || phase === "sending"
        ? "sending"
        : busy
          ? "uploading"
          : files.length
            ? "docked"
            : phase === "sent"
              ? "sent"
              : "idle";
  const note =
    state === "failed"
      ? bad
        ? (labels?.failed ?? "Didn't upload · tap it to retry")
        : phase === "failed" && !files.length && !text
          ? "Not a file this takes"
          : (labels?.notSent ?? "Didn't send · try again")
      : waiting
        ? (labels?.waiting ?? "Sends when the upload is done")
        : over
          ? (labels?.over ?? "Drop to attach")
          : busy
            ? `${labels?.uploading ?? "Uploading"} ${Math.round((files.reduce((a, f) => a + f.progress, 0) / files.length) * 100)}%`
            : state === "sent"
              ? (labels?.sent ?? "Sent")
              : stopped && ready
                ? (labels?.ready ?? "Ready to send")
                : "";

  const carries = (e: DragEvent) => !disabled && Array.from(e.dataTransfer?.types ?? []).includes("Files");
  const allow = (e: DragEvent) => {
    if (carries(e)) e.preventDefault(); // this is what lets the drop land here
  };
  const handlers = {
    onDragEnter: (e: DragEvent) => {
      if (!carries(e)) return;
      allow(e);
      depth.current++;
      setOver(true);
    },
    onDragOver: allow,
    onDragLeave: () => {
      if (depth.current && !--depth.current) setOver(false);
    },
    onDrop: (e: DragEvent) => {
      if (!carries(e)) return;
      e.preventDefault();
      depth.current = 0;
      setOver(false);
      take(Array.from(e.dataTransfer.files));
    },
  };
  const glide = settle(still, spring.glide);
  const W = w || 360;
  const dockX = (i: number) => 26 + STEP / 2 + i * STEP; // a bead's centre
  const top = -BEAD + DOCK;
  const bubble = Math.min(W - 48, 32 + (flight?.text.length ?? 0) * 7.4);

  return (
    <LazyMotion features={features} strict>
      <div
        {...rest}
        ref={root}
        data-mu
        data-slot="composer-attach"
        data-state={state}
        data-count={files.length}
        data-accent={accent || undefined}
        data-error={state === "failed" || undefined}
        aria-busy={busy || undefined}
        className={cn("composer-attach", className)}
        {...handlers}
      >
        <svg aria-hidden className="ca-defs">
          <filter id={filter}>
            <feGaussianBlur stdDeviation={9} />
            <feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -9" result="g" />
            <feComposite in="SourceGraphic" in2="g" operator="atop" />
          </filter>
        </svg>

        {/* ── the goo ── */}
        <div
          aria-hidden
          className="ca-goo"
          style={{ "--composer-attach-goo": `url(#${filter})`, top: -UP } as CSSProperties}
        >
          <div className="ca-blob" style={{ top: UP, left: 0, right: 0, height: H }} />
          <m.div
            className="ca-blob ca-reach"
            style={{ top: UP, left: dockX(files.length) - 18, width: 36, height: H }}
            initial={false}
            animate={{ y: over ? -34 : 0 }}
            transition={glide}
          />
          <AnimatePresence initial={false}>
            {files.map((f, i) => (
              <m.div
                key={f.id}
                className="ca-blob"
                style={{ top: UP + top, left: dockX(i) - BEAD / 2, width: BEAD, height: BEAD }}
                initial={{ y: still ? 0 : DOCK + 8, scale: 0.9 }}
                animate={{ y: 0, scale: 1 }}
                exit={{ opacity: 0, transition: { duration: 0 } }}
                transition={glide}
              />
            ))}
          </AnimatePresence>
          {flight && !still && (
            <m.div
              key={flight.key}
              style={{ position: "absolute", inset: 0 }}
              initial={{ y: 0, opacity: 1 }}
              animate={{ y: -RISE, opacity: 0 }}
              transition={{ y: glide, opacity: { ...swap.leave, delay: time.morph } }}
            >
              {flight.files.map((f, i) => (
                <div
                  key={f.id}
                  className="ca-blob"
                  style={{ top: UP + top, left: dockX(i) - BEAD / 2, width: BEAD, height: BEAD }}
                />
              ))}
              {flight.text && (
                <div className="ca-blob ca-msg" style={{ top: UP + 6, right: 54, width: bubble, height: 40 }} />
              )}
            </m.div>
          )}
        </div>

        {/* ── the layer above ── */}
        {flight && !still && (
          <m.span
            key={flight.key}
            className="ca-flight"
            aria-hidden
            initial={{ y: 0, opacity: 1 }}
            animate={{ y: -RISE, opacity: 0 }}
            transition={{ y: glide, opacity: { ...swap.leave, delay: time.morph } }}
          >
            {flight.files.map((f, i) => (
              <span key={f.id} className="ca-face" style={{ left: dockX(i) - BEAD / 2, top }}>
                {f.preview ? <img src={f.preview} alt="" /> : <span className="ca-tag">{ext(f.file)}</span>}
              </span>
            ))}
            {flight.text && (
              <span className="ca-said" style={{ right: 54, width: bubble }}>
                {flight.text}
              </span>
            )}
          </m.span>
        )}
        <AnimatePresence initial={false}>
          {files.map((f, i) => (
            <m.button
              key={f.id}
              type="button"
              className="ca-bead"
              data-state={f.state}
              style={{ left: dockX(i) - BEAD / 2, top }}
              aria-label={`${f.state === "failed" ? "Retry" : "Remove"} ${f.file.name}`}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0 } }}
              transition={still ? glide : swap.arrive}
              onClick={() => (f.state === "failed" ? send(f) : remove(f))}
            >
              <svg className="ca-ring" viewBox="0 0 10 10" aria-hidden>
                <circle cx={5} cy={5} r={4.6} className="ca-track" />
                <circle
                  cx={5}
                  cy={5}
                  r={4.6}
                  pathLength={1}
                  strokeDasharray={1}
                  strokeDashoffset={1 - f.progress}
                  className="ca-arc"
                />
              </svg>
              {f.preview ? <img src={f.preview} alt="" /> : <span className="ca-tag">{ext(f.file)}</span>}
              {f.state !== "uploading" && (
                <span className="ca-badge">
                  <Mark d={f.state === "done" ? TICK : CROSS} />
                </span>
              )}
            </m.button>
          ))}
        </AnimatePresence>
        <button
          type="button"
          className="ca-key ca-add"
          aria-label="Attach a photo"
          disabled={disabled}
          onClick={() => input.current?.click()}
        >
          <Mark d="M12 6v12M6 12h12" />
        </button>
        <input
          // focus is the caret and the bar's own material, no ring: its hairline steps up (ink 16%)
          data-optical="focus"
          className="ca-text"
          name={name}
          value={text}
          disabled={disabled}
          placeholder={labels?.placeholder ?? (files.length ? "Add a message…" : "Message")}
          aria-label={labels?.placeholder ?? "Message"}
          onChange={(e) => {
            type(e.currentTarget.value);
            setPhase("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.nativeEvent.isComposing) {
              e.preventDefault();
              press();
            }
          }}
        />
        <button
          type="button"
          className="ca-key ca-send"
          data-ready={ready || undefined}
          aria-label={waiting ? note : "Send"}
          aria-disabled={!ready || undefined}
          onClick={press}
        >
          <Mark d="M12 19V5M6 11l6-6 6 6" />
        </button>
        <input
          ref={input}
          type="file"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          accept={accept}
          multiple
          disabled={disabled}
          onChange={(e) => {
            take(Array.from(e.currentTarget.files ?? []));
            e.currentTarget.value = "";
          }}
        />
        <span role="status" className="ca-note" data-tone={state === "failed" ? "bad" : undefined}>
          {state === "sent" && <Mark d={TICK} />}
          {note}
        </span>
      </div>
    </LazyMotion>
  );
}
