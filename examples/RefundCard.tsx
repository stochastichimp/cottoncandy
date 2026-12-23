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

  async function send() {
    setBusy(true);
    try {
      await onRefund({ part, note });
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
    </Card>
  );
}
