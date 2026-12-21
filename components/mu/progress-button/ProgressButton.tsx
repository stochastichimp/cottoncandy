"use client";

/* ══ Progress button · Meter family ══════════════════════════════
   A job's progress fills the button with liquid light, and it says the
   percent until it lands: an upload, a publish, an export.

   It is the hold button in its progress mode, not a second build: the
   liquid, its surface, the words cut at the surface, the sizes and the
   reduced-motion path are all HoldButton's (../hold-button/HoldButton),
   so the two never drift apart. This file only names the case: the
   level follows `progress` (0–1), the hold is off, and a press is yours
   (`onClick`, to start the job). Words, size and tone are the hold
   button's own props; its holding and busy words never show here.

   Reduced motion: the level is drawn flat with no chop (HoldButton). */

import "../foundation.css";
import type { ComponentProps, ReactNode } from "react";
import { HoldButton, type HoldButtonProps } from "../hold-button/HoldButton";

export type ProgressButtonLabels = {
  /** While it runs: "{n}" is the percent ("Uploading {n}%"). */
  progress?: string;
  /** At 1 ("Uploaded"). */
  done?: string;
};

export type ProgressButtonProps = Omit<ComponentProps<"button">, "children"> &
  Pick<HoldButtonProps, "size" | "tone"> & {
    /** The words before it starts ("Upload brand-film.mp4"); also the accessible name. */
    children?: ReactNode;
    /** 0–1, from your job: the level and the percent follow it; at 1 it says done. */
    progress: number;
    labels?: ProgressButtonLabels;
  };

/* the root is the hold button's <button>: rest, ref and className reach it there */
export function ProgressButton({ progress, labels, ...rest }: ProgressButtonProps) {
  return <HoldButton {...rest} data-mu progress={progress} labels={labels} />;
}
