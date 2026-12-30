"use client";

import { useState } from "react";
import { Card } from "@/components/mu/system/core/card/Card";
import { Field } from "@/components/mu/system/core/field/Field";
import { Key } from "@/components/mu/system/core/key/Key";
import { Segmented } from "@/components/mu/system/core/segmented/Segmented";

type Refund = { part: "all" | "some"; note: string };

type RefundCardProps = { onRefund: (refund: Refund) => Promise<void> };

export function RefundCard({ onRefund }: RefundCardProps) {
  const [part, setPart] = useState<Refund["part"]>("all");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState(false);

  async function send() {
    setBusy(true);
    setRefused(false);
    try {
      await onRefund({ part, note });
    } catch {
      setRefused(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="grid w-full max-w-sm gap-4">
      <h2 className="text-base font-semibold">Refund order #2050</h2>
      <Segmented
        label="How much to refund"
        fill
        value={part}
        onValueChange={setPart}
        options={[
          { value: "all", children: "All of it" },
          { value: "some", children: "Some of it" },
        ]}
      />
      <Field
        label="Note to Levin Books"
        placeholder="Sorry about the bent corner"
        value={note}
        readOnly={busy}
        onChange={(e) => setNote(e.target.value)}
      />
      <Key
        intent="solid"
        size={40}
        className="w-full"
        busy={busy}
        busyLabel="Refunding"
        onClick={send}
      >
        Refund £86.50
      </Key>
      {refused && (
        <p role="alert" className="text-sm text-destructive">
          The refund didn't go through. Try again when you're ready.
        </p>
      )}
    </Card>
  );
}
