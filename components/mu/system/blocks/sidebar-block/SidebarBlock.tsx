"use client";
// @mu-release 1.0.0

/* ══ Sidebar ═════════════════════════════════════════════
   The app's list of chats, in the frame's list column (320 by default;
   the frame's `resize` lets a person pull it 128 to 400, and under 110 it
   folds). Its head: the search (32) and the raised 32 New chat key on one
   line, 8 apart, 8 in; then the quick filters as core chips (Your turn in
   amber, Unread, each with its count), 6 apart, over a hairline; on, a
   chip takes the on wash and hairline with no tick, so it keeps its width
   and its neighbours never move. Then the
   list: the pinned agents as a Pinned section of ordinary rows (a 12 pin
   before its name), the list's own head (Folders and a New folder key,
   with `onNewFolder`), and each folder under a core section head that
   folds, its agents as entity rows (the face and its mark, the name, a
   state tag, the last word or what it is doing, the time, unread), the
   open chat on the selected wash, its threads under it.

   Calm, one look: the list, the resize, the folded strip and the head.
   Folded (`folded`, the frame tells it
   under 110), it is an 88 strip: the New chat key, then each agent's 32
   face in a 40 key (once, though it is pinned and in a folder too), its
   name the key's tip, its mark kept, the open one washed (aria-current);
   a reader hears its name, its state and what is unread. On a phone (`form="phone"`) the list fills the screen and no
   row holds the selected wash: a press opens the chat.
   The region moves only the list: `loading` stands seven bone rows (a 36
   face, two lines), `empty` says no chats yet with New chat, a search or
   a filter that matches nothing says so with a key that shows them all,
   and a failed load (`loadFailed`) says so with Retry; running, asking and failed are
   each agent's own, in its row. System words never cut; a folder's and an
   agent's name and a last word may, whole in their names. Its heads sit
   at the `level` it is given (2): Pinned and Folders at it, each folder
   under Folders one deeper.

   Each face is the entity row's flat one; `face` puts yours in its place
   everywhere the list draws one: the rows, the strip, New chat's menu.

   Parts: core-key, core-icon, core-skeleton,
   core-section-head, core-chip, entity-row, search-field, empty-view. */

