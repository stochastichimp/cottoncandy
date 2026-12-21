"use client";

/* ══ Drop pill · Soft goo ══════════════════════════════════════
   Drop a file on the pill: it reaches up for it, swallows it, and a
   swell carries it along as it uploads; drop several (`multiple`) and
   each buds off as its own bead with a ring of progress, then slides
   back in and is absorbed while the pill counts what it has taken.

   The goo: every body is a plain div inside one wrapper whose SVG
   filter blurs them together, thresholds the alpha back to a crisp
   edge and paints the source colours over it, so shapes that touch
   merge like a liquid; each body's own lit top edge (seen by night)
   rides through, since the filter keeps the source colours. Words, icons, rings and
   thumbnails sit on a layer above, never inside the filter.

   Geometry (the soft-goo family): the hero body is 60 (lg) or 44 (md,
   --mu-control-md), radius h/2. The well is inset 8 (lg) or 6 (md),
   radius h/2 − inset, concentric. Beads are 56 (lg) or 40 (md); the
   first overlaps the pill by a third of its width and each next one
   sits 52 (lg) or 38 (md) on, so every bead is joined (they touch
   within the goo's reach) until it is pinched back in. The blur is 10
   at lg and 6 at md: the reach of the merge scales with the body.

   The reach: while a file is held over it, a bead 34 wide (lg) rises
   44 above the middle of the body, so the pill meets the file on its
   way in (following the pointer was tried: it cost more than a
   controls budget allows, and the middle is where the eye is). The swell: a bead 68 × 76 (lg) that bulges 8
   above and below the body and rides from the well to the file's
   name as the upload's progress. A real upload reports in jumps, so
   it rides spring.glide and never overshoots (MOTION 9). Done: the
   body tightens to 190 (lg), takes the success light, and one droplet
   leaps out of it and falls back in: the one sparkle.

   Only a file with a bead on show uploads (at most SLOTS at once), so
   beads bud off as earlier ones are absorbed: the queue is the string.

   Reduced motion: no reach, no travel. The swell jumps with the
   progress, beads appear in place and leave at once, the words land. */

