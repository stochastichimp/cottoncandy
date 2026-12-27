"use client";
// @mu-release 1.0.0

/* ══ Danger zone ═════════════════════════════════════════════
   Transfer a workspace or delete it for good: the address typed exactly first, and held while an export is still
   being made.

   One settings group, Ownership and deletion: Transfer ownership (a raised key that opens a dialog to
   pick the new owner from the host's people) and Delete the workspace (the danger key, with the host's words on what
   goes). Delete opens the core alert dialog with the host's line on what is lost and a field: the verb is held until
   the field holds the workspace's address exactly, letter for letter, no space before or after, no prefix, and its
   reason says what to type. While an export is still being made (`data.exportRunning`) it is held too, with why. The
   verb runs the host's `onDelete` through the core action: one press, one call; a refusal (the host's words in
   `deleteError`) keeps the dialog and what was typed.

   The rule for the typed text is the block's own, exact and in one place (`typedOk`); the host decides nothing about
   it. Not the owner (`readOnly`), both keys say who can. Calm, one look. */

import "../../core/tokens.css";
import "./danger-zone-block.css";
import { type ComponentProps, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { useAction } from "../../core/action";
import { AlertDialog, Dialog } from "../../core/dialog/Dialog";
import { Field } from "../../core/field/Field";
import { useValue } from "../../core/float";
import { Icon } from "../../core/icon/Icon";
import { Trash2, UserRoundCog } from "../../core/icon/icons";
import { Key } from "../../core/key/Key";
import { fill, useWords } from "../../core/language";
import { Select, SelectItem } from "../../core/select/Select";
import type { Region } from "../../core/states";
import { SettingsGroup, SettingsRow } from "../../settings-row/SettingsRow";

export type DangerZoneBlockRegion = Region;

export type DangerZoneBlockData = {
  /** The workspace's name and its address, which is what gets typed: "Hill Club", "hill-club". */
  workspace: string;
  slug: string;
  /** Under Delete, in the host's words: "Every booking, member and payment goes, for all 6 people…". */
  deleteHint: string;
  /** The confirm's line, the host's: "Its 1,284 bookings and 212 members go now… This can't be undone." */
  confirm: string;
  /** Under Transfer, the host's: "You become an admin. Billing moves with it." Left out, no Transfer row. */
  transferHint?: string;
  /** Who it can be transferred to. */
  people?: { id: string; label: string }[];
  /** The owner's name, said on each key when you are not the owner. */
  owner?: string;
  /** An export is still being made: Delete is held until it is done or stopped. */
  exportRunning?: boolean;
};

export type DangerZoneBlockLabels = {
  title?: string;
  transfer?: string;
  transferVerb?: string;
  transferTitle?: string;
  transferLine?: string;
  newOwner?: string;
  ownerPlaceholder?: string;
  transferTo?: string;
  pickOwner?: string;
  deleteTitle?: string;
  deleteKey?: string;
  deleteQ?: string;
  typeLabel?: string;
  typeFirst?: string;
  exportRunning?: string;
  deleteVerb?: string;
  deleting?: string;
  transferring?: string;
  onlyOwner?: string;
  /** A refused transfer, in its dialog. */
  deleteRefused?: string;
  transferRefused?: string;
};

export const DANGER_ZONE_BLOCK_LABELS = {
  title: "Ownership and deletion",
  transfer: "Transfer ownership",
  transferVerb: "Transfer",
  transferTitle: "Transfer ownership",
  transferLine: "The new owner pays the bills and can delete the workspace. You stay as an admin.",
  newOwner: "New owner",
  ownerPlaceholder: "Pick a member",
  transferTo: "Transfer to {name}",
  pickOwner: "Pick the new owner first",
  deleteTitle: "Delete the workspace",
  deleteKey: "Delete…",
  deleteQ: "Delete {workspace} for everyone?",
  typeLabel: "Type {slug} to delete the workspace",
  typeFirst: "Type {slug} first",
  exportRunning: "An export is still being made. Wait for it, or stop it, then delete.",
  deleteVerb: "Delete workspace",
  deleting: "Deleting",
  transferring: "Transferring",
  onlyOwner: "Only {owner}, the owner, can do this",
  deleteRefused: "Couldn't delete it. Try again in a moment.",
  transferRefused: "Couldn't transfer it. Nothing changed; you still own the workspace.",
} satisfies Required<DangerZoneBlockLabels>;

/** The typed confirm's one rule: the address exactly, letter for letter; never a prefix, never with spaces. */
export const typedOk = (typed: string, slug: string) => slug.length > 0 && typed === slug;

export type DangerZoneBlockProps = Omit<ComponentProps<"section">, "children" | "title"> & {
  data: DangerZoneBlockData;
  region?: DangerZoneBlockRegion;
  /** The delete confirm open, held by you or by the block. */
  deleteOpen?: boolean;
  defaultDeleteOpen?: boolean;
  onDeleteOpenChange?: (open: boolean) => void;
  /** Delete it; a promise keeps the verb busy. A refusal keeps the dialog and what was typed. */
  /** Left out, no Delete row; with no `onTransfer` either, nothing is drawn. */
  onDelete?: () => unknown;
  /** Why the last delete was refused, in the host's words; set, the confirm says it. */
  deleteError?: string;
  /** The transfer dialog open, held by you or by the block. */
  transferOpen?: boolean;
  defaultTransferOpen?: boolean;
  onTransferOpenChange?: (open: boolean) => void;
  /** Transfer to one of `data.people`; a promise keeps the verb busy, and once it settles well the dialog closes. */
  onTransfer?: (id: string) => unknown;
  /** Not the owner: both keys say who can. */
  readOnly?: boolean;
  /** Its title's heading level (3). */
  level?: 2 | 3 | 4;
  labels?: DangerZoneBlockLabels;
  onActionError?: (error: unknown) => unknown;
};

export function DangerZoneBlock({
  data,
  region = "done",
  deleteOpen: deleteHeld,
  defaultDeleteOpen = false,
  onDeleteOpenChange,
  onDelete,
  deleteError,
  transferOpen: transferHeld,
  defaultTransferOpen = false,
  onTransferOpenChange,
  onTransfer,
  readOnly,
  level = 3,
  labels,
  onActionError,
  className,
  ref,
  ...rest
}: DangerZoneBlockProps) {
  const words = useWords("danger-zone-block", DANGER_ZONE_BLOCK_LABELS, labels);
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const [deleting, setDeleting] = useValue(deleteHeld, defaultDeleteOpen, onDeleteOpenChange);
  const [moving, setMoving] = useValue(transferHeld, defaultTransferOpen, onTransferOpenChange);
  const [typed, setTyped] = useState("");
  const [to, setTo] = useState("");
  const del = useAction(onDelete, { onError: onActionError, root });
  const move = useAction(onTransfer, { onError: onActionError, root });
  // a refusal belongs to one opening of its dialog
  const { reset: resetDelete } = del;
  useLayoutEffect(() => {
    if (deleting) resetDelete();
  }, [deleting, resetDelete]);
  const { reset } = move;
  useLayoutEffect(() => {
    if (moving) reset();
  }, [moving, reset]);
  const why = readOnly ? fill(words.onlyOwner, { owner: data.owner ?? "" }) : undefined;

  const visible = deleting && !readOnly;
  // The host can also dismiss the dialog or revoke permission without invoking openDelete.
  if (!visible && typed) setTyped("");
  const matches = typedOk(typed, data.slug);
  const held = data.exportRunning
    ? words.exportRunning
    : !matches
      ? fill(words.typeFirst, { slug: data.slug })
      : undefined;
  const openDelete = (open: boolean) => {
    if (del.busy) return;
    // a fresh confirm starts empty; closing keeps nothing typed
    if (!open) setTyped("");
    setDeleting(open);
  };
  const person = data.people?.find((p) => p.id === to);
  if (!onDelete && !onTransfer && !readOnly) return null;

  return (
    <section
      data-slot="danger-zone-block"
      {...rest}
      ref={root}
      data-mu-system
      data-region={region}
      data-readonly={readOnly || undefined}
      className={cn("mu-danger-zone-block", className)}
    >
      <SettingsGroup level={level} title={words.title}>
        {data.transferHint != null && onTransfer && (
          <SettingsRow
            title={words.transfer}
            hint={data.transferHint}
            disabled={readOnly}
            reason={why}
            control={
              <Key
                intent="raised"
                size={28}
                icon={<Icon icon={UserRoundCog} size={14} />}
                disabled={readOnly}
                reason={why}
                onClick={() => setMoving(true)}
              >
                {words.transferVerb}
              </Key>
            }
          />
        )}
        {(onDelete || readOnly) && (
          <SettingsRow
            title={words.deleteTitle}
            hint={data.deleteHint}
            disabled={readOnly}
            reason={why}
            control={
              <Key
                intent="danger"
                size={28}
                icon={<Icon icon={Trash2} size={14} />}
                disabled={readOnly}
                reason={why}
                onClick={() => openDelete(true)}
              >
                {words.deleteKey}
              </Key>
            }
          />
        )}
      </SettingsGroup>
      <AlertDialog
        open={visible}
        onOpenChange={openDelete}
        intent="danger"
        title={fill(words.deleteQ, { workspace: data.workspace })}
        description={data.confirm}
        error={deleteError ?? (del.failed ? words.deleteRefused : undefined)}
        verb={{
          label: words.deleteVerb,
          busy: del.busy,
          busyLabel: words.deleting,
          disabled: !!held,
          reason: held,
          onClick: () => {
            if (!visible || held || del.busy) return;
            void del.run().then((ok) => {
              if (ok) openDelete(false);
            });
          },
        }}
      >
        <Field
          size={36}
          label={fill(words.typeLabel, { slug: data.slug })}
          value={typed}
          onChange={(e) => setTyped(e.currentTarget.value)}
          valid={matches || undefined}
          autoComplete="off"
          autoCapitalize="off"
          spellCheck={false}
          disabled={del.busy}
        />
      </AlertDialog>
      {data.people && (
        <Dialog
          open={moving && !readOnly}
          onOpenChange={(o) => !move.busy && setMoving(o)}
          size="md"
          title={words.transferTitle}
          description={words.transferLine}
          error={move.failed ? words.transferRefused : undefined}
          verb={{
            label: person
              ? fill(words.transferTo, { name: person.label.split(" · ")[0] ?? person.label })
              : words.transferVerb,
            busy: move.busy,
            busyLabel: words.transferring,
            disabled: !person,
            reason: person ? undefined : words.pickOwner,
            onClick: () => {
              if (!person || move.busy) return;
              void move.run(person.id).then((ok) => {
                if (ok) setMoving(false);
              });
            },
          }}
        >
          <Select
            size={36}
            label={words.newOwner}
            placeholder={words.ownerPlaceholder}
            items={Object.fromEntries(data.people.map((p) => [p.id, p.label]))}
            value={to || null}
            onValueChange={(v) => v && setTo(v)}
          >
            {data.people.map((p) => (
              <SelectItem key={p.id} value={p.id}>
                {p.label}
              </SelectItem>
            ))}
          </Select>
        </Dialog>
      )}
    </section>
  );
}
