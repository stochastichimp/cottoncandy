"use client";
// @mu-release 1.0.0

/* ══ Attachment chip ═══════════════════════════════════════
   A file in the message box, or in a message once sent: the core chip (24),
   its glyph, its name cut in the middle (core Cut: the extension stays), and
   its size kept whole after it.

   Board "parts: attachment chip" (7 Dec): at rest the chip carries a × to
   take the file off. While it goes up, its size reads how far (41%) and a
   --mu-space-0-5 2 line in ink-3 runs along its foot to there; no ×. An
   image shows a 14 thumb (--mu-icon-sm, --mu-r-check) in place of the
   glyph. Too large (or failed) says why in the size's place and its × turns
   cherry; nothing else is coloured. Sent, in a message, it has no ×.

   A part (unlisted): the prompt-composer and the chat thread place it. */

import { type ComponentProps, type CSSProperties, useImperativeHandle, useRef } from "react";
import { cn } from "@/lib/utils";
import { Chip } from "../core/chip/Chip";
import { Cut } from "../core/cut";
import { formatPercent } from "../core/format";
import { Icon } from "../core/icon/Icon";
import { File } from "../core/icon/icons";
import { useWords } from "../core/language";
import { useLocale } from "../core/locale";
import "../core/tokens.css";
import "./attachment-chip.css";

export type AttachmentState = "ready" | "uploading" | "too-large" | "failed";

/** A file the person attached: what the chip shows. */
export type Attachment = {
  id: string;
  name: string;
  /** Its size in words ("2 KB"). */
  size?: string;
  state?: AttachmentState;
  /** 0–1 while it goes up. */
  progress?: number;
  /** An image: its thumb's address. An empty string draws the thumb's plate while the image loads. */
  image?: string;
  /** Why it can't go ("over 25 MB"), when too large or failed. */
  reason?: string;
};

export type AttachmentChipLabels = {
  /** The ×'s name: {name} is the file. */
  remove: string;
  /** Said for a failed file with no reason. */
  failed: string;
};
const LABELS: AttachmentChipLabels = { remove: "Remove {name}", failed: "didn't upload" };

export type AttachmentChipProps = Omit<ComponentProps<"span">, "children"> &
  Omit<Attachment, "id"> & {
    /** Opens the file: its name presses. */
    onOpen?: () => void;
    /** Takes the file off: shows the ×, which also stops an upload. */
    onRemove?: () => void;
    labels?: Partial<AttachmentChipLabels>;
  };

export function AttachmentChip({
  name,
  size,
  state = "ready",
  progress = 0,
  image,
  reason,
  onOpen,
  onRemove,
  labels: given,
  className,
  style,
  ref,
  ...rest
}: AttachmentChipProps) {
  const root = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLSpanElement, []);
  const labels = useWords("attachment-chip", LABELS, given);
  const loc = useLocale();
  const up = state === "uploading";
  const bad = state === "too-large" || state === "failed";
  const said = up
    ? formatPercent(Math.min(1, Math.max(0, progress)), loc)
    : bad
      ? (reason ?? (state === "failed" ? labels.failed : size))
      : size;
  const glyph =
    image !== undefined ? (
      <span className="mu-attachment-chip-thumb">{image ? <img src={image} alt="" /> : null}</span>
    ) : (
      <Icon icon={File} size={12} className="mu-attachment-chip-glyph" />
    );
  const chip = {
    icon: glyph,
    count: said ? <span className="mu-attachment-chip-size">{said}</span> : undefined,
    // the ×, when it can't go, is the failed colour (the chip's tone var: its mark is the glyph, held to ink)
    style: bad ? ({ "--mu-chip-tone": "var(--mu-cherry)" } as CSSProperties) : undefined,
    // cut in the middle, so two files that share a start keep their ends and the extension never goes
    children: <Cut>{name}</Cut>,
  };
  return (
    <span
      data-mu-system
      data-slot="attachment-chip"
      data-state={state}
      {...rest}
      ref={root}
      style={up ? ({ ...style, "--mu-attachment-chip-p": Math.min(1, Math.max(0, progress)) } as CSSProperties) : style}
      className={cn("mu-attachment-chip", className)}
    >
      {onRemove || onOpen ? (
        <Chip {...chip} onOpen={onOpen} onRemove={onRemove} removeLabel={labels.remove.replace("{name}", name)} />
      ) : (
        <Chip {...chip} />
      )}
      {up && (
        <span className="mu-attachment-chip-load" aria-hidden="true">
          <i />
        </span>
      )}
    </span>
  );
}
