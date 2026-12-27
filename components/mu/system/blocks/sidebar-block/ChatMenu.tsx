"use client";
// @mu-release 1.0.0

/* ══ A chat's own menu ═══════════════════════════════════════
   What you can do to a chat, the same rows wherever it is listed: the list, its agent's threads. One menu serves a
   whole list: it opens by second click, by press and hold, by Shift+F10, and from the three dots a row shows under a
   pointer or focus. A row of it stands only while your app answers it (`acts`). Archive and Delete happen at once and
   say so in a toast whose Undo brings the chat back, so neither asks first. */

import { type ReactElement, useState } from "react";
import { settle } from "../../core/action";
import { Icon } from "../../core/icon/Icon";
import {
  Bot as Agent,
  AppWindow,
  Archive,
  ArchiveRestore,
  ArrowDown,
  ArrowUp,
  Ellipsis,
  FolderInput,
  FolderPlus,
  Link,
  Mail,
  MailOpen,
  PenLine,
  Pin,
  PinOff,
  Plus,
  Share,
  Trash2,
} from "../../core/icon/icons";
import { Key } from "../../core/key/Key";
import { fill } from "../../core/language";
import { Menu, MenuGroup, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSeparator, MenuSub } from "../../core/menu/Menu";
import { toast } from "../../core/toast/Toast";
import { AgentFace, type AgentFaceSlot, type AgentTint } from "../../entity-row/AgentFace";
import { NameDialog, type Naming, refusal } from "./FolderMenu";
import type { SidebarBlockLabels } from "./SidebarBlock";

/** What can be done to a chat, each by its id; one left out has no row in the menu. */
export type SidebarChatActs = {
  /** Opened in a tab of its own. */
  tab?: (id: string) => unknown;
  /** Kept in the Pinned section, or taken out of it. */
  pin?: (id: string, on: boolean) => unknown;
  unread?: (id: string, on: boolean) => unknown;
  rename?: (id: string, name: string) => unknown;
  /** Copy link: the address you give back goes to the clipboard, and a toast says so. */
  link?: (id: string) => string;
  /** Share was asked for this chat: open a dialog of your own. The menu has closed and focus is back on the chat's row,
   *  so a dialog that gives focus back gives it to the row. */
  share?: (id: string) => unknown;
  /** Moved to a folder, by Move to in the menu or a row carried by hand: `ids` are that folder's chats in their new
   *  order, this one among them. In the list alone (SidebarBlock). */
  move?: (id: string, folder: string, ids: string[]) => unknown;
  /** To its agent's own page. */
  agent?: (id: string) => unknown;
  archive?: (id: string) => unknown;
  /** Deleted, and kept by you for a while: `restore` brings it back. */
  remove?: (id: string) => unknown;
  /** Back from the archive or the deleted ones: Undo in the toast, and Bring back in the threads. */
  restore?: (id: string) => unknown;
};
/** An agent a new chat can start with. */
export type SidebarAgent = { id: string; name: string; bot?: AgentTint };
/** The chat a menu stands on. */
export type MenuChat = {
  id: string;
  title: string;
  /** Pinned or not; left out, it can't be (a thread under its agent). */
  pinned?: boolean;
  unread?: boolean;
  gone?: "archived" | "deleted";
  /** Where it stands in the list, for Move to: its folder, every folder, and a step up or down (left out: it can't). */
  place?: {
    folder: string;
    folders: readonly { id: string; name: string }[];
    to: (folder: string) => unknown;
    up?: () => unknown;
    down?: () => unknown;
    /** A new folder by its name: gives back its id. */
    make?: (name: string) => unknown;
  };
};
type Words = Required<SidebarBlockLabels>;
const g = (icon: typeof Pin) => <Icon icon={icon} size={16} />;

