"use client";
// @mu-release 1.0.0

/* ══ An agent's threads ══════════════════════════════════════
   Every chat you have with one agent, for a side panel or a page: the open ones as links, the newest first, then the
   archived and the deleted ones, folded, each with Bring back. A row's menu is the list's own (ChatMenu). */

import "../../core/tokens.css";
import "./sidebar-block.css";
import { createElement, type ReactElement, type ReactNode, useId, useState } from "react";
import { AreaMenu } from "../../core/area-menu";
import { Badge } from "../../core/badge/Badge";
import { Icon } from "../../core/icon/Icon";
import { Archive, MessageSquareText, Plus, Trash2 } from "../../core/icon/icons";
import { Key } from "../../core/key/Key";
import { fill, useWords } from "../../core/language";
import { Menu } from "../../core/menu/Menu";
import { Row } from "../../core/row/Row";
import { SectionHead } from "../../core/section-head/SectionHead";
import { type MenuChat, MoreKey, type SidebarChatActs, useChatMenu } from "./ChatMenu";
import { SIDEBAR_BLOCK_LABELS, type SidebarBlockLabels } from "./SidebarBlock";

/** One chat with the agent. */
export type SidebarThread = {
  id: string;
  title: string;
  /** Its last word, one line. */
  last?: ReactNode;
  /** When, in the reader's words. */
  when?: ReactNode;
  unread?: number;
  href?: string;
  /** Put away or deleted: under its own fold, with Bring back. */
  gone?: "archived" | "deleted";
  /** A deleted one: the day it goes for good, in the reader's words ("14 January"). */
  until?: string;
};
export type ChatThreadsProps = {
  threads: readonly SidebarThread[];
  /** The agent's name. */
  name: string;
  /** The open chat's id. */
  current?: string;
  /** What can be done to a chat; `restore` is Bring back. */
  acts?: SidebarChatActs;
  /** A thread pressed, where it has no `href`. */
  onOpen?: (thread: SidebarThread) => unknown;
  /** Another chat with this agent; left out, no key. */
  onNew?: () => unknown;
  labels?: SidebarBlockLabels;
  onActionError?: (error: unknown) => unknown;
};

export function ChatThreads({ threads, name, current, acts, onOpen, onNew, labels, onActionError }: ChatThreadsProps) {
  const words = useWords("sidebar-block", SIDEBAR_BLOCK_LABELS, labels);
  const id = useId();
  const [open, setOpen] = useState<readonly string[]>([]);
  const { rows, dialog, back } = useChatMenu(acts, words, onActionError);
  const find = (el: Element) => {
    const at = el.closest("[data-chat]")?.getAttribute("data-chat");
    const t = threads.find((x) => x.id === at);
    return t && { id: t.id, title: t.title, unread: !!t.unread, gone: t.gone };
  };
  const line = (t: SidebarThread) => (
    <li key={t.id} data-chat={t.id} className="mu-sidebar-block-thread">
      <Row
        size={36}
        lead={<Icon icon={t.gone === "deleted" ? Trash2 : t.gone ? Archive : MessageSquareText} size={16} />}
        selected={t.id === current}
        aria-current={t.id === current ? "page" : undefined}
        {...(!t.gone && {
          render: t.href != null ? createElement("a", { href: t.href }) : undefined,
          onClick: onOpen && (() => onOpen(t)),
        })}
        description={t.until ? fill(words.until, { date: t.until }) : t.last}
        trail={
          t.gone ? (
            acts?.restore && (
              <Key intent="ghost" size={24} onClick={() => back(t.id)}>
                {words.restore}
              </Key>
            )
          ) : (
            <span className="mu-sidebar-block-thread-end">
              {!!t.unread && <Badge count={t.unread} label={fill(words.unread, { n: t.unread })} />}
              {t.when}
            </span>
          )
        }
      >
        <span dir="auto">{t.title}</span>
      </Row>
      {acts && !t.gone && (
        <span className="mu-sidebar-block-more">
          <MoreKey label={fill(words.more, { name: t.title })} />
        </span>
      )}
    </li>
  );
  const put = (gone: "archived" | "deleted") => {
    const list = threads.filter((t) => t.gone === gone);
    const is = open.includes(gone);
    return (
      list.length > 0 && (
        <section key={gone}>
          <SectionHead
            name={words[gone]}
            count={list.length}
            open={is}
            onOpenChange={(o) => setOpen(o ? [...open, gone] : open.filter((x) => x !== gone))}
            controls={`${id}-${gone}`}
            level={3}
          />
          <ul id={`${id}-${gone}`} className="mu-sidebar-block-rows" hidden={!is}>
            {list.map(line)}
          </ul>
        </section>
      )
    );
  };
  return (
    <>
      <AreaMenu
        rows="[data-chat]"
        menu={(el) => rows(find(el))}
        trigger={
          <div data-slot="chat-threads" data-mu-system="" className="mu-sidebar-block-threads">
            <ul className="mu-sidebar-block-rows" aria-label={fill(words.threadsOf, { name })}>
              {threads.filter((t) => !t.gone).map(line)}
            </ul>
            {onNew && (
              <Key intent="ghost" size={32} icon={<Icon icon={Plus} size={14} />} onClick={() => void onNew()}>
                {fill(words.newWith, { name })}
              </Key>
            )}
            {put("archived")}
            {put("deleted")}
          </div>
        }
      />
      {dialog}
    </>
  );
}

/** The open chat's menu on a key of its own (a phone's top row): your rows first, then what can be done to the chat. */
export function ChatOptions({
  trigger,
  chat,
  acts,
  children,
  labels,
  onActionError,
}: {
  trigger: ReactElement;
  chat: MenuChat;
  acts: SidebarChatActs;
  children?: ReactNode;
  labels?: SidebarBlockLabels;
  onActionError?: (error: unknown) => unknown;
}) {
  const words = useWords("sidebar-block", SIDEBAR_BLOCK_LABELS, labels);
  const { rows, dialog } = useChatMenu(acts, words, onActionError);
  return (
    <>
      <Menu trigger={trigger} align="end">
        {children}
        {rows(chat)}
      </Menu>
      {dialog}
    </>
  );
}
