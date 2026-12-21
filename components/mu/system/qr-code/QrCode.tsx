"use client";
// @mu-release 1.0.0

/* ══ Code to scan ═════════════════════════════════════════════
   A matrix code a phone's camera reads, on its own light ground, with a mark in its middle.

   The core well on a fixed white ground in both lights (a camera reads dark on light, so night never inverts it),
   the cells in the identity ink, crisp edges. Its padding is the quiet zone the standard asks for (four cells) plus 8
   that the well's round corners take, so they never cut into it. The encoder (qr.ts, the same one the device code
   dialog uses) writes the highest error correction and clears an odd square in the middle for a 24 mark, centred on
   whole pixels and ringed in the ground, well inside what that level restores. The code is a picture with its own
   name (role img), never read out cell by cell. While the address is on its way it is the core skeleton in its size;
   an address too long for the code says so in words.

   Parts: core-well, core-skeleton, core-language. Calm, one look. */

import "../core/tokens.css";
import "./qr-code.css";
import { type ComponentProps, type ReactNode, useMemo } from "react";
import { cn } from "@/lib/utils";
import { useWords } from "../core/language";
import { Bone, Skeleton } from "../core/skeleton/Skeleton";
import { Well } from "../core/well/Well";
import { QUIET, qrCode, scanCode } from "./qr";

/** The mark in the middle: 24 a side. */
export const QR_CODE_FACE = 24;

/** Its words. A pack gives them as "qr-code" (core-language). */
export type QrCodeLabels = { loading?: string; tooLong?: string };

export const QR_CODE_LABELS: Required<QrCodeLabels> = {
  loading: "the code to scan",
  tooLong: "This is too long to show as a code. Use the key instead.",
};

export type QrCodeProps = Omit<ComponentProps<"div">, "children"> & {
  /** What the code holds (an address, an authenticator key's link): up to 119 bytes. */
  value: string;
  /** Its name for a screen reader: what scanning it does ("A code to scan with your authenticator app"). */
  label: string;
  /** The mark in its middle, drawn at 24 (your product's); left out, the middle is plain cells. */
  mark?: ReactNode;
  /** The value is on its way: the core skeleton in the code's size. */
  loading?: boolean;
  /** Its words. */
  labels?: QrCodeLabels;
};

export function QrCode({ value, label, mark, loading, labels, className, ref, ...rest }: QrCodeProps) {
  const words = useWords("qr-code", QR_CODE_LABELS, labels);
  const plain = !mark;
  const code = useMemo(() => {
    if (loading) return null;
    if (!plain) return scanCode(value, QR_CODE_FACE);
    // no mark: no cleared middle; the same cells of 4 while the symbol stays within 120, else 3
    const c = qrCode(value);
    return c && { ...c, cell: c.size * 4 <= 120 ? 4 : 3 };
  }, [value, loading, plain]);
  const root = (children: ReactNode) => (
    <div
      data-slot="qr-code"
      {...rest}
      ref={ref}
      data-mu-system
      data-loading={loading || undefined}
      className={cn("mu-qr-code", className)}
    >
      {children}
    </div>
  );
  if (loading)
    return root(
      <Skeleton ready={false} delay={0} label={words.loading} shape={<Bone kind="block" width={180} height={180} />} />,
    );
  if (!code) return root(<p className="mu-qr-code-long">{words.tooLong}</p>);
  const { size, cells, cell, hole } = code;
  // one path: each row's runs of dark cells
  let d = "";
  cells.forEach((row, y) => {
    for (let x = 0; x < size; x++) {
      if (!row[x]) continue;
      let run = 1;
      while (x + run < size && row[x + run]) run++;
      d += `M${x} ${y}h${run}v1h-${run}z`;
      x += run - 1;
    }
  });
  const quiet = `calc(${QUIET * cell}px + var(--mu-space-2))`;
  // an odd tile centred in an even room lands on a half pixel and blurs every cell: one more pixel at the end
  // and foot makes it even, so it lands whole
  const odd = (size * cell) % 2 === 1;
  const pad = odd ? `${quiet} calc(${quiet} + 1px) calc(${quiet} + 1px) ${quiet}` : quiet;
  // the mark's corner in whole pixels, centred in the cleared cells (half a pixel toward the start when they differ)
  const at = `calc(${QUIET * cell + hole.at * cell + Math.floor((hole.side * cell - QR_CODE_FACE) / 2)}px + var(--mu-space-2))`;
  return root(
    <Well role="img" aria-label={label} dir="ltr" className="mu-qr-code-tile" style={{ padding: pad }}>
      <svg
        className="mu-qr-code-cells"
        width={size * cell}
        height={size * cell}
        viewBox={`0 0 ${size} ${size}`}
        shapeRendering="crispEdges"
        aria-hidden="true"
      >
        <path d={d} />
      </svg>
      {mark && (
        <span className="mu-qr-code-mark" style={{ left: at, top: at }}>
          {mark}
        </span>
      )}
    </Well>,
  );
}
