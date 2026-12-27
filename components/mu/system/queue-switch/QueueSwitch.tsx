"use client";
// @mu-release 1.0.0

/* ══ Queue switch ══════════════════════════════════════════
   While the agent works, when your words go: now, into the running step, or
   after this step. The core segmented control at 28 (board "parts: queue
   switch", 7 Dec), After this step by default; to a finger the core makes
   it 36 and full width, and the composer gives it its own line. The thumb is the raised key, the one highlight; no colour.

   Off (`disabled`, with a `reason`: the agent can't take words mid-step),
   both keys hold at 0.45 and say why, and the choice stays as it was.

   A part (unlisted): the prompt-composer places it while the agent works. */

import { type ComponentProps, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useWords } from "../core/language";
import { Segmented } from "../core/segmented/Segmented";
import type { Pressable } from "../core/states";
import "../core/tokens.css";
import "./queue-switch.css";

/** now: into the running step; after: once this step ends. */
export type QueueWhen = "now" | "after";

export type QueueSwitchLabels = {
  /** What the switch is, for a screen reader. */
  label: string;
  now: string;
  after: string;
};
const LABELS: QueueSwitchLabels = { label: "When it goes", now: "Send now", after: "After this step" };

/** Pressable, and the root element's own props less what the part owns. */
type QueueSwitchRoot = Pressable & Omit<ComponentProps<"div">, "children" | "defaultValue">;

export type QueueSwitchProps = QueueSwitchRoot & {
  value?: QueueWhen;
  /** Left out, after this step. */
  defaultValue?: QueueWhen;
  onValueChange?: (when: QueueWhen) => void;
  /** The form field. */
  name?: string;
  labels?: Partial<QueueSwitchLabels>;
};

export function QueueSwitch({
  value,
  defaultValue = "after",
  onValueChange,
  name,
  disabled,
  reason,
  labels: given,
  className,
  ref,
  ...rest
}: QueueSwitchProps) {
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const labels = useWords("queue-switch", LABELS, given);
  const [own, setOwn] = useState<QueueWhen>(defaultValue);
  const now = value ?? own;
  return (
    <div
      data-mu-system
      data-slot="queue-switch"
      data-when={now}
      data-disabled={disabled || undefined}
      {...rest}
      ref={root}
      className={cn("mu-queue-switch", className)}
    >
      <Segmented<QueueWhen>
        size={28}
        label={labels.label}
        name={name}
        value={now}
        onValueChange={(v) => {
          if (value === undefined) setOwn(v);
          onValueChange?.(v);
        }}
        options={[
          { value: "now", children: labels.now, disabled, reason },
          { value: "after", children: labels.after, disabled, reason },
        ]}
      />
    </div>
  );
}