import "../../core/tokens.css";
import "./sidebar-block.css";
import { type ComponentProps, type ReactElement, type ReactNode, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { settle, useAction } from "../../core/action";
import { AreaMenu } from "../../core/area-menu";
import { Chip } from "../../core/chip/Chip";
import { useLast, useValue } from "../../core/float";
import { foldText } from "../../core/format";
import { Icon } from "../../core/icon/Icon";
import { CloudOff, FolderGit2, FolderPlus, MessagesSquare, Pin, Plus, SearchX } from "../../core/icon/icons";
import { focusBy } from "../../core/input";
import { Key } from "../../core/key/Key";
import { fill, useWords } from "../../core/language";
import { ScrollArea } from "../../core/scroll-area/ScrollArea";
import { SectionHead } from "../../core/section-head/SectionHead";
import { Bone, Skeleton } from "../../core/skeleton/Skeleton";
import type { Region } from "../../core/states";
import { EmptyView } from "../../empty-view/EmptyView";
import { AgentFace, type AgentFaceSlot, type AgentTint } from "../../entity-row/AgentFace";
import { useRowCarry } from "../../entity-row/carry";
import { EntityRow, type EntityState, type EntityThread } from "../../entity-row/EntityRow";
import { SearchField } from "../../search-field/SearchField";
import { AgentMenu, type MenuChat, MoreKey, type SidebarAgent, type SidebarChatActs, useChatMenu } from "./ChatMenu";
import { FolderMenu, type SidebarFolderActs } from "./FolderMenu";
import { chatsIn, ListView, SIDEBAR_VIEW, type SidebarView, viewWords } from "./ListView";

/** Where the list is: the six words every block shares (core/states.ts Region). Only `loading` and `empty` draw. */
export type SidebarBlockRegion = Region;

/** One of an agent's threads under its row: a link, by `href` or your router's `render`. */
export type SidebarChatThread = Pick<EntityThread, "id" | "title" | "when" | "unread" | "glyph" | "href" | "render">;
/** One agent's chat in the list: its row. */
export type SidebarChat = {
  id: string;
  /** The agent's name (user data: it may cut). */
  name: string;
  initial?: string;
  /** Its face's colour, one of eight. */
  bot?: AgentTint;
  /** Working, asking you or failed: the face's mark. */
  state?: EntityState;
  /** A word after the name in that state's tone ("Approve", "Failed"). */
  tag?: string;
  /** Its last word, in ink-3. */
  last?: ReactNode;
  /** While it works: what it is doing now, in place of its last word. */
  doing?: ReactNode;
  /** How far ("31 of 43"). */
  progress?: ReactNode;
  /** When, in the reader's words ("14:31", "2m"). */
  when?: ReactNode;
  /** When, as a time in milliseconds: "Newest first" goes by it (`view`). */
  at?: number;
  unread?: number;
  /** Where its chat is: the row is a link there (or your `renderLink`). */
  href?: string;
  /** What the chat itself is called, where that is not the agent's name: its menu names and renames it. */
  title?: string;
  /** Its threads, under its row. */
  threads?: readonly SidebarChatThread[];
  /** The agent's own id, where the row opens a chat with another id (one of its threads). */
  agent?: string;
};

/** A folder of chats: made by hand, or a project's (`project`, its glyph). */
export type SidebarFolder = { id: string; name: string; project?: boolean; chats: readonly SidebarChat[] };

/** One quick filter over the list (Your turn, Unread): a core chip that presses on and off. */
export type SidebarFilter = {
  id: string;
  label: string;
  count?: number;
  /** `ask`: the amber dot of a turn that is yours, said as `toneLabel`. */
  tone?: "ask";
  toneLabel?: string;
};

/** Its words. A pack gives them as "sidebar-block". */
export type SidebarBlockLabels = {
  list?: string;
  search?: string;
  newChat?: string;
  filters?: string;
  pinned?: string;
  folders?: string;
  newFolder?: string;
  empty?: string;
  emptyHint?: string;
  /** A search or a filter that matches nothing, its hint, and the key that shows every chat again. */
  noMatch?: string;
  noMatchHint?: string;
  showAll?: string;
  /** A face's state and what is unread, in a folded strip key's name ("{n}" is the count). */
  running?: string;
  asking?: string;
  stopped?: string;
  unread?: string;
  loading?: string;
  /** What is said once the list has loaded. */
  loaded?: string;
  failed?: string;
  retry?: string;
  refused?: string;
  /** A chat's own menu (`acts`): its rows, the three dots' name, the naming dialog, and what the toasts say. */
  more?: string;
  openTab?: string;
  pin?: string;
  unpin?: string;
  markUnread?: string;
  markRead?: string;
  rename?: string;
  agentPage?: string;
  archive?: string;
  remove?: string;
  restore?: string;
  nameTitle?: string;
  nameField?: string;
  save?: string;
  archivedNow?: string;
  removedNow?: string;
  undo?: string;
  /** New chat's list of agents. */
  pickAgent?: string;
  newAgent?: string;
  /** An agent's threads (ChatThreads). */
  threadsOf?: string;
  newWith?: string;
  archived?: string;
  deleted?: string;
  /** {date} is the day a deleted chat goes for good. */
  until?: string;
  /** The key beside New chat (`view`), its rows, and what a chat's menu does with its address and its place. */
  view?: string;
  showEvery?: string;
  showUnread?: string;
  showWorking?: string;
  showAsking?: string;
  order?: string;
  orderOwn?: string;
  orderAsking?: string;
  orderNewest?: string;
  orderUnread?: string;
  copyLink?: string;
  linkCopied?: string;
  share?: string;
  moveTo?: string;
  moveUp?: string;
  moveDown?: string;
  /** Said once a chat has moved. */
  moved?: string;
  folderTitle?: string;
  /** A folder deleted with chats in it: {to} is where they went. */
  folderGone?: string;
};

/** Its English, and the language pack's keys for "sidebar-block". */
export const SIDEBAR_BLOCK_LABELS: Required<SidebarBlockLabels> = {
  list: "Chats",
  search: "Search",
  newChat: "New chat",
  filters: "Show only",
  pinned: "Pinned",
  folders: "Folders",
  newFolder: "New folder",
  empty: "No chats yet",
  emptyHint: "Pick an agent and say what you need.",
  noMatch: "No chats match",
  noMatchHint: "Try other words, or turn a filter off.",
  showAll: "Show all chats",
  running: "working",
  asking: "your turn",
  stopped: "failed",
  unread: "{n} unread",
  loading: "Loading your chats",
  loaded: "Your chats loaded",
  failed: "Your chats didn't load",
  retry: "Retry",
  refused: "That didn't work. Nothing changed.",
  more: "Options for {name}",
  openTab: "Open in a new tab",
  pin: "Pin",
  unpin: "Unpin",
  markUnread: "Mark as unread",
  markRead: "Mark as read",
  rename: "Rename",
  agentPage: "Open the agent's page",
  archive: "Archive",
  remove: "Delete",
  restore: "Bring back",
  nameTitle: "Rename this chat",
  nameField: "Name",
  save: "Save",
  archivedNow: "“{name}” is archived",
  removedNow: "“{name}” is deleted",
  undo: "Undo",
  pickAgent: "Start a chat with",
  newAgent: "New agent",
  threadsOf: "Chats with {name}",
  newWith: "New chat with {name}",
  archived: "Archived",
  deleted: "Deleted",
  until: "Kept until {date}",
  view: "Filter and sort",
  showEvery: "All chats",
  showUnread: "Unread",
  showWorking: "Working",
  showAsking: "Your turn",
  order: "Order",
  orderOwn: "Your order",
  orderAsking: "Your turn first",
  orderNewest: "Newest first",
  orderUnread: "Unread first",
  copyLink: "Copy link",
  linkCopied: "Link copied",
  share: "Share",
  moveTo: "Move to",
  moveUp: "Move up",
  moveDown: "Move down",
  moved: "{name} moved to {to}",
  folderTitle: "Rename this folder",
  folderGone: "“{name}” is deleted. Its chats are in {to}.",
};

export type SidebarBlockProps = Omit<ComponentProps<"nav">, "children"> & {
  /** The folders, in order, each with its chats. */
  folders: readonly SidebarFolder[];
  /** Where the list is; `done` by default. */
  region?: SidebarBlockRegion;
  /** The list didn't load: the empty view says so, with Retry. */
  loadFailed?: boolean;
  onRetry?: () => unknown;
  /** A desk's list, or a phone's (it fills the screen; no row holds the selected wash). */
  form?: "desk" | "phone";
  /** Folded to the 88 strip of faces (the frame's sidebar slot tells it). */
  folded?: boolean;
  /** The open chat's id, held by you or by the list. */
  current?: string;
  defaultCurrent?: string;
  onCurrentChange?: (id: string) => void;
  /** A chat opened (its link pressed), through the core's action. */
  onOpen?: (chat: SidebarChat) => unknown;
  /** Your router's link for a chat (in place of `href`). */
  renderLink?: (chat: SidebarChat) => ReactElement;
  /** The search's words. Held by the list, it finds its own rows (a name, a last word, a thread); held by you (with
   *  onSearchChange), filter the folders you pass. */
  search?: string;
  defaultSearch?: string;
  onSearchChange?: (search: string) => void;
  /** The raised New chat key; left out, no key. With `agents` it asks which one first, and gives you its id. */
  onNew?: (agent?: string) => unknown;
  /** With `agents`: the last row of that menu, for an agent not made yet (agent-form-block). Left out, none. */
  onNewAgent?: () => unknown;
  /** The agents a new chat can start with: New chat opens their names. */
  agents?: readonly SidebarAgent[];
  /** The agents' faces drawn your way, in the rows, the folded strip and New chat's menu: handed each one's size,
   *  colour, initial and state (`(face) => <Bot {...face} />`). Left out, the flat one. */
  face?: AgentFaceSlot;
  /** What can be done to a chat: its menu, by second click, press and hold, or the three dots. A row with nothing to
   *  answer it is left out; left out whole, no menu. */
  acts?: SidebarChatActs;
  /** The quick filters under the search; left out, no row. Filter the folders you pass by the ones on. */
  filters?: readonly SidebarFilter[];
  /** The ids of the filters on, held by you or by the list. */
  on?: readonly string[];
  defaultOn?: readonly string[];
  onOnChange?: (ids: readonly string[]) => void;
  /** Which chats show (every one, unread, working, your turn) and in which order (yours, your turn, newest, unread first): a key
   *  beside New chat, and the list finds and orders its own. Hold it with `onViewChange`; `view` alone is worn with no
   *  key. */
  view?: SidebarView;
  defaultView?: SidebarView;
  onViewChange?: (view: SidebarView) => void;
  /** What can be done to a folder: its menu on its head, and New folder in the filter key's menu. */
  folderActs?: SidebarFolderActs;
  /** The ids of the folders closed, held by you or by the list. */
  closed?: readonly string[];
  defaultClosed?: readonly string[];
  onClosedChange?: (ids: readonly string[]) => void;
  /** The list's head with a New folder key; left out, no head. */
  onNewFolder?: () => unknown;
  /** The pinned agents: a Pinned section of ordinary rows over the folders. */
  pinned?: readonly SidebarChat[];
  /** Its heads' level: Pinned and Folders at it, each folder under Folders one deeper (the core section head goes to
   *  4). 2 by default. */
  level?: 2 | 3 | 4;
  labels?: SidebarBlockLabels;
  /** A refused open, new chat, new folder or retry is handed back here; never rethrown. */
  onActionError?: (error: unknown) => unknown;
};

const NONE: readonly string[] = [];
// the loading shape: seven rows, each its first line's width (the second is 16 wider)
const BONES = [
  ["a", 64],
  ["b", 52],
  ["c", 60],
  ["d", 48],
  ["e", 64],
  ["f", 56],
  ["g", 52],
] as const;
const markOf = (s?: EntityState) => (s === "working" ? "running" : s);

/** The app's list of chats. */
export function SidebarBlock({
  folders: given,
  region = "done",
  loadFailed,
  onRetry,
  form = "desk",
  folded,
  current,
  defaultCurrent = "",
  onCurrentChange,
  onOpen,
  renderLink,
  search,
  defaultSearch = "",
  onSearchChange,
  onNew,
  onNewAgent,
  agents,
  face = AgentFace,
  acts,
  filters,
  on,
  defaultOn = NONE,
  onOnChange,
  view,
  defaultView,
  onViewChange,
  folderActs,
  closed,
  defaultClosed = NONE,
  onClosedChange,
  onNewFolder,
  pinned: kept,
  level = 2,
  labels,
  onActionError,
  className,
  ref,
  ...rest
}: SidebarBlockProps) {
  const words = useWords("sidebar-block", SIDEBAR_BLOCK_LABELS, labels);
  const field = useRef<HTMLInputElement>(null);
  const id = useId();
  const act = { onError: onActionError, words: { failed: words.refused } };
  // the chat pressed last is the one that opens, so what is lit is what was asked for
  const open = useLast(useAction(onOpen, act), (chat: SidebarChat) => chat.id);
  const make = useAction(onNew, act);
  const { rows: menuRows, dialog, setNaming } = useChatMenu(acts, words, onActionError);
  const makeFolder = useAction(onNewFolder, act);
  const [here, setHere] = useValue(current, defaultCurrent, onCurrentChange);
  const [query, setQuery] = useValue(search, defaultSearch, onSearchChange);
  const [shut, setShut] = useValue(closed, defaultClosed, onClosedChange);
  const [lit, setLit] = useValue(on, defaultOn, onOnChange);
  // the list finds its own rows by name, last word or thread, unless you hold the search
  const seek = onSearchChange ? "" : foldText(query.trim());
  const finds = (c: SidebarChat) =>
    [c.name, c.last, ...(c.threads ?? []).map((t) => t.title)].some(
      (x) => typeof x === "string" && foldText(x).includes(seek),
    );
  const views = !!(defaultView || onViewChange);
  const [look, setLook] = useValue(view, defaultView ?? SIDEBAR_VIEW, onViewChange);
  const only = look.show !== "all";
  const shown = (chats: readonly SidebarChat[]) => chatsIn(seek ? chats.filter(finds) : chats, look);
  const pinned = kept && shown(kept);
  const folders = given.map((f) => ({ ...f, chats: shown(f.chats) })).filter((f) => f.chats.length || !(seek || only));
  const [area, setArea] = useState<HTMLDivElement | null>(null);
  /* a chat put in a folder: your app hears the folder's chats in their new order, as they stand here. Put in a place by
     hand, the list is in your own order from then on */
  const place = (chat: string, folder: string, before: string | null, own?: boolean) => {
    const to = given.find((f) => f.id === folder);
    if (!to) return;
    const ids = chatsIn(to.chats, { show: "all", order: look.order })
      .map((c) => c.id)
      .filter((x) => x !== chat);
    ids.splice(before === null ? ids.length : ids.indexOf(before), 0, chat);
    return settle(
      () => acts?.move?.(chat, folder, ids),
      () => own && look.order !== "own" && setLook({ ...look, order: "own" }),
      act.onError ?? (() => {}),
    );
  };
  useRowCarry(
    area,
    !!acts?.move,
    (chat, folder, before) => void place(chat, folder, before, true),
    (chat, folder) => {
      const c = given.flatMap((f) => f.chats).find((x) => x.id === chat);
      return fill(words.moved, { name: c?.name ?? "", to: given.find((f) => f.id === folder)?.name ?? "" });
    },
  );
  const phone = form === "phone";
  const strip = folded && !phone;
  const press = (chat: SidebarChat) => {
    setHere(chat.id);
    if (onOpen) open.run(chat);
  };
  const link = (chat: SidebarChat) => (renderLink ? renderLink(chat) : undefined);
  const glyph = (g: typeof Plus, s: 14 | 20 = 14) => <Icon icon={g} size={s} />;
  const plus = onNew && (
    <Key
      intent="raised"
      size={strip ? 40 : 32}
      icon={glyph(Plus)}
      label={words.newChat}
      busy={make.busy}
      onClick={agents?.length ? undefined : () => make.run()}
    />
  );
  const newKey =
    plus && agents?.length ? (
      <AgentMenu
        trigger={plus}
        agents={agents}
        face={face}
        label={words.pickAgent}
        onPick={(a) => make.run(a)}
        make={onNewAgent && { label: words.newAgent, onPick: () => void onNewAgent() }}
      />
    ) : (
      plus
    );
  // the chat a press of the menu stands on: a row's own, or one of its threads
  const placeOf = (chat: string): MenuChat["place"] => {
    const f = given.find((x) => x.chats.some((c) => c.id === chat));
    if (!f || !acts?.move) return;
    const ids = chatsIn(f.chats, { show: "all", order: look.order }).map((c) => c.id);
    const i = ids.indexOf(chat);
    const step = (before: string | null | undefined) =>
      before === undefined ? undefined : () => place(chat, f.id, before, true);
    return {
      folder: f.id,
      folders: given,
      to: (folder) => place(chat, folder, null),
      up: step(ids[i - 1]),
      down: step(i === ids.length - 1 ? undefined : (ids[i + 2] ?? null)),
      make: folderActs?.make,
    };
  };
  const pressed = (el: Element): MenuChat | undefined => {
    const on = el.closest<HTMLElement>("[data-chat]");
    const at = on?.dataset.chat;
    for (const c of folders.concat({ id: "", name: "", chats: pinned ?? [] }).flatMap((f) => f.chats)) {
      const t = on?.localName !== "li" && c.threads?.find((x) => x.id === at);
      if (t) return { id: t.id, title: String(t.title), unread: !!t.unread };
      if (c.id === at)
        return {
          id: c.id,
          title: c.title ?? c.name,
          unread: !!c.unread,
          pinned: !!kept?.some((p) => p.id === c.id),
          place: placeOf(c.id),
        };
    }
  };

  const own = {
    "data-mu-system": "",
    "data-region": region,
    "data-load-failed": loadFailed || undefined,
    "data-form": form,
    "data-folded": strip || undefined,
    className: cn("mu-sidebar-block", className),
  };

  if (strip) {
    // each agent once: a pinned chat that sits in a folder too is one face (and one key)
    const all = [...(pinned ?? []), ...folders.flatMap((f) => f.chats)];
    const chats = all.filter((chat, i) => all.findIndex((c) => c.id === chat.id) === i);
    // a strip key's name: the agent, its state and what is unread, as its row would say them
    const STATE = { running: words.running, working: words.running, asking: words.asking, failed: words.stopped };
    const nameOf = (chat: SidebarChat) =>
      [
        chat.name,
        chat.state ? STATE[chat.state] : "",
        chat.unread ? words.unread.replace("{n}", String(chat.unread)) : "",
      ]
        .filter(Boolean)
        .join(", ");
    return (
      <nav data-slot="sidebar-block" aria-label={words.list} {...rest} ref={ref} {...own}>
        {newKey}
        {region !== "loading" && !loadFailed && (
          <ul className="mu-sidebar-block-strip">
            {chats.map((chat) => {
              const to = link(chat);
              return (
                <li key={chat.id}>
                  {(() => {
                    const shared = {
                      intent: "ghost" as const,
                      size: 40 as const,
                      icon: face({
                        size: 32,
                        tint: chat.bot,
                        initial: chat.initial ?? [...chat.name][0],
                        mark: markOf(chat.state),
                      }),
                      label: nameOf(chat),
                      "aria-current": here === chat.id ? ("page" as const) : undefined,
                      onClick: () => press(chat),
                    };
                    return to ? (
                      <Key {...shared} render={to} />
                    ) : chat.href ? (
                      <Key {...shared} href={chat.href} />
                    ) : (
                      <Key {...shared} />
                    );
                  })()}
                </li>
              );
            })}
          </ul>
        )}
      </nav>
    );
  }

  const empty = !pinned?.length && folders.every((f) => f.chats.length === 0);
  const filtering = !!query || lit.length > 0 || only;
  const head = level;
  const folderHead = (onNewFolder ? Math.min(level + 1, 4) : level) as 2 | 3 | 4;
  const row = (chat: SidebarChat) => {
    const to = link(chat);
    return (
      <li key={chat.id} data-chat={acts && chat.id} data-carry={acts && chat.id}>
        <EntityRow
          name={chat.name}
          initial={chat.initial}
          bot={chat.bot}
          face={face}
          state={chat.state}
          tag={chat.tag}
          last={chat.last}
          doing={chat.doing}
          progress={chat.progress}
          when={chat.when}
          unread={chat.unread}
          threads={chat.threads?.map((t) => ({
            ...(t as EntityThread),
            selected: !phone && t.id === here,
            more: acts && <MoreKey label={words.more.replace("{name}", () => String(t.title))} />,
          }))}
          more={acts && <MoreKey label={words.more.replace("{name}", () => chat.name)} />}
          // the open chat is washed once: as a thread where it stands under its agent
          selected={!phone && here === chat.id && !chat.threads?.some((t) => t.id === here)}
          align="core"
          {...(to ? { render: to } : { href: chat.href })}
          onClick={() => press(chat)}
        />
      </li>
    );
  };
  const list = loadFailed ? (
    <EmptyView
      icon={glyph(CloudOff, 20)}
      title={words.failed}
      tone="fail"
      action={onRetry ? { label: words.retry, onAction: onRetry } : undefined}
      onActionError={onActionError}
    />
  ) : region === "empty" || (empty && !filtering) ? (
    <EmptyView
      icon={glyph(MessagesSquare, 20)}
      title={words.empty}
      hint={words.emptyHint}
      action={onNew ? { label: words.newChat, onAction: () => onNew() } : undefined}
      onActionError={onActionError}
    />
  ) : empty ? (
    // a search or a filter that matches nothing: said so, with a key that clears them
    <EmptyView
      icon={glyph(SearchX, 20)}
      title={words.noMatch}
      hint={words.noMatchHint}
      action={{
        label: words.showAll,
        onAction: () => {
          setQuery("");
          setLit([]);
          if (only) setLook({ ...look, show: "all" });
          // the key leaves with the empty view: focus goes back to the search, where the person was looking
          focusBy(field.current);
        },
      }}
      onActionError={onActionError}
    />
  ) : (
    <div ref={setArea} className="mu-sidebar-block-list" data-acts={acts ? "" : undefined}>
      {pinned && pinned.length > 0 && (
        <section className="mu-sidebar-block-folder">
          <SectionHead name={words.pinned} count={pinned.length} icon={<Icon icon={Pin} size={12} />} level={head} />
          <ul className="mu-sidebar-block-rows">{pinned.map(row)}</ul>
        </section>
      )}
      {onNewFolder && (
        <SectionHead
          className="mu-sidebar-block-folders-head"
          name={words.folders}
          level={head}
          end={
            <Key
              intent="ghost"
              size={24}
              icon={glyph(FolderPlus)}
              label={words.newFolder}
              busy={makeFolder.busy}
              onClick={() => makeFolder.run()}
            />
          }
        />
      )}
      {folders.map((f) => {
        const isOpen = !!seek || !shut.includes(f.id);
        const rows = `${id}-${f.id}`;
        return (
          <section key={f.id} className="mu-sidebar-block-folder" data-folder={f.id} data-carry-to={f.id}>
            <SectionHead
              name={f.name}
              count={f.chats.length}
              icon={f.project ? <Icon icon={FolderGit2} size={12} /> : undefined}
              open={isOpen}
              onOpenChange={(o) => setShut(o ? shut.filter((x) => x !== f.id) : [...shut, f.id])}
              controls={rows}
              level={folderHead}
              end={
                folderActs && (
                  <FolderMenu
                    folder={f}
                    folders={given}
                    acts={folderActs}
                    words={words}
                    onName={setNaming}
                    onActionError={onActionError}
                  />
                )
              }
            />
            <ul id={rows} className="mu-sidebar-block-rows" hidden={!isOpen}>
              {f.chats.map(row)}
            </ul>
          </section>
        );
      })}
    </div>
  );

  return (
    <nav data-slot="sidebar-block" aria-label={words.list} {...rest} ref={ref} {...own}>
      <div className="mu-sidebar-block-search">
        <SearchField
          ref={field}
          size={32}
          value={query}
          onValueChange={setQuery}
          labels={{ search: words.search }}
          landmark={false}
        />
        {views && (
          <ListView
            view={look}
            onChange={setLook}
            words={words}
            phone={phone}
            make={
              folderActs?.make &&
              (() => setNaming({ title: words.newFolder, was: "", save: (name) => folderActs.make?.(name) }))
            }
          />
        )}
        {newKey}
      </div>
      {only && (
        <fieldset className="mu-sidebar-block-filters" aria-label={words.filters}>
          <Chip
            tone={look.show === "asking" ? "ask" : look.show === "working" ? "work" : undefined}
            onRemove={() => setLook({ ...look, show: "all" })}
          >
            {viewWords(words).show[look.show]}
          </Chip>
        </fieldset>
      )}
      {filters && filters.length > 0 && region !== "empty" && region !== "loading" && !loadFailed && (
        <fieldset className="mu-sidebar-block-filters" aria-label={words.filters}>
          {filters.map((f) => (
            <Chip
              key={f.id}
              tone={f.tone}
              toneLabel={f.toneLabel}
              count={f.count}
              tick={false}
              pressed={lit.includes(f.id)}
              onPressedChange={(p) => setLit(p ? [...lit, f.id] : lit.filter((x) => x !== f.id))}
            >
              {f.label}
            </Chip>
          ))}
        </fieldset>
      )}
      <ScrollArea className="mu-sidebar-block-body" fade={false} stop={false}>
        <Skeleton
          className="mu-sidebar-block-load"
          ready={region !== "loading" || !!loadFailed}
          label={words.loading}
          labels={{ loading: words.loading, loaded: loadFailed ? "" : words.loaded }}
          shape={
            <div className="mu-sidebar-block-bones">
              {BONES.map(([id, w]) => (
                <div key={id} className="mu-sidebar-block-bone">
                  <Bone kind="circle" width={36} height={36} />
                  <span className="mu-sidebar-block-bone-lines">
                    <Bone kind="line" width={`${w}%`} />
                    <Bone kind="line-sm" width={`${w + 16}%`} />
                  </span>
                </div>
              ))}
            </div>
          }
        >
          {region === "loading" && !loadFailed ? null : acts ? (
            <AreaMenu
              rows=".mu-entity-row-hit, .mu-entity-row-thread-line"
              menu={(el) => menuRows(pressed(el))}
              trigger={<div>{list}</div>}
            />
          ) : (
            list
          )}
        </Skeleton>
      </ScrollArea>
      {dialog}
    </nav>
  );
}
