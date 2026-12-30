"use client";
// @mu-release 1.0.0

/* ══ Avatar upload ═════════════════════════════════════════════
   Set a person's photo or the workspace mark: pick or drop a picture, crop it, and see it upload.

   One row: the 46 face (a person's initials or photo, round; the workspace mark's letters or picture, a rounded
   square), its name and what it takes, and its keys at the row's end: Upload, or Change and Remove once there is a
   picture. The row is a drop target (the core file pick, bare round it): a file held over it washes the row in the
   well and says "Drop to use this picture"; Upload opens the system picker through the same part, never an input of
   its own. A picture that fits opens the crop window, the core dialog: the picture under a round window (a rounded
   square for the mark), dragged to move and zoomed on the core slider, 100 to 300%. "Use this photo" closes it and
   hands the host the file and the square kept, as shares of the picture's width and height, so the host (or its
   server) cuts it; a promise keeps the row busy: the core ring over the face with the share, Cancel at the end. A file
   too large never opens the window: the line under the name says how large it is and what is taken, in the fail ink.
   A refusal says the host's words there too. People and the workspace mark only: agents keep their Bot faces.

   Why the numbers: the face is the avatar's 46 (two lines of words beside it); the ring is the core's 34 round a
   mark, on a veil of the card so the face still reads; the keys are 28, a card's action size; the crop stage is the
   dialog's width up to 280 (7 × the ladder's 40), its window 16 in (--mu-space-4) so the veil shows on every side;
   5 MB is the default limit, the host's own by `maxSize`; the zoom runs 100 to 300% (a third of the short side).

   `playful` (off by default): a picture that lands pops the face once on the core's spring.pop (popOnce), a win.
   Reduced motion: it shows its last frame. Calm, one look. */

