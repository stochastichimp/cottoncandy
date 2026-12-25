"use client";
// @mu-release 1.0.0
import { type ReactNode, useState } from "react";
import { type PaperData, PaperPage } from "./PaperPage";

export type PaperThumbProps = {
  /** The file's name: the page's own where there are only its words. */
  name: string;
  /** What the picture is, for a reader ("The first page of lease.pdf"); left out, it is said beside it already. */
  label?: string;
  /** The document it prints. */
  page?: PaperData;
  /** Or its picture: a photo, a scan, your own server's preview. */
  picture?: string;
  /** Or the words inside it: they stand in when there is no picture, or it doesn't load. */
  text?: string;
  /** What stands there with none of the three, or when the picture doesn't load and it has no words: its sign. */
  children?: ReactNode;
};

/** A file's first page, small: as it prints, its picture, or the words inside it. It fills the box it is given; the box
 *  cuts its foot. */
export function PaperThumb({ name, label, page, picture, text, children }: PaperThumbProps) {
  const [broken, setBroken] = useState<string>();
  const seen = picture && broken !== picture;
  const data = page ?? (text && !seen ? { from: { name }, text: [{ id: "text", body: text }] } : undefined);
  if (data) return <PaperPage thumb label={label ?? name} aria-hidden={label == null || undefined} data={data} />;
  if (seen)
    return <img src={picture} alt={label ?? ""} loading="lazy" decoding="async" onError={() => setBroken(picture)} />;
  return children;
}