/** The menu's rows for a chat, and the dialog that names one: draw `dialog` once, beside the list. */
export function useChatMenu(
  acts: SidebarChatActs | undefined,
  words: Words,
  onActionError?: (error: unknown) => unknown,
) {
  const [naming, setNaming] = useState<Naming | null>(null);
  const run = (fn: () => unknown, done = () => {}) => settle(fn, done, refusal(words, onActionError));
  const leave = (chat: MenuChat, how: "archive" | "remove") => {
    const { restore } = acts ?? {};
    run(
      () => acts?.[how]?.(chat.id),
      () =>
        toast.add({
          id: `chat-${chat.id}`,
          title: fill(how === "archive" ? words.archivedNow : words.removedNow, { name: chat.title }),
          action: restore && { label: words.undo, undo: true, onClick: () => restore(chat.id) },
        }),
    );
  };
  const copy = (id: string) =>
    run(
      () => navigator.clipboard.writeText(acts?.link?.(id) ?? ""),
      () => toast.add({ id: "chat-link", title: words.linkCopied }),
    );
  // where a chat goes: one step in its own folder, another folder, or a new one
  const places = (chat: MenuChat) => {
    const at = chat.place;
    if (!at) return null;
    return (
      <MenuSub icon={g(FolderInput)} label={words.moveTo}>
        <MenuRadioGroup value={at.folder} onValueChange={(to) => at.to(String(to))}>
          {at.folders.map((f) => (
            <MenuRadioItem key={f.id} value={f.id} closeOnClick>
              {f.name}
            </MenuRadioItem>
          ))}
        </MenuRadioGroup>
        <MenuSeparator />
        <MenuItem icon={g(ArrowUp)} disabled={!at.up} onClick={at.up}>
          {words.moveUp}
        </MenuItem>
        <MenuItem icon={g(ArrowDown)} disabled={!at.down} onClick={at.down}>
          {words.moveDown}
        </MenuItem>
        {at.make && (
          <MenuItem
            icon={g(FolderPlus)}
            onClick={() =>
              setNaming({
                title: words.newFolder,
                was: "",
                save: async (name) => {
                  const id = await at.make?.(name);
                  if (typeof id === "string") await acts?.move?.(chat.id, id, [chat.id]);
                },
              })
            }
          >
            {words.newFolder}
          </MenuItem>
        )}
      </MenuSub>
    );
  };
  const rows = (chat: MenuChat | undefined) => {
    if (!acts || !chat) return null;
    const { tab, pin, unread, rename, link, share, agent, archive, remove, restore } = acts;
    if (chat.gone)
      return (
        restore && (
          <MenuItem icon={g(ArchiveRestore)} onClick={() => run(() => restore(chat.id))}>
            {words.restore}
          </MenuItem>
        )
      );
    return (
      <>
        {tab && (
          <MenuItem icon={g(AppWindow)} onClick={() => run(() => tab(chat.id))}>
            {words.openTab}
          </MenuItem>
        )}
        {pin && chat.pinned !== undefined && (
          <MenuItem icon={g(chat.pinned ? PinOff : Pin)} onClick={() => run(() => pin(chat.id, !chat.pinned))}>
            {chat.pinned ? words.unpin : words.pin}
          </MenuItem>
        )}
        {unread && (
          <MenuItem icon={g(chat.unread ? MailOpen : Mail)} onClick={() => run(() => unread(chat.id, !chat.unread))}>
            {chat.unread ? words.markRead : words.markUnread}
          </MenuItem>
        )}
        {rename && (
          <MenuItem
            icon={g(PenLine)}
            onClick={() =>
              setNaming({ title: words.nameTitle, was: chat.title, save: (name) => rename(chat.id, name) })
            }
          >
            {words.rename}
          </MenuItem>
        )}
        {places(chat)}
        {link && (
          <MenuItem icon={g(Link)} onClick={() => copy(chat.id)}>
            {words.copyLink}
          </MenuItem>
        )}
        {share && (
          <MenuItem
            icon={g(Share)}
            onClick={() => {
              // an older word about the link leaves, so nothing lies over your dialog
              toast.close("chat-link");
              run(() => share(chat.id));
            }}
          >
            {words.share}
          </MenuItem>
        )}
        {agent && (
          <MenuItem icon={g(Agent)} data-goes="agent-screen" onClick={() => run(() => agent(chat.id))}>
            {words.agentPage}
          </MenuItem>
        )}
        {(archive || remove) && <MenuSeparator />}
        {archive && (
          <MenuItem icon={g(Archive)} onClick={() => leave(chat, "archive")}>
            {words.archive}
          </MenuItem>
        )}
        {remove && (
          <MenuItem icon={g(Trash2)} danger onClick={() => leave(chat, "remove")}>
            {words.remove}
          </MenuItem>
        )}
      </>
    );
  };
  const dialog = (
    <NameDialog naming={naming} onClose={() => setNaming(null)} words={words} onActionError={onActionError} />
  );
  const back = (id: string) => run(() => acts?.restore?.(id));
  return { rows, dialog, back, setNaming };
}

/** The three dots of a row: the list's own menu, opened under them. */
export const MoreKey = ({ label }: { label: string }) => (
  <Key
    intent="ghost"
    size={24}
    icon={<Icon icon={Ellipsis} size={14} />}
    label={label}
    aria-haspopup="menu"
    onClick={(e) => {
      const at = e.currentTarget.getBoundingClientRect();
      e.currentTarget.dispatchEvent(
        new MouseEvent("contextmenu", { bubbles: true, cancelable: true, clientX: at.left, clientY: at.bottom + 4 }),
      );
    }}
  />
);

/** The agents a new chat can start with, on the key that starts one. */
export const AgentMenu = ({
  trigger,
  agents,
  face = AgentFace,
  label,
  onPick,
  make,
}: {
  trigger: ReactElement;
  agents: readonly SidebarAgent[];
  /** Their faces drawn your way, at 16. Left out, the flat one. */
  face?: AgentFaceSlot;
  label: string;
  onPick: (agent: string) => void;
  /** An agent not made yet: the row that stands at the foot, in sight however long the list. */
  make?: { label: string; onPick: () => void };
}) => (
  <Menu trigger={trigger} pick className="mu-sidebar-block-menu">
    <MenuGroup label={label}>
      {agents.map((a) => (
        <MenuItem
          key={a.id}
          icon={face({ size: 16, tint: a.bot, initial: [...a.name][0] })}
          onClick={() => onPick(a.id)}
        >
          {a.name}
        </MenuItem>
      ))}
    </MenuGroup>
    {make && (
      <div className="mu-sidebar-block-menu-foot">
        <MenuItem icon={<Icon icon={Plus} size={14} />} onClick={make.onPick}>
          {make.label}
        </MenuItem>
      </div>
    )}
  </Menu>
);