import "../core/tokens.css";
import "./avatar-upload.css";
import {
  type ComponentProps,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { reasonOf, useAction } from "../core/action";
import { announce } from "../core/announcer/Announcer";
import { Avatar, type AvatarTint, initialsOf } from "../core/avatar/Avatar";
import { Dialog } from "../core/dialog/Dialog";
import { FilePick, fileFits } from "../core/file-pick/FilePick";
import { formatBytes } from "../core/format";
import { Icon } from "../core/icon/Icon";
import { Camera, Upload } from "../core/icon/icons";
import { Key } from "../core/key/Key";
import { fill, useWords } from "../core/language";
import { useLocale } from "../core/locale";
import { popOnce } from "../core/marks/Marks";
import { ProgressRing } from "../core/progress/Progress";
import { Slider } from "../core/slider/Slider";

/** The square kept, as shares (0 to 1) of the picture's width and height: the host multiplies by its decoded size. */
export type AvatarUploadArea = { x: number; y: number; width: number; height: number };

/** What the host gets once the crop is chosen: the file as picked and the square to keep. */
export type AvatarUploadPicture = { file: File; area: AvatarUploadArea };

/** Its words; a pack gives them as "avatar-upload" (core-language). */
export type AvatarUploadLabels = {
  photo?: string;
  mark?: string;
  photoHint?: string;
  markHint?: string;
  over?: string;
  upload?: string;
  change?: string;
  remove?: string;
  cancel?: string;
  close?: string;
  busy?: string;
  uploading?: string;
  ring?: string;
  tooBig?: string;
  notKind?: string;
  oneOnly?: string;
  failed?: string;
  cropPhoto?: string;
  cropMark?: string;
  use?: string;
  zoom?: string;
  movePhoto?: string;
  moveMark?: string;
};

export const AVATAR_UPLOAD_LABELS = {
  photo: "Photo",
  mark: "Workspace mark",
  photoHint: "PNG, JPEG or WebP, up to {max}. Cropped round.",
  markHint: "Square, PNG or SVG. Shown in the rail and on invites.",
  over: "Drop to use this picture",
  upload: "Upload",
  change: "Change",
  remove: "Remove",
  cancel: "Cancel",
  close: "Close",
  busy: "Uploading…",
  uploading: "Uploading… {percent}",
  ring: "Uploading, {percent}",
  tooBig: "That file is {size}. Pictures up to {max}.",
  notKind: "Not a picture this takes: {names}.",
  oneOnly: "One picture at a time; left out: {names}.",
  failed: "Couldn't upload the picture. The one before stays.",
  cropPhoto: "Crop your photo",
  cropMark: "Crop the workspace mark",
  use: "Use this photo",
  zoom: "Zoom",
  movePhoto: "Drag to move. The round part is what people see.",
  moveMark: "Drag to move. The part inside the square is what people see.",
} satisfies Required<AvatarUploadLabels>;

export type AvatarUploadProps = Omit<ComponentProps<"div">, "children"> & {
  /** Whose face: a person's name, or the workspace's; a person's initials come from it. */
  name?: string;
  /** The letters shown with no picture; left out, the name's initials. */
  initials?: string;
  /** The picture now; left out, the letters. */
  src?: string;
  /** A person's tint behind the initials. */
  tint?: AvatarTint;
  /** The workspace mark: a rounded square, PNG or SVG, cropped square. Off, a person's photo, cropped round. */
  mark?: boolean;
  /** What it takes, as a file input's `accept` (a drop is checked by it too). */
  accept?: string;
  /** The largest file it takes, in bytes: 5 MB. */
  maxSize?: number;
  /** The crop is chosen: upload it. A promise keeps the row busy (the ring and Cancel); a refusal says why. */
  onUpload?: (picture: AvatarUploadPicture) => unknown;
  /** How far the upload is, 0 to 100, while it runs; left out, the ring turns. */
  progress?: number;
  /** Stop the upload: the row is back as it was at once, and an answer that comes later is dropped. */
  onUploadStop?: () => unknown;
  /** Take the picture away (back to the letters); left out, no Remove. */
  onRemove?: () => unknown;
  /** A file the host already holds (pasted, or dropped on the page): taken as if picked, each time a new one comes. */
  picked?: File;
  /** The host's own reason the last upload was refused, shown in the line under the name. */
  error?: string;
  /** Off, and why: the keys say it, and a drop is refused. */
  disabled?: boolean;
  reason?: string;
  /** It can be read, not changed: the face and its words, no keys. */
  readOnly?: boolean;
  /** The playful layer: a picture that lands pops the face once. Off by default. */
  playful?: boolean;
  labels?: AvatarUploadLabels;
  /** A refused upload or remove is handed back here; never rethrown. */
  onActionError?: (error: unknown) => unknown;
};

const MB = 1024 * 1024;
const PHOTO_TYPES = "image/png,image/jpeg,image/webp";
const MARK_TYPES = "image/png,image/svg+xml";
/* the zoom's range, in percent of the window covered: 100 fills it, 300 shows a third of the picture's short side */
const ZOOM_MIN = 100;
const ZOOM_MAX = 300;

/* the crop's own state: the picture's natural size, its zoom, and its middle's place from the window's middle, in
   shares of the window's width (dx, dy) */
type Crop = { file: File; url: string; w: number; h: number; zoom: number; dx: number; dy: number; ready?: boolean };
const clamp = (n: number, room: number) => Math.min(room, Math.max(-room, n));
/* how far the picture may move each way and still cover the window */
const roomOf = (c: Crop) => {
  const z = c.zoom / 100;
  const short = Math.min(c.w, c.h);
  return { x: ((c.w / short) * z - 1) / 2, y: ((c.h / short) * z - 1) / 2 };
};

export function AvatarUpload({
  name = "",
  initials,
  src,
  tint,
  mark,
  accept,
  maxSize = 5 * MB,
  onUpload,
  progress,
  onUploadStop,
  onRemove,
  picked,
  error,
  disabled,
  reason,
  readOnly,
  playful,
  labels,
  onActionError,
  className,
  ref,
  ...rest
}: AvatarUploadProps) {
  const words = useWords("avatar-upload", AVATAR_UPLOAD_LABELS, labels);
  const locale = useLocale();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const face = useRef<HTMLSpanElement>(null);
  const win = useRef<HTMLSpanElement>(null);
  const pick = useRef<() => void>(null);
  const [over, setOver] = useState(false);
  const [crop, setCrop] = useState<Crop | null>(null);
  const [cropping, setCropping] = useState(false);
  // why the last file or upload was refused: shown in the line under the name until the next try
  const [why, setWhy] = useState("");
  // Cancel stopped the upload that is out: its late refusal is not this row's failure
  const stopped = useRef(false);
  const types = accept ?? (mark ? MARK_TYPES : PHOTO_TYPES);
  // a size's figure and unit never part across lines (5 MB)
  const bytes = (n: number) => formatBytes(n, locale).replace(/\s/g, "\u00a0");
  const max = bytes(maxSize);

  const upload = useAction(onUpload, {
    root,
    onError: (e) => {
      if (!stopped.current) setWhy(reasonOf(e) || words.failed);
      return onActionError?.(e);
    },
  });
  const remove = useAction(onRemove, { root, onError: onActionError });

  // a file that fits the kinds: too large says so, shown and heard; else the crop window opens on it. Nothing opens
  // while the row can't change or an upload is out
  const refuse = (said: string) => {
    setWhy(said);
    announce(root.current, said);
  };
  const take = (file: File) => {
    if (disabled || readOnly || upload.busy) return;
    if (!fileFits(file, types)) return refuse(fill(words.notKind, { names: file.name }));
    if (file.size > maxSize) return refuse(fill(words.tooBig, { size: bytes(file.size), max }));
    setWhy("");
    setCrop({ file, url: URL.createObjectURL(file), w: 1, h: 1, zoom: ZOOM_MIN, dx: 0, dy: 0 });
    setCropping(true);
  };
  // a file the host hands in is taken as if picked, once for each new one
  const took = useRef<File>(undefined);
  const takeHanded = useEffectEvent((file: File) => take(file));
  useEffect(() => {
    if (!picked || picked === took.current) return;
    took.current = picked;
    takeHanded(picked);
  }, [picked]);
  // the crop's picture is let go once another replaces it, or the row goes
  const url = crop?.url;
  useEffect(() => () => void (url && URL.revokeObjectURL(url)), [url]);

  // the picture's size is known once it has loaded: Use waits for it (before, the area would be the whole picture)
  const loaded = !!crop?.ready;
  const use = () => {
    if (!crop || !loaded) return;
    const { file, w, h, zoom, dx, dy } = crop;
    // the window's side in the picture's pixels, and its corner from the picture's middle less the move
    const side = Math.min(w, h) / (zoom / 100);
    const area = {
      x: (w / 2 - dx * side - side / 2) / w,
      y: (h / 2 - dy * side - side / 2) / h,
      width: side / w,
      height: side / h,
    };
    setCropping(false);
    stopped.current = false;
    void upload.run({ file, area }).then((landed) => {
      if (landed && playful) popOnce(face.current);
    });
  };
  const cancel = () => {
    stopped.current = true;
    upload.reset();
    void onUploadStop?.();
  };

  // the picture is dragged under the window: it moves in shares of the window's width, and keeps covering it
  const drag = useRef<{ x: number; y: number; dx: number; dy: number; size: number } | null>(null);
  const down = (e: ReactPointerEvent<HTMLSpanElement>) => {
    if (!crop) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, dx: crop.dx, dy: crop.dy, size: win.current?.offsetWidth || 1 };
  };
  const move = (e: ReactPointerEvent<HTMLSpanElement>) => {
    const d = drag.current;
    if (!d || !crop) return;
    const r = roomOf(crop);
    setCrop({
      ...crop,
      dx: clamp(d.dx + (e.clientX - d.x) / d.size, r.x),
      dy: clamp(d.dy + (e.clientY - d.y) / d.size, r.y),
    });
  };
  const up = () => {
    drag.current = null;
  };
  const zoomTo = (zoom: number) => {
    if (!crop) return;
    const r = roomOf({ ...crop, zoom });
    setCrop({ ...crop, zoom, dx: clamp(crop.dx, r.x), dy: clamp(crop.dy, r.y) });
  };

  const busy = upload.busy;
  const failed = !busy && !!(why || error);
  const has = !!src;
  const share = progress == null ? null : Math.round(Math.min(100, Math.max(0, progress)));
  const percent = share == null ? "" : `${share}%`;
  const title = over
    ? words.over
    : busy
      ? share == null
        ? words.busy
        : fill(words.uploading, { percent })
      : mark
        ? words.mark
        : words.photo;
  const line = failed ? why || error : mark ? words.markHint : fill(words.photoHint, { max });
  const held = disabled || remove.busy;

  const shown = mark ? (
    <span className="mu-avatar-upload-mark" data-picture={has || undefined}>
      {has ? <img src={src} alt="" /> : (initials ?? initialsOf(name, 46))}
    </span>
  ) : (
    <Avatar size={46} name={name} src={src} tint={tint} />
  );

  // the row's face, then its words and keys in one body that folds the keys under the words when the words would
  // get under 200; the file pick round it hears a drop, and its note says a refused kind
  const row = (
    <>
      <span className="mu-avatar-upload-face" ref={face}>
        {shown}
        {busy && (
          <span className="mu-avatar-upload-ring">
            <ProgressRing size={34} value={share} label={share == null ? words.busy : fill(words.ring, { percent })} />
          </span>
        )}
      </span>
      <span className="mu-avatar-upload-body">
        <span className="mu-avatar-upload-words">
          <span className="mu-avatar-upload-title" dir="auto">
            {title}
          </span>
          <span className="mu-avatar-upload-line" data-tone={failed ? "fail" : undefined} dir="auto">
            {line}
          </span>
        </span>
        {!readOnly && (
          <span className="mu-avatar-upload-keys">
            {busy ? (
              <Key size={28} intent="ghost" onClick={cancel}>
                {words.cancel}
              </Key>
            ) : (
              <>
                <Key
                  size={28}
                  icon={<Icon icon={has ? Camera : Upload} size={14} />}
                  disabled={held}
                  reason={reason}
                  onClick={() => pick.current?.()}
                >
                  {has ? words.change : words.upload}
                </Key>
                {has && onRemove && (
                  <Key
                    size={28}
                    intent="ghost"
                    busy={remove.busy}
                    disabled={disabled}
                    reason={reason}
                    onClick={() => void remove.run()}
                  >
                    {words.remove}
                  </Key>
                )}
              </>
            )}
          </span>
        )}
      </span>
    </>
  );

  // the picture's box in the stage's own percent: the window is the stage less its inset on each side
  let box: Record<string, string> | undefined;
  if (crop) {
    const z = crop.zoom / 100;
    const short = Math.min(crop.w, crop.h);
    const [bw, bh] = [(crop.w / short) * z, (crop.h / short) * z];
    const unit = "(100% - 2 * var(--mu-space-4))";
    box = {
      width: `calc(${unit} * ${bw})`,
      height: `calc(${unit} * ${bh})`,
      insetInlineStart: `calc(50% + ${unit} * ${crop.dx - bw / 2})`,
      insetBlockStart: `calc(50% + ${unit} * ${crop.dy - bh / 2})`,
    };
  }

  return (
    <div
      data-slot="avatar-upload"
      {...rest}
      ref={root}
      data-mu-system
      data-mark={mark || undefined}
      data-state={busy ? "running" : failed ? "failed" : has ? "done" : undefined}
      data-empty={!has || undefined}
      data-busy={busy || undefined}
      aria-busy={busy || undefined}
      data-disabled={disabled || undefined}
      data-readonly={readOnly || undefined}
      className={cn("mu-avatar-upload", className)}
    >
      {readOnly ? (
        <div className="mu-avatar-upload-row">{row}</div>
      ) : (
        <FilePick
          face="bare"
          className="mu-avatar-upload-row"
          accept={types}
          opener={pick}
          disabled={held || busy}
          reason={reason}
          labels={{ type: words.notKind, count: words.oneOnly }}
          onFiles={([file]) => file && take(file)}
          onDragEnter={(e) => {
            if (!held && !busy && e.dataTransfer.types.includes("Files")) setOver(true);
          }}
          onDragLeave={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
          }}
          onDrop={() => setOver(false)}
        >
          {row}
        </FilePick>
      )}
      <Dialog
        open={cropping}
        onOpenChange={setCropping}
        size="md"
        title={mark ? words.cropMark : words.cropPhoto}
        verb={{ label: words.use, onClick: use, disabled: !loaded }}
        labels={{ cancel: words.cancel, close: words.close }}
      >
        {crop && (
          <div className="mu-avatar-upload-crop">
            <span
              // a picture has a left and a right whatever way the page reads: it moves with the hand, and what shows is sent
              dir="ltr"
              className="mu-avatar-upload-stage"
              data-mark={mark || undefined}
              onPointerDown={down}
              onPointerMove={move}
              onPointerUp={up}
              onPointerCancel={up}
            >
              <img
                src={crop.url}
                alt=""
                draggable={false}
                style={box}
                onLoad={(e) => {
                  const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
                  const at = crop.url;
                  if (w && h) setCrop((c) => (c && c.url === at ? { ...c, w, h, dx: 0, dy: 0, ready: true } : c));
                }}
              />
              <span className="mu-avatar-upload-window" ref={win} />
            </span>
            <Slider
              label={words.zoom}
              min={ZOOM_MIN}
              max={ZOOM_MAX}
              value={crop.zoom}
              onValueChange={(v) => zoomTo(v as number)}
              format={(v) => `${v}%`}
              hint={mark ? words.moveMark : words.movePhoto}
            />
          </div>
        )}
      </Dialog>
    </div>
  );
}
