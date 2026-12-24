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

   Parts: core-key, core-icon, core-skeleton, core-bot,
   core-section-head, core-chip, entity-row, search-field, empty-view. */

import "../../core/tokens.css";
import "./sidebar-block.css";
import { type ComponentProps, type ReactElement, type ReactNode, useId, useRef } from "react";
import { cn } from "@/lib/utils";
import { useAction } from "../../core/action";
import { Bot, type BotTint } from "../../core/bot/Bot";
import { Chip } from "../../core/chip/Chip";
import { useValue } from "../../core/float";
import { Icon } from "../../core/icon/Icon";
import { CloudOff, FolderGit2, FolderPlus, MessagesSquare, Pin, Plus, SearchX } from "../../core/icon/icons";
import { focusBy } from "../../core/input";
import { Key } from "../../core/key/Key";
import { useWords } from "../../core/language";
import { ScrollArea } from "../../core/scroll-area/ScrollArea";
import { SectionHead } from "../../core/section-head/SectionHead";
import { Bone, Skeleton } from "../../core/skeleton/Skeleton";
import type { Region } from "../../core/states";
import { EmptyView } from "../../empty-view/EmptyView";
import { EntityRow, type EntityState, type EntityThread } from "../../entity-row/EntityRow";
import { SearchField } from "../../search-field/SearchField";

/** Where the list is: the six words every block shares (core/states.ts Region). Only `loading` and `empty` draw. */
export type SidebarBlockRegion = Region;

/** One agent's chat in the list: its row. */
export type SidebarChat = {
  id: string;
  /** The agent's name (user data: it may cut). */
  name: string;
  initial?: string;
  /** Its bot's colour. */
  bot?: BotTint;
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
  unread?: number;
  /** Where its chat is: the row is a link there (or your `renderLink`). */
  href?: string;
  /** Its threads, under its row. */
  threads?: readonly EntityThread[];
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
  /** The search's words, held by you or by the list; filter the folders you pass. */
  search?: string;
  defaultSearch?: string;
  onSearchChange?: (search: string) => void;
  /** The raised New chat key; left out, no key. */
  onNew?: () => unknown;
  /** The quick filters under the search; left out, no row. Filter the folders you pass by the ones on. */
  filters?: readonly SidebarFilter[];
  /** The ids of the filters on, held by you or by the list. */
  on?: readonly string[];
  defaultOn?: readonly string[];
  onOnChange?: (ids: readonly string[]) => void;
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
  folders,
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
  filters,
  on,
  defaultOn = NONE,
  onOnChange,
  closed,
  defaultClosed = NONE,
  onClosedChange,
  onNewFolder,
  pinned,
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
  const open = useAction(onOpen, act);
  const make = useAction(onNew, act);
  const makeFolder = useAction(onNewFolder, act);
  const [here, setHere] = useValue(current, defaultCurrent, onCurrentChange);
  const [query, setQuery] = useValue(search, defaultSearch, onSearchChange);
  const [shut, setShut] = useValue(closed, defaultClosed, onClosedChange);
  const [lit, setLit] = useValue(on, defaultOn, onOnChange);
  const phone = form === "phone";
  const strip = folded && !phone;
  const press = (chat: SidebarChat) => {
    setHere(chat.id);
    if (onOpen) open.run(chat);
  };
  const link = (chat: SidebarChat) => (renderLink ? renderLink(chat) : undefined);
  const glyph = (g: typeof Plus, s: 14 | 20 = 14) => <Icon icon={g} size={s} />;
  const newKey = onNew && (
    <Key
      intent="raised"
      size={strip ? 40 : 32}
      icon={glyph(Plus)}
      label={words.newChat}
      busy={make.busy}
      onClick={() => make.run()}
    />
  );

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
                      icon: (
                        <Bot
                          size={32}
                          tint={chat.bot}
                          initial={chat.initial ?? [...chat.name][0]}
                          mark={markOf(chat.state)}
                        />
                      ),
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
  const filtering = !!query || lit.length > 0;
  const head = level;
  const folderHead = (onNewFolder ? Math.min(level + 1, 4) : level) as 2 | 3 | 4;
  const row = (chat: SidebarChat) => {
    const to = link(chat);
    return (
      <li key={chat.id}>
        <EntityRow
          name={chat.name}
          initial={chat.initial}
          bot={chat.bot}
          state={chat.state}
          tag={chat.tag}
          last={chat.last}
          doing={chat.doing}
          progress={chat.progress}
          when={chat.when}
          unread={chat.unread}
          threads={chat.threads}
          selected={!phone && here === chat.id}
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
      action={onNew ? { label: words.newChat, onAction: onNew } : undefined}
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
          // the key leaves with the empty view: focus goes back to the search, where the person was looking
          focusBy(field.current);
        },
      }}
      onActionError={onActionError}
    />
  ) : (
    <div className="mu-sidebar-block-list">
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
        const isOpen = !shut.includes(f.id);
        const rows = `${id}-${f.id}`;
        return (
          <section key={f.id} className="mu-sidebar-block-folder">
            <SectionHead
              name={f.name}
              count={f.chats.length}
              icon={f.project ? <Icon icon={FolderGit2} size={12} /> : undefined}
              open={isOpen}
              onOpenChange={(o) => setShut(o ? shut.filter((x) => x !== f.id) : [...shut, f.id])}
              controls={rows}
              level={folderHead}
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
        {newKey}
      </div>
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
          {region === "loading" && !loadFailed ? null : list}
        </Skeleton>
      </ScrollArea>
    </nav>
  );
}
