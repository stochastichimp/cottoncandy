"use client";
// @mu-release 1.0.0

/* ══ What the list shows, and in which order ════════════════
   One key beside New chat opens one menu: every chat, or only the unread, the working or the ones waiting on you; then
   your own order, your turn first, the newest first or the unread first. With `make`, New folder stands at its foot. While it shows
   fewer than every chat a chip under the search says which, and lets them all back. */

import type { ReactNode } from "react";
import { Icon } from "../../core/icon/Icon";
import { FolderPlus, ListFilter } from "../../core/icon/icons";
import { Key } from "../../core/key/Key";
import { Menu, MenuGroup, MenuItem, MenuRadioGroup, MenuRadioItem, MenuSeparator } from "../../core/menu/Menu";
import type { SidebarBlockLabels, SidebarChat } from "./SidebarBlock";

/** Which chats, and their order in each folder: yours, your turn first, the newest first (`at`), or the unread first. */
export type SidebarView = {
  show: "all" | "unread" | "working" | "asking";
  order: "own" | "asking" | "newest" | "unread";
};
export const SIDEBAR_VIEW: SidebarView = { show: "all", order: "own" };

const isUnread = (c: SidebarChat) => !!c.unread || !!c.threads?.some((t) => t.unread);
const SHOWS: Record<SidebarView["show"], (c: SidebarChat) => boolean> = {
  all: () => true,
  unread: isUnread,
  working: (c) => c.state === "running" || c.state === "working",
  asking: (c) => c.state === "asking",
};

/** The chats a view shows, in its order: those alike keep the order they came in. */
export function chatsIn(chats: readonly SidebarChat[], { show, order }: SidebarView): readonly SidebarChat[] {
  const kept = show === "all" ? chats : chats.filter(SHOWS[show]);
  if (order === "own") return kept;
  const by = order === "newest" ? (c: SidebarChat) => c.at ?? 0 : SHOWS[order];
  return [...kept].sort((a, b) => +by(b) - +by(a));
}

/** The words of one view. */
export const viewWords = (words: Required<SidebarBlockLabels>) => ({
  show: { all: words.showEvery, unread: words.showUnread, working: words.showWorking, asking: words.showAsking },
  order: { own: words.orderOwn, asking: words.orderAsking, newest: words.orderNewest, unread: words.orderUnread },
});

export function ListView({
  view,
  onChange,
  words,
  phone,
  make,
}: {
  view: SidebarView;
  onChange: (view: SidebarView) => void;
  words: Required<SidebarBlockLabels>;
  phone?: boolean;
  /** New folder at the menu's foot. */
  make?: () => void;
}) {
  const say = viewWords(words);
  const rows = <T extends string>(of: Record<T, string>) =>
    (Object.keys(of) as T[]).map((id) => (
      <MenuRadioItem key={id} value={id}>
        {of[id]}
      </MenuRadioItem>
    ));
  // on a phone the two sets say what they are by themselves, so New folder is in view under them
  const named = (label: string, set: ReactNode) => (phone ? set : <MenuGroup label={label}>{set}</MenuGroup>);
  return (
    <Menu
      align="end"
      trigger={<Key intent="ghost" size={32} icon={<Icon icon={ListFilter} size={16} />} label={words.view} />}
    >
      {named(
        words.filters,
        <MenuRadioGroup
          aria-label={words.filters}
          value={view.show}
          onValueChange={(show) => onChange({ ...view, show: show as SidebarView["show"] })}
        >
          {rows(say.show)}
        </MenuRadioGroup>,
      )}
      <MenuSeparator />
      {named(
        words.order,
        <MenuRadioGroup
          aria-label={words.order}
          value={view.order}
          onValueChange={(order) => onChange({ ...view, order: order as SidebarView["order"] })}
        >
          {rows(say.order)}
        </MenuRadioGroup>,
      )}
      {make && (
        <>
          <MenuSeparator />
          <MenuItem icon={<Icon icon={FolderPlus} size={16} />} onClick={make}>
            {words.newFolder}
          </MenuItem>
        </>
      )}
    </Menu>
  );
}
