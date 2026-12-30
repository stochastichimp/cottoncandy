"use client";
// @mu-release 1.0.0

/* ══ Your folders ════════════════════════════════════════════
   A folder's own menu on its head (rename, up, down, delete) and the one dialog that names a chat or a folder. A folder
   deleted goes at once: its chats move to the first one left, and the toast says so with Undo. */

import { useState } from "react";
import { settle } from "../../core/action";
import { Dialog } from "../../core/dialog/Dialog";
import { Field } from "../../core/field/Field";
import { Icon } from "../../core/icon/Icon";
import { ArrowDown, ArrowUp, Ellipsis, PenLine, Trash2 } from "../../core/icon/icons";
import { Key } from "../../core/key/Key";
import { fill } from "../../core/language";
import { Menu, MenuItem, MenuSeparator } from "../../core/menu/Menu";
import { toast } from "../../core/toast/Toast";
import type { SidebarBlockLabels, SidebarFolder } from "./SidebarBlock";

type Words = Required<SidebarBlockLabels>;

/** What can be done to the folders; one left out has no row in the menu. */
export type SidebarFolderActs = {
  /** A new folder by its name: give back its id. */
  make?: (name: string) => unknown;
  rename?: (id: string, name: string) => unknown;
  /** The folders in their new order, by id. */
  order?: (ids: string[]) => unknown;
  /** Deleted: put its chats in the first folder left. */
  remove?: (id: string) => unknown;
  /** Undo: the folder back, with its chats. */
  restore?: (id: string) => unknown;
};

/** What is being named: `was` is its name now (empty for something new), `save` gets the new one. */
export type Naming = { title: string; was: string; save: (name: string) => unknown };

/** A refusal said in a toast, and handed to the host. */
export const refusal = (words: Words, onActionError?: (error: unknown) => unknown) => (error: unknown) => {
  toast.add({ title: words.refused, tone: "fail" });
  onActionError?.(error);
};

/** The dialog that names a chat or a folder; key it by what it names. */
export function NameDialog({
  naming,
  onClose,
  words,
  onActionError,
}: {
  naming: Naming | null;
  onClose: () => void;
  words: Words;
  onActionError?: (error: unknown) => unknown;
}) {
  const [typed, setTyped] = useState<{ of: Naming; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  // the words typed belong to what is being named: another thing to name starts from its own name
  const name = naming && typed?.of === naming ? typed.name : (naming?.was ?? typed?.name ?? "");
  const save = () => {
    const to = name.trim();
    if (!naming || !to || busy) return;
    setBusy(true);
    settle(
      () => naming.save(to),
      () => {
        setBusy(false);
        onClose();
      },
      (e) => {
        setBusy(false);
        refusal(words, onActionError)(e);
      },
    );
  };
  return (
    <Dialog
      open={!!naming}
      onOpenChange={(o) => !o && onClose()}
      title={naming?.title ?? words.nameTitle}
      verb={{ label: words.save, onClick: save, busy, disabled: !name.trim() }}
    >
      <Field
        label={words.nameField}
        value={name}
        readOnly={busy}
        onChange={(e) => naming && setTyped({ of: naming, name: e.target.value })}
        autoComplete="off"
      />
    </Dialog>
  );
}

/** The three dots on a folder's head. */
export function FolderMenu({
  folder,
  folders,
  acts,
  words,
  onName,
  onActionError,
}: {
  folder: SidebarFolder;
  /** Every folder, in order. */
  folders: readonly SidebarFolder[];
  acts: SidebarFolderActs;
  words: Words;
  onName: (naming: Naming) => void;
  onActionError?: (error: unknown) => unknown;
}) {
  const { rename, order, remove, restore } = acts;
  const ids = folders.map((f) => f.id);
  const at = ids.indexOf(folder.id);
  const run = (fn: () => unknown, done = () => {}) => settle(fn, done, refusal(words, onActionError));
  const to = (by: 1 | -1) => () => {
    const next = ids.filter((id) => id !== folder.id);
    next.splice(at + by, 0, folder.id);
    run(() => order?.(next));
  };
  const heir = folders.find((f) => f.id !== folder.id);
  return (
    <Menu
      align="end"
      trigger={
        <Key
          intent="ghost"
          size={24}
          className="mu-sidebar-block-folder-more"
          icon={<Icon icon={Ellipsis} size={14} />}
          label={words.more.replace("{name}", () => folder.name)}
        />
      }
    >
      {rename && (
        <MenuItem
          icon={<Icon icon={PenLine} size={16} />}
          onClick={() =>
            onName({ title: words.folderTitle, was: folder.name, save: (name) => rename(folder.id, name) })
          }
        >
          {words.rename}
        </MenuItem>
      )}
      {order && ids.length > 1 && (
        <>
          <MenuItem icon={<Icon icon={ArrowUp} size={16} />} disabled={at === 0} onClick={to(-1)}>
            {words.moveUp}
          </MenuItem>
          <MenuItem icon={<Icon icon={ArrowDown} size={16} />} disabled={at === ids.length - 1} onClick={to(1)}>
            {words.moveDown}
          </MenuItem>
        </>
      )}
      {remove && heir && (
        <>
          <MenuSeparator />
          <MenuItem
            icon={<Icon icon={Trash2} size={16} />}
            danger
            onClick={() =>
              run(
                () => remove(folder.id),
                () =>
                  toast.add({
                    id: `folder-${folder.id}`,
                    title: fill(folder.chats.length ? words.folderGone : words.removedNow, {
                      name: folder.name,
                      to: heir.name,
                    }),
                    action: restore && { label: words.undo, undo: true, onClick: () => restore(folder.id) },
                  }),
              )
            }
          >
            {words.remove}
          </MenuItem>
        </>
      )}
    </Menu>
  );
}