import "../foundation.css";
import "./drop-pill.css";
import { AnimatePresence, LazyMotion } from "motion/react";
import * as m from "motion/react-m";
import {
  type ComponentProps,
  type CSSProperties,
  type DragEvent,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { settle, spring, useLatest, useStill } from "../motion";

export type DropPillFileState = "queued" | "uploading" | "done" | "failed";
export type DropPillFile = {
  id: string;
  file: File;
  state: DropPillFileState;
  /** 0–1, as the upload reports it */
  progress: number;
  /** what the upload resolved with */
  result?: unknown;
  /** the words for a failed file */
  error?: string;
  /** refused before it was sent (too big, a type this doesn't take): it can't be retried, only removed */
  refused?: boolean;
  /** an object URL of an image, for its thumbnail; revoked when the file leaves */
  preview?: string;
};
export type DropPillUpload = (
  file: File,
  ctx: { onProgress: (progress: number) => void; signal: AbortSignal },
) => unknown;
export type DropPillState = "idle" | "over" | "uploading" | "done" | "failed";
export type DropPillLabels = {
  /** At rest ("Drop a file to upload", "Drop files here"). */
  idle?: string;
  /** Under the words at rest, lg and `multiple` only. */
  hint?: string;
  /** While files are held over it: "{n}" is how many. */
  over?: string;
  done?: string;
  /** `multiple`, while it runs: "{n}" done of "{of}". */
  count?: string;
  /** `multiple`, when every file is in: "{n}" files. */
  all?: string;
  /** An upload that rejected. */
  failed?: string;
  /** A file over `maxSize`: "{max}" is the limit. */
  tooBig?: string;
  /** A file `accept` doesn't take. */
  wrongType?: string;
};

export type DropPillProps = Omit<
  ComponentProps<"div">,
  "children" | "onDragEnter" | "onDragOver" | "onDragLeave" | "onDrop"
> & {
  /** Sends one file. Report progress (0–1) through `onProgress`, stop when `signal` aborts, and return a promise: it resolves (done) or rejects (failed, with retry). */
  upload?: DropPillUpload;
  /** The file types it takes, as an input's `accept` (".pdf,image/*"). */
  accept?: string;
  /** The largest file it takes, in bytes. */
  maxSize?: number;
  /** Take several files: each buds off as its own bead. */
  multiple?: boolean;
  /** lg 60px, the hero; md 44px (--mu-control-md), for a form row. */
  size?: "lg" | "md";
  /** Where a single file's pill tightens to when it's in: the middle (a hero), or its end (a control at the end of a row). */
  align?: "center" | "end";
  /** Hand the success light to the brand's --mu-signal. */
  accent?: boolean;
  disabled?: boolean;
  labels?: DropPillLabels;
  /** The one file is in (single mode). */
  onDone?: (file: File, result: unknown) => void;
  /** Each file as it lands, in either mode. */
  onEach?: (file: File, result: unknown) => void;
  /** A drop has settled: every file is in or failed. Gets the ones that are in. */
  onAll?: (files: DropPillFile[]) => void;
};

const SIZE = {
  lg: {
    h: 60,
    inset: 8,
    bead: 56,
    step: 52,
    pill: 228,
    blur: 10,
    swellW: 68,
    swellH: 76,
    reachW: 34,
    reach: 44,
    tight: 190,
    name: 186,
  },
  md: {
    h: 44,
    inset: 6,
    bead: 40,
    step: 38,
    pill: 136,
    blur: 6,
    swellW: 40,
    swellH: 54,
    reachW: 24,
    reach: 30,
    tight: 132,
    name: 0,
  },
} as const;
const PAD = 56; // the goo layer reaches this far above and below the root, so the reach, swell and droplet are never cut by the filter's box
const SLOTS = 4; // at most this many beads hang off the pill; the rest wait their turn

/* a size as people read it: KB under a megabyte, rounded up ("18 KB", never "0 KB"), MB to one place above ("4.2 MB"),
   whole when round ("50 MB"); `as` reads two sizes in one unit, so "1.2 of 9.5 MB" never mixes them */
const amount = (n: number, of = n) => (of < 1e6 ? Math.ceil(n / 1e3) : +(n / 1e6).toFixed(1));
const mb = (n: number) => `${amount(n)} ${n < 1e6 ? "K" : "M"}B`;
const fill = (s: string, v: Record<string, string | number>) => s.replace(/\{(\w+)\}/g, (_, k) => String(v[k] ?? ""));
const ext = (f: File) => (f.name.split(".").pop() ?? "").slice(0, 4).toUpperCase();
/* a file leaves: its upload stops and its thumbnail is let go */
const release = (f: DropPillFile, ctrl: Map<string, AbortController>) => {
  ctrl.get(f.id)?.abort();
  ctrl.delete(f.id);
  if (f.preview) URL.revokeObjectURL(f.preview);
};
/* the same test an input's `accept` makes: ".pdf", "image/*" or "image/png" (a File's type is lower case) */
const takes = (f: File, accept?: string) =>
  !accept ||
  accept
    .toLowerCase()
    .split(",")
    .some((raw) => {
      const a = raw.trim();
      return a[0] === "."
        ? f.name.toLowerCase().endsWith(a)
        : a.endsWith("/*")
          ? f.type.startsWith(a.slice(0, -1))
          : a && f.type === a;
    });
let seq = 0;

/* the marks are elements made once: React shows the same element in more than one place */
const mark = (d: string, className = "dp-mark") => (
  <svg viewBox="0 0 24 24" aria-hidden className={className}>
    <path d={d} />
  </svg>
);
const cloud = mark(
  "M7 17a4 4 0 0 1-.6-7.96A5.5 5.5 0 0 1 17.2 8.1 4.5 4.5 0 0 1 17 17M12 20v-8M9 14.5 12 11.5l3 3",
  "dp-icon",
);
const tick = mark("M5 12.5l4.5 4.5L19 7.5");
const cross = mark("M7 7l10 10M17 7 7 17");

export function DropPill({
  upload,
  accept,
  maxSize,
  multiple,
  size = "lg",
  align = "center",
  accent,
  disabled,
  labels,
  onDone,
  onEach,
  onAll,
  className,
  style,
  ref,
  ...rest
}: DropPillProps) {
  const still = useStill();
  const g = SIZE[size];
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const input = useRef<HTMLInputElement>(null);
  const filter = `dp${useId().replace(/[^\w-]/g, "")}`;
  const [files, setFiles] = useState<DropPillFile[]>([]);
  const [over, setOver] = useState(0); // how many files are held over it; 0 = none
  const [w, setW] = useState(0);
  const depth = useRef(0); // dragenter and dragleave fire for every child crossed: count them
  const [ctrl] = useState(() => new Map<string, AbortController>());
  const list = useRef<DropPillFile[]>([]); // the files as the handlers last left them
  const reported = useRef(true);
  /* only a file with a bead on show uploads, so beads bud off as slots free up */
  const slots = multiple
    ? Math.max(1, Math.min(SLOTS, Math.floor((w - g.pill - g.bead + Math.round(g.bead / 3)) / g.step) + 1))
    : 1;
  const live = useLatest({ upload, onDone, onEach, onAll, multiple, maxSize, accept, labels, slots });

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.offsetWidth));
    ro.observe(el);
    setW(el.offsetWidth);
    return () => {
      ro.disconnect();
      for (const f of list.current) release(f, ctrl);
    };
  }, [ctrl]);

  const commit = (next: DropPillFile[]) => {
    list.current = next;
    setFiles(next);
  };
  const patch = (id: string, p: Partial<DropPillFile>) =>
    commit(list.current.map((f) => (f.id === id ? { ...f, ...p } : f)));
  const pump = () => {
    const onShow = list.current.filter((f) => f.state !== "done").slice(0, live.current.slots);
    for (const f of onShow) if (f.state === "queued") send(f);
  };

  const send = (item: DropPillFile) => {
    const L = live.current;
    ctrl.get(item.id)?.abort();
    const ac = new AbortController();
    const { signal } = ac;
    ctrl.set(item.id, ac);
    patch(item.id, { state: "uploading", progress: 0, error: undefined });
    /* called inside the executor, so an upload that throws rejects like one that fails */
    new Promise((resolve) =>
      resolve(
        L.upload?.(item.file, {
          onProgress: (p) => {
            if (!signal.aborted) patch(item.id, { progress: Math.min(1, Math.max(0, p)) });
          },
          signal,
        }),
      ),
    ).then(
      (result) => {
        if (signal.aborted) return;
        ctrl.delete(item.id);
        patch(item.id, { state: "done", progress: 1, result });
        live.current.onEach?.(item.file, result);
        if (!live.current.multiple) live.current.onDone?.(item.file, result);
        pump();
      },
      () => {
        if (signal.aborted) return;
        ctrl.delete(item.id);
        patch(item.id, { state: "failed", error: live.current.labels?.failed ?? "Didn't upload" });
        pump();
      },
    );
  };

  const take = (incoming: File[]) => {
    if (disabled || !incoming.length) return;
    const L = live.current;
    const picked = L.multiple ? incoming : incoming.slice(0, 1);
    const fresh: DropPillFile[] = picked.map((file) => {
      const refusal = !takes(file, L.accept)
        ? (L.labels?.wrongType ?? "Not a type this takes")
        : L.maxSize && file.size > L.maxSize
          ? fill(L.labels?.tooBig ?? "Too big · up to {max}", { max: mb(L.maxSize) })
          : undefined;
      return {
        id: `f${++seq}`,
        file,
        preview: file.type.startsWith("image/") ? URL.createObjectURL(file) : undefined,
        progress: 0,
        state: refusal ? "failed" : "queued",
        error: refusal,
        refused: !!refusal,
      };
    });
    reported.current = false;
    // single: a new file replaces the last; multiple: a new drop starts a new batch once the last has settled
    const prev = list.current;
    const settled = prev.every((f) => f.state === "done" || f.state === "failed");
    if (!L.multiple || settled) {
      for (const f of prev) release(f, ctrl);
      commit(fresh);
    } else commit([...prev, ...fresh]);
    pump();
  };

  const shown = files.filter((f) => f.state !== "done").slice(0, slots);

  const done = files.filter((f) => f.state === "done");
  const failed = files.filter((f) => f.state === "failed");
  const running = done.length + failed.length < files.length; // any file still queued or uploading
  useEffect(() => {
    if (reported.current || running || !files.length) return;
    reported.current = true;
    live.current.onAll?.(done);
  }, [done, files, running, live]);

  const state: DropPillState = over
    ? "over"
    : running
      ? "uploading"
      : failed.length
        ? "failed"
        : done.length
          ? "done"
          : "idle";

  /* ── drag and drop: the whole root is the target ── */
  const carries = (e: DragEvent) => !disabled && Array.from(e.dataTransfer?.types ?? []).includes("Files");
  const allow = (e: DragEvent) => {
    if (carries(e)) e.preventDefault(); // this is what lets the drop land here
  };
  const handlers = {
    onDragEnter: (e: DragEvent<HTMLDivElement>) => {
      if (!carries(e)) return;
      e.preventDefault();
      depth.current++;
      setOver(multiple ? Array.from(e.dataTransfer.items).filter((i) => i.kind === "file").length || 1 : 1);
    },
    onDragOver: allow,
    onDragLeave: () => {
      if (depth.current && !--depth.current) setOver(0);
    },
    onDrop: (e: DragEvent<HTMLDivElement>) => {
      if (!carries(e)) return;
      e.preventDefault();
      depth.current = 0;
      setOver(0);
      take(Array.from(e.dataTransfer.files));
    },
  };

  /* ── what the bodies do ── */
  const H = g.h;
  const W = w || (multiple ? g.pill : 320);
  const P = multiple ? Math.min(g.pill, W) : W; // the pill's own width
  const one = multiple ? undefined : files[0];
  const progress = one?.progress ?? 0;
  const pct = Math.round(progress * 100);
  const landed = !multiple && state === "done";
  const tight = landed ? Math.max(0, W - g.tight) : 0; // what the done body gives up
  const tightR = align === "end" ? 0 : tight / 2;
  const tightL = tight - tightR;
  const swellFrom = H - g.inset + g.swellW / 3; // just past the well (inset + its width, h − 2 × inset)
  const swellTo = Math.max(swellFrom, W - (size === "lg" ? Math.min(g.name, W * 0.5) : H));
  const swellX = swellFrom + progress * (swellTo - swellFrom);
  const swelling = one?.state === "uploading";
  const glide = settle(still, spring.glide);
  const beadX = (rank: number) => P + g.bead / 2 - Math.round(g.bead / 3) + rank * g.step; // a bead's centre
  const home = P - g.bead / 2; // where a bead buds from, and is absorbed back into

  /* ── words: every state says itself ── */
  // the batch's size, and what has really arrived: each file's size times its progress (queued 0, done 1, failed nothing)
  let total = 0;
  let inBytes = 0;
  for (const f of files) {
    total += f.file.size;
    if (f.state !== "failed") inBytes += f.file.size * f.progress;
  }
  const idleWords = labels?.idle ?? (multiple ? "Drop files here" : "Drop a file to upload");
  const hint = labels?.hint ?? (maxSize ? `Up to ${mb(maxSize)}${multiple ? " each" : ""}` : "or tap to choose");
  const doneWords = labels?.done ?? "Uploaded";
  let line1 = idleWords;
  let line2 = hint;
  let tone: "ok" | "bad" | undefined;
  if (state === "over") {
    line1 = fill(labels?.over ?? (over > 1 ? "Release {n} files" : "Release to upload"), { n: over });
    tone = "ok";
  } else if (multiple && files.length) {
    const n = done.length;
    line1 =
      !running && !failed.length
        ? fill(labels?.all ?? (n === 1 ? "1 file uploaded" : "{n} files uploaded"), { n })
        : fill(labels?.count ?? "{n} of {of} uploaded", { n, of: files.length });
    line2 = failed.length
      ? `${failed.length} didn't upload · tap to retry`
      : `${amount(inBytes, total)} of ${mb(total)}`;
    if (failed.length && !running) tone = "bad";
  } else if (one?.state === "failed") {
    line1 = one.error as string;
    line2 = one.file.name + (one.refused ? "" : " · tap to retry");
    tone = "bad";
  }
  const twoLines = size === "lg" && (multiple || state === "failed");
  const status =
    state === "done" && one
      ? `${one.file.name}: ${doneWords}`
      : state === "done" || state === "failed"
        ? `${line1}. ${line2}`
        : "";
  const name = one?.state === "failed" && !one.refused ? `Retry ${one.file.name}` : `${idleWords}, or choose`;
  const choose = () => {
    if (one?.state === "failed" && !one.refused) return send(one);
    input.current?.click();
  };

  return (
    // motion's features load after the first paint, in a chunk of their own (inline, named and short: this piece sits at its size cap)
    <LazyMotion features={() => import("./features").then((f) => f.domAnimation)} strict>
      <div
        {...rest}
        {...handlers}
        ref={root}
        data-mu
        data-slot="drop-pill"
        data-state={state}
        data-size={size}
        data-multiple={multiple || undefined}
        data-accent={accent || undefined}
        data-count={multiple ? done.length : undefined}
        data-error={state === "failed" || undefined}
        aria-busy={state === "uploading" || undefined}
        className={cn("drop-pill", className)}
        style={{ "--drop-pill-h": `${H}px`, "--drop-pill-p": `${P}px`, ...style } as CSSProperties}
      >
        <svg aria-hidden className="dp-defs">
          <filter id={filter}>
            <feGaussianBlur stdDeviation={g.blur} />
            <feColorMatrix values="1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 22 -9" result="g" />
            <feComposite in="SourceGraphic" in2="g" operator="atop" />
          </filter>
        </svg>

        {/* ── the goo: plain bodies, merged by the filter ── */}
        <div
          aria-hidden
          className="dp-goo"
          style={{ "--drop-pill-goo": `url(#${filter})`, inset: `${-PAD}px 0` } as CSSProperties}
        >
          <m.div
            className="dp-blob dp-pill"
            style={{ left: 0, top: PAD, width: P, height: H }}
            initial={false}
            animate={{ clipPath: `inset(0px ${tightR}px 0px ${tightL}px round ${H / 2}px)` }}
            transition={glide}
          />
          {/* the reach: a bead that rises toward the file */}
          <m.div
            className="dp-blob dp-tint"
            style={{ left: (P - g.reachW) / 2, top: PAD, width: g.reachW, height: H, borderRadius: g.reachW / 2 }}
            initial={false}
            animate={{ y: state === "over" ? -g.reach : 0 }}
            transition={glide}
          />
          {/* the swell that carries the file */}
          {!multiple && (
            <m.div
              className="dp-blob"
              style={{
                left: -g.swellW / 2,
                top: PAD + (H - g.swellH) / 2,
                width: g.swellW,
                height: g.swellH,
                borderRadius: g.swellW / 2,
              }}
              initial={false}
              animate={{ x: swelling ? swellX : swellFrom, scale: swelling ? 1 : 0.6, opacity: swelling ? 1 : 0 }}
              transition={glide}
            />
          )}
          {/* the one sparkle: a droplet that leaps out as it lands and falls back in */}
          {landed && (
            <span key={one?.id} className="dp-blob dp-drop" style={{ left: tightL + (W - tight) / 2 - 9, top: PAD }} />
          )}
          {multiple && (
            <AnimatePresence initial={false}>
              {shown.map((f, rank) => (
                <m.div
                  key={f.id}
                  className="dp-blob"
                  style={{ left: -g.bead / 2, top: PAD + (H - g.bead) / 2, width: g.bead, height: g.bead }}
                  initial={{ x: home, scale: 0.9 }}
                  animate={{ x: beadX(rank), scale: 1 }}
                  exit={{ x: home, scale: 0.9 }}
                  transition={glide}
                />
              ))}
            </AnimatePresence>
          )}
        </div>

        {/* ── the layer above: words, marks, rings ── */}
        <button
          type="button"
          className="dp-hit"
          data-optical="size" /* it tightens with the body when the file is in, so its ring traces the body */
          style={multiple ? { left: 0, width: P } : { left: tightL, right: tightR }}
          disabled={disabled}
          aria-label={name}
          onClick={choose}
        />
        <span className="dp-well" aria-hidden data-tone={state === "over" ? "ok" : undefined}>
          {state === "failed" ? cross : multiple && state === "done" ? tick : cloud}
        </span>
        {swelling ? (
          <>
            {size === "lg" && (
              <m.span
                className="dp-rider"
                aria-hidden
                style={{ left: -13, top: (H - 26) / 2 }}
                initial={false}
                animate={{ x: swellX }}
                transition={glide}
              >
                {one.preview ? (
                  <img src={one.preview} alt="" className="dp-thumb" />
                ) : (
                  <span className="dp-tag">{ext(one.file)}</span>
                )}
                <span className="dp-pct">{pct}%</span>
              </m.span>
            )}
            <span className="dp-words dp-name" aria-hidden>
              <span key="name">
                {size === "lg" ? (
                  <>
                    <span className="dp-file">{one.file.name}</span>
                    <span className="dp-size">{mb(one.file.size)}</span>
                  </>
                ) : (
                  `${pct}%`
                )}
              </span>
            </span>
          </>
        ) : landed ? (
          <span className="dp-words dp-done" aria-hidden style={{ left: tightL, right: tightR }}>
            <span key="done">
              {tick}
              {doneWords}
            </span>
          </span>
        ) : (
          <span className="dp-words dp-lines" aria-hidden data-tone={tone}>
            <span key={line1} className="dp-l1">
              {line1}
            </span>
            {twoLines && (
              <span key={`2${line2}`} className="dp-l2">
                {line2}
              </span>
            )}
          </span>
        )}
        {multiple && (
          <AnimatePresence initial={false}>
            {shown.map((f, rank) => {
              const bad = f.state === "failed";
              const ring = { cx: 5, cy: 5, r: 5 - 40 / g.bead };
              const face = (
                <>
                  <svg className="dp-ring" viewBox="0 0 10 10" aria-hidden>
                    <circle {...ring} className="dp-track" />
                    {!bad && (
                      <circle
                        {...ring}
                        pathLength={1}
                        strokeDasharray={1}
                        strokeDashoffset={1 - f.progress}
                        className="dp-arc"
                      />
                    )}
                  </svg>
                  {bad ? (
                    cross
                  ) : f.preview ? (
                    <img src={f.preview} alt="" className="dp-thumb" />
                  ) : (
                    <span className="dp-tag">{ext(f.file)}</span>
                  )}
                </>
              );
              return (
                <m.span
                  key={f.id}
                  className="dp-bead"
                  data-state={f.state}
                  style={{ left: -g.bead / 2, top: (H - g.bead) / 2, width: g.bead, height: g.bead }}
                  initial={{ x: home, opacity: 0 }}
                  animate={{ x: beadX(rank), opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={glide}
                >
                  {bad ? (
                    <button
                      type="button"
                      className="dp-bead-key"
                      aria-label={`${f.refused ? "Remove" : "Retry"} ${f.file.name}: ${f.error}`}
                      onClick={() => {
                        if (!f.refused) return send(f);
                        release(f, ctrl);
                        commit(list.current.filter((x) => x.id !== f.id));
                        pump();
                      }}
                    >
                      {face}
                    </button>
                  ) : (
                    face
                  )}
                </m.span>
              );
            })}
          </AnimatePresence>
        )}
        <input
          ref={input}
          type="file"
          className="sr-only"
          tabIndex={-1}
          aria-hidden
          accept={accept}
          multiple={multiple}
          disabled={disabled}
          onChange={(e) => {
            take(Array.from(e.currentTarget.files ?? []));
            e.currentTarget.value = "";
          }}
        />
        <span role="status" className="sr-only">
          {status}
        </span>
      </div>
    </LazyMotion>
  );
}
