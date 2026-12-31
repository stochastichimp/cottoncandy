"use client";
// @mu-release 1.0.0

/* ══ App frame ═════════════════════════════════════════════
   The app's frame: a top row across the window, the rail of places under
   it, and the work on one inset card (the list, the page and a side
   panel), with a tab bar on a phone.

   The frame holds the page's one landmark: the skip link first, then
   the top row, the rail (a nav of places), the list, the page itself
   (<main>, the skip link's target) and the side panel. A block in the
   `rail` or `panel` slot is its own landmark (a nav, an aside), so the
   frame wraps it in a plain box with no name or padding of its own. It
   draws no rows of its own; each region is a slot the host fills with a
   block. The page keeps one place in the tree at every fold and with the
   panel open or shut, so a fold never remounts it. At a
   desk the top row is 48 (the core's --mu-shell-top) across the whole
   window, the rail 56 (--mu-shell-rail) on the frame under it, and the
   work one core card inset 4 from the window's end and foot: the list
   320 (the core's sm width; 240 for a settings menu), the page, and
   the panel 320 at its end,
   1px edges between them (the locked chat screen, 13 Dec). With
   `listOn="frame"` the list stands on the frame between the rail and
   the card instead, its own system root in the frame's palette (the
   chrome in Modern), so the card holds the page and the panel. The rail's
   places stand at its top 6 apart; Settings and you at its foot, under
   the workspace mark after a hairline. `rail` hands the whole rail to a
   block (a nav rail block: places, meters, the bell, Help, the mark),
   and on a phone that block's tab bar. `resize` lets a person size the
   list (it folds to a strip of faces under 110) and the panel, with the
   core resizable split; the list's width is written on the root as
   --mu-shell-sidebar, so the top row's lead follows it.
   It folds by its own width, never by the pointer: under 960 the list
   gives way to the page, a key in the rail brings it back as the core
   sheet from the start, and an open panel comes in from the end as the
   core sheet; under 600 the rail and the card go, the top row is the
   phone's bar, the same places stand in a tab bar at the foot, a last
   tab there brings the list, the mark and you back as the same sheet
   (with `rail`, the host opens it through `listOpen`), and the panel's
   sheet comes up from the bottom. A sheet keeps what it holds until it
   has gone.
   The panel is closed by default and opens only when the host says.
   Where the page is (`region`) and a failed load (`loadFailed`) are
   said in the page's place, by the core skeleton and the empty view.
   A toast stack under the frame stands below its top row:
   APP_FRAME_TOAST_INSET is the Toaster's (or the Screen's) inset. On a
   phone it does by itself.

   Parts: core-skip-link, core-icon, core-sheet, core-skeleton, core-card,
   core-resizable-split, core-action, core-float (useValue), core-key,
   nav-item, tab-bar, user-menu, empty-view (its retry key is the core
   key). */

import "../../core/tokens.css";
import "./app-frame-block.css";
import {
  type ComponentProps,
  type ReactElement,
  type ReactNode,
  useEffect,
  useEffectEvent,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { useAction } from "../../core/action";
import { Card } from "../../core/card/Card";
import { useLast, useValue } from "../../core/float";
import { SideFrame } from "../../core/fold";
import { Icon, type IconGlyph } from "../../core/icon/Icon";
import { CloudOff, LayoutPanelLeft, List, PanelLeft } from "../../core/icon/icons";
import { focusBy } from "../../core/input";
import { JoinPage } from "../../core/join/Join";
import { Key } from "../../core/key/Key";
import { useWords } from "../../core/language";
import { ResizableSplit, SIDEBAR_FOLD } from "../../core/resizable-split/ResizableSplit";
import { Sheet } from "../../core/sheet/Sheet";
import { Bone, Skeleton } from "../../core/skeleton/Skeleton";
import { SkipLink } from "../../core/skip-link/SkipLink";
import type { Pressable, Region } from "../../core/states";
import { EmptyView } from "../../empty-view/EmptyView";
import { NavItem } from "../../nav-item/NavItem";
import { TAB_BAR_MOST, TabBar, type TabBarItem } from "../../tab-bar/TabBar";
import { UserMenu, type UserMenuProps } from "../../user-menu/UserMenu";

/** Where the page is: the six words every block shares, a load's two and a run's four (core/states.ts Region). */
export type AppFrameBlockRegion = Region;

/** One place: a rail key at a desk, a tab on a phone. Off with its reason (`disabled`, `reason`) when a person may not
 *  open it; it stays, reachable, and says why. */
export type AppFramePlace = Pressable & {
  /** Its id: what `current` names. */
  id: string;
  /** Its name: the rail key's name and tip, the tab's word. */
  label: string;
  /** A shorter word for a phone's tab, where five places share 320 (the full label stays its name). */
  short?: string;
  /** Its glyph (an icon component): 16 in the rail, 20 in the tab bar. */
  icon: IconGlyph;
  /** Where it goes; left out, it is a key that calls onOpen. */
  href?: string;
  /** Something there needs you: the amber dot in the rail; on a phone its count turns amber (a dot with no count). */
  needsYou?: boolean;
  /** How many wait there: shown on its tab on a phone (the rail shows the dot only). */
  count?: number;
  /** What a reader hears for the count ("2 need you"). */
  countLabel?: string;
  /** At a desk, it stands at the rail's foot (Settings); on a phone it keeps its order in the tab bar. */
  foot?: boolean;
  /** Something new there that needs nothing (an update ready): the rail's dot in ink; `needsYou` wins. */
  news?: boolean;
};

/** Where the frame is, as its slots are told: a desk's (the rail and the card), between (the list folded), a phone's. */
export type AppFrameForm = "desk" | "tablet" | "phone";

/** The inset a toast stack takes under the frame (the Toaster's or the Screen's `inset`): its top row and 8, so a toast
 *  never lies over the row's keys. */
export const APP_FRAME_TOAST_INSET = "calc(var(--mu-shell-top) + var(--mu-space-2))";

/** What the frame shows: the page's name and the places. The host fetches; the frame only draws. */
export type AppFrameBlockData = {
  /** The page's name: what its bones and its failed load name. */
  title: string;
  /** The places, three to five (a phone's tab bar holds five). Left out when `rail` hands the rail to a block. */
  places?: readonly AppFramePlace[];
};

/** Its words: the places' name, the list's and the side panel's (their sheets' titles), the key that brings the list
 *  back under 960 (in the rail, or the tab bar's last tab under 600), the page's empty and failed, and a needs-you
 *  dot's; then the words of the parts it composes: its sheets' close and back keys, the page's wait (`{label}` is the
 *  page's name) and what a refused open or retry says. A language pack gives them all (core/language.md). */
export type AppFrameBlockLabels = {
  places?: string;
  list?: string;
  showList?: string;
  panel?: string;
  /** The resize edges' names (with `resize`). */
  resizeList?: string;
  resizePanel?: string;
  empty?: string;
  failed?: string;
  retry?: string;
  skip?: string;
  /** What a place that needs you, with no count, is heard as on a phone. */
  needs?: string;
  /** A sheet's close key, and its back key. */
  close?: string;
  back?: string;
  /** The page's name while it loads, and what is said once it has: `{label}` is the page's name. */
  loading?: string;
  loaded?: string;
  /** What a refused open or retry says, politely; `{reason}` is the host's reason. */
  refused?: string;
};

/** Its English: every word it shows, and the language pack's keys for "app-frame-block". */
export const APP_FRAME_BLOCK_LABELS: Required<AppFrameBlockLabels> = {
  places: "Places",
  list: "List",
  showList: "Show the list",
  panel: "Side panel",
  resizeList: "Resize the list",
  resizePanel: "Resize the side panel",
  empty: "Nothing here yet",
  failed: "Couldn't load",
  retry: "Retry",
  skip: "Skip to content",
  needs: "Your turn",
  close: "Close",
  back: "Back",
  loading: "Loading {label}",
  loaded: "{label} loaded",
  refused: "That didn't work. Nothing changed.",
};

/** The folds, by the frame's own width (the core's container thresholds, as the CSS's @container): under 600 a
 *  phone's, under 960 the list and the panel's column go. */
const PHONE = 600;
const DESK = 960;
/** From here a rail block may open to its names: the page keeps at the least what it has at 960 beside the icons. */
const ROOM = 1144;
/** The panel's largest width: 640, or what leaves the page 400. */
/** With the panel's cards on the frame, they stand beside the page from here. */
const APART = 1180;
const panelMost = (room: number) => Math.max(320, Math.min(640, room - 400));
/** With the panel open too, the list gives way under this, so the page keeps 520 at the least, a message box of 480
 *  with its 20 each side: beside a rail open to its names, and beside its icons, 184 narrower. */
const ALL = 1404;
const ICONS = ALL - 184;
type Fold = AppFrameForm;

export type AppFrameBlockProps = Omit<ComponentProps<"div">, "children" | "title"> & {
  /** The page's name and the places. */
  data: AppFrameBlockData;
  /** Where the page is; `done` by default. `loading` shows the page's bones, `empty` with no page the empty view;
   *  the run words keep the page and are written on the root (`data-region`) for the blocks inside. */
  region?: AppFrameBlockRegion;
  /** The page's own shape while it loads, drawn with `Bone`, each part at the size it will have: left out, four plain
   *  bones. */
  bones?: ReactNode;
  /** The page's load failed: the empty view says so with its retry key, in the page's place. */
  loadFailed?: boolean;
  /** The pages can be read, not changed: written on the root (`data-readonly`) for the blocks inside. */
  readOnly?: boolean;
  /** The place you are in, when you hold it (with onCurrentChange). */
  current?: string;
  /** The place you are in at first, then the frame holds it. */
  defaultCurrent?: string;
  /** Called with the place just pressed (a link's own navigation still runs). */
  onCurrentChange?: (id: string) => void;
  /** A place with no href pressed: the host opens it. A promise is waited out through the core's action. */
  onOpen?: (id: string) => unknown;
  /** Your router's link for a place with an href: given the place, return the element (the core key's `render`). */
  renderLink?: (place: AppFramePlace) => ReactElement;
  /** The workspace's mark, at the rail's foot under a hairline (in the list's sheet on a phone). */
  mark?: ReactNode;
  /** The whole rail, drawn by a block (a nav rail block), in place of the frame's own places: at a desk the column
   *  under the top row, on a phone the foot (its tab bar). Told which form it is in. */
  rail?: ReactNode | ((where: { form: "desk" | "phone" }) => ReactNode);
  /** The person at the rail's foot: the user menu, drawn compact and opening upward. Left out, no menu. */
  user?: Omit<UserMenuProps, "compact" | "side">;
  /** The list beside the page (320 at a desk): a sidebar block. Under the frame's own 960 it gives way to the page and a
   *  key in the rail (600 to 959) brings it back as the core sheet from the start. Given as a function, it is told
   *  whether it is in the sheet, whose own title and × stand in for the list's head there. */
  sidebar?: ReactNode | ((where: { sheet: boolean; folded?: boolean }) => ReactNode);
  /** Where the list stands at a desk: `card`, in the work's card beside the page (by default), or `frame`, on the
   *  frame between the rail and the card, wearing the frame's own palette (the chrome in Modern). With `resize` it
   *  stays in the card. Under 960 it is the same sheet either way. */
  listOn?: "card" | "frame";
  /** `false`, with the list on the frame: no rail at a desk, the list is the side (a settings page with its own brand at
   *  the list's top); under 960 the rail stands as ever (its list key, a phone's tab bar). */
  deskRail?: boolean;
  /** The list's sheet is open (under 960), when you hold it (with onListOpenChange): close it when a row is picked. */
  listOpen?: boolean;
  /** The list's sheet opens or closes: the rail's key, its ×, Escape or scrim. */
  onListOpenChange?: (open: boolean) => void;
  /** The top row (48 at a desk), across the whole window: a top bar block. On a phone it is the phone's bar. Given as
   *  a function, it is told the frame's form. */
  top?: ReactNode | ((where: { form: AppFrameForm }) => ReactNode);
  /** What stands under the top row, across the whole window and on the frame (a recording's own line). */
  under?: ReactNode;
  /** What stands on the frame over the page: its title, a strip of days (each carries `data-mu-chrome`, like every part
   *  on the frame). The page under it is a plain sheet with no rim,
   *  so an open tab in here can grow out of it (core-join). Given as a function, it is told the frame's form and whether
   *  the panel's cards are out of sight, for the key that opens them. */
  head?: ReactNode | ((where: { form: AppFrameForm; panelAway: boolean }) => ReactNode);
  /** Where the page stands: on one sheet (`card`, by default), or on the frame itself (`frame`), for a page made of sheets
   *  of its own. It scrolls whole, and has the frame's space at its end, its top and its foot. */
  pageOn?: "card" | "frame";
  /** The side panel (320 at a desk): a side panel block, shown only while `panelOpen`; under 960 the core sheet, from
   *  the end (from the bottom on a phone). Given as a function, it is told whether it is in the sheet, whose own title
   *  and × stand in for the panel's head there. */
  panel?: ReactNode | ((where: { sheet: boolean }) => ReactNode);
  /** Where the panel stands: `card`, in the work's card beside the page (by default), or `frame`, a column of cards of its
   *  own (`AppFrameCard`), 296 wide, the last one taking what height is left. On the frame it is always there from 1180;
   *  under that `panelOpen` opens it as the sheet. With `resize` it stays in the card. */
  panelOn?: "card" | "frame";
  /** The side panel is open; closed by default, and it never opens by itself. */
  panelOpen?: boolean;
  /** A person sizes the list and the panel at a desk by their edges (the core resizable split): the list 128 to 400,
   *  folding to an 88 strip under 110 (the sidebar is told `folded`), the panel 320 to 640, the page never under 400.
   *  Opt-in; a name ("chat") also keeps both widths between visits (localStorage, under it). */
  resize?: boolean | string;
  /** The list's width (with `resize`), when you hold it, and its change. */
  listSize?: number;
  onListSizeChange?: (size: number) => void;
  /** The panel's width (with `resize`), when you hold it, and its change. */
  panelSize?: number;
  onPanelSizeChange?: (size: number) => void;
  /** The width the panel opens at (with `resize`): 320. It may change with what the panel shows; one a person has
   *  dragged wins. */
  panelWidth?: number;
  /** The panel has the page's room as well: the page is out of sight, still where it was. At a desk only. */
  panelFull?: boolean;
  /** The panel asks to close: its sheet's ×, Escape or scrim under 960. */
  onPanelOpenChange?: (open: boolean) => void;
  /** The id of the page's `<main>`: the skip link's target. */
  mainId?: string;
  /** The page. */
  children?: ReactNode;
  /** Its words. */
  labels?: AppFrameBlockLabels;
  /** Try the page's load again, from a failed load: the empty view's key, run through the core's action. */
  onRetry?: () => unknown;
  /** A refused open or retry (a throw or a refused promise) is handed back here; never rethrown. */
  onActionError?: (error: unknown) => unknown;
};

export function AppFrameBlock({
  data,
  region = "done",
  bones,
  loadFailed,
  readOnly,
  current,
  defaultCurrent = "",
  onCurrentChange,
  onOpen,
  renderLink,
  mark,
  rail,
  user,
  sidebar,
  listOn = "card",
  deskRail = true,
  listOpen,
  onListOpenChange,
  top,
  under,
  head,
  pageOn = "card",
  panel,
  panelOn = "card",
  panelOpen = false,
  onPanelOpenChange,
  resize,
  listSize,
  onListSizeChange,
  panelSize,
  panelWidth = 320,
  panelFull,
  onPanelSizeChange,
  mainId = "main",
  children,
  labels,
  onRetry,
  onActionError,
  className,
  ref,
  ...rest
}: AppFrameBlockProps) {
  // its own labels, else the language pack's words for it, else its English (core/language)
  const words = useWords("app-frame-block", APP_FRAME_BLOCK_LABELS, labels);
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  // a place pressed runs through the core's action: the last one pressed wins, so the place that is lit is the one asked
  // for; a refusal is handed to onActionError
  const open = useLast(useAction(onOpen, { onError: onActionError, words: { failed: words.refused }, root }));
  // the place you are in: the host's (with onCurrentChange) or the frame's own, through the core's useValue
  const [here, setHere] = useValue(current, defaultCurrent, onCurrentChange);
  // another place begins at its top, wherever the last one was left
  const seen = useRef(here);
  useLayoutEffect(() => {
    if (seen.current === here) return;
    seen.current = here;
    const page = root.current?.querySelector(".mu-app-frame-block-page");
    if (page) page.scrollTop = 0;
  }, [here]);
  /* the frame's fold, by its own width: the CSS folds the columns by the same widths (@container), and this tells an
     open panel to come as the core sheet. Read before paint, so an open panel never shows in both forms; on the
     server the frame is a desk's. Unread until then, so nothing reads the first render's desk as a fold */
  const [read, setFold] = useState<Fold>();
  const fold = read ?? "desk";
  const [room, setRoom] = useState(true);
  const [narrow, setNarrow] = useState(false);
  const [tight, setTight] = useState({ open: false, icons: false });
  const [sideOpen, setSideOpen] = useState(false);
  const listKeyBox = useRef<HTMLDivElement>(null);
  const listKeyHeld = useRef(false);
  const frame = useMemo(
    () => ({
      room,
      tell: (open: boolean) => {
        listKeyHeld.current = !!listKeyBox.current?.contains(document.activeElement);
        setSideOpen(open);
      },
    }),
    [room],
  );
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const read = () => {
      const w = el.getBoundingClientRect().width;
      setFold(w < PHONE ? "phone" : w < DESK ? "tablet" : "desk");
      setRoom(w >= ROOM);
      setNarrow(w < APART);
      setTight((was) => (was.open === w < ALL && was.icons === w < ICONS ? was : { open: w < ALL, icons: w < ICONS }));
    };
    read();
    const watch = new ResizeObserver(read);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const press = (place: AppFramePlace) => {
    setHere(place.id);
    if (place.href == null) open.run(place.id);
  };
  const railKey = (place: AppFramePlace) => (
    <li key={place.id}>
      <NavItem
        icon={<Icon icon={place.icon} size={16} />}
        label={place.label}
        href={place.href}
        render={place.href != null && renderLink ? renderLink(place) : undefined}
        onOpen={place.href == null ? () => press(place) : undefined}
        onClick={place.href != null ? () => setHere(place.id) : undefined}
        current={here === place.id}
        needsYou={place.needsYou}
        news={place.news}
        disabled={place.disabled}
        reason={place.reason}
      />
    </li>
  );
  // a place the phone's bar has no room for, in the list's sheet: its glyph and its name, as a touch has no tooltip
  const sheetKey = (place: AppFramePlace) => {
    const shared = {
      intent: "ghost",
      fill: true,
      icon: <Icon icon={place.icon} size={16} />,
      dot: place.needsYou ? "ask" : false,
      children: place.label,
    } as const;
    const go = () => {
      if (place.href == null) press(place);
      else setHere(place.id);
      setListAsked(false);
    };
    const at = here === place.id ? "page" : undefined;
    return (
      <li key={place.id}>
        {place.disabled ? (
          <Key {...shared} disabled reason={place.reason} />
        ) : place.href != null && renderLink ? (
          <Key {...shared} render={renderLink(place)} aria-current={at} onClick={go} />
        ) : place.href != null ? (
          <Key {...shared} href={place.href} aria-current={at} onClick={go} />
        ) : (
          <Key {...shared} aria-current={at} onClick={go} />
        )}
      </li>
    );
  };
  const places = data.places ?? [];
  const byId = new Map(places.map((p) => [p.id, p]));
  /* on a phone the rail is gone: the list's sheet holds the list, the mark, you and the places the bar has no room for,
     whatever of them there is. With the frame's own places a last tab opens it, taking the bar's last place so the bar
     never cuts it; with `rail` the block draws the bar, and the host opens the sheet through `listOpen` */
  const phoneSheet =
    fold === "phone" &&
    (sidebar != null || mark != null || user != null || (rail == null && places.length > TAB_BAR_MOST));
  const phoneList = rail == null && phoneSheet;
  const cut = phoneList ? places.slice(TAB_BAR_MOST - 1) : [];
  const placeTabs: TabBarItem[] = places.map((place) => ({
    id: place.id,
    label: place.label,
    short: place.short === place.label ? undefined : place.short,
    icon: <Icon icon={place.icon} size={20} />,
    href: place.href,
    count: place.count,
    tone: place.needsYou ? "ask" : "neutral",
    dot: !!place.needsYou && !place.count,
    dotTone: "ask",
    dotLabel: words.needs,
    countLabel: place.countLabel,
    disabled: place.disabled,
    reason: place.reason,
  }));

  // a phone's last tab: the list, the mark and you, in the list's sheet (its id is the frame's own, never a place's)
  const LIST_TAB = "\u0000list";
  const tabs: TabBarItem[] = phoneList
    ? [
        ...placeTabs.slice(0, TAB_BAR_MOST - 1),
        { id: LIST_TAB, label: words.list, icon: <Icon icon={PanelLeft} size={20} /> },
      ]
    : placeTabs;

  const glyph = (g: IconGlyph) => <Icon icon={g} size={20} />;
  const page = loadFailed ? (
    <EmptyView
      icon={glyph(CloudOff)}
      title={words.failed}
      tone="fail"
      action={onRetry ? { label: words.retry, onAction: onRetry } : undefined}
      onActionError={onActionError}
      labels={{ failed: words.refused }}
    />
  ) : region === "empty" && children == null ? (
    <EmptyView icon={glyph(LayoutPanelLeft)} title={words.empty} />
  ) : (
    children
  );
  const panelHere = panelOpen && panel != null;
  // the panel's cards on the frame: beside the page wherever there is room, the sheet only where there isn't
  const apart = panelOn === "frame" && !resize;
  const sheet = fold !== "desk" || (apart && narrow);
  const panelBeside = panel != null && !sheet && (apart || panelOpen);
  /* the list's sheet, under a desk: the frame holds it unless the host does. Between a phone and a desk the rail's key
     brings the list; on a phone the rail is gone, so a last tab brings the list, the mark and you, whatever of them
     there is */
  const [listAsked, setListAsked] = useValue(listOpen, false, onListOpenChange);
  /* at a desk with the panel beside the page, the list gives way where the page would be under 520, the rail open or
     its icons alone: the same key brings it as the same sheet. With no rail the list is the side, and stays */
  const railed = deskRail || listOn !== "frame" || !!resize;
  const listAway = sidebar != null && fold === "desk" && panelBeside && railed && (sideOpen ? tight.open : tight.icons);
  const listKey = sidebar != null && (fold === "tablet" || listAway);
  const listSheet = (listKey || phoneSheet) && listAsked;
  // the focus goes with what gives way: from a row of the list to its key, and from that key, once the list is back, to
  // the side's own
  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const list = el.querySelector(".mu-app-frame-block-list");
    if (listAway && list?.contains(document.activeElement)) focusBy(listKeyBox.current?.querySelector("button"));
    else if (!listAway && listKeyHeld.current)
      focusBy(el.querySelector<HTMLElement>('[data-slot="nav-rail-block"] button'));
    listKeyHeld.current = false;
  }, [listAway]);
  // back at a desk (as read, never the first render's guess), an asked list is let go, so it never opens by itself on
  // the next fold
  useEffect(() => {
    if (read === "desk" && !listAway && listAsked) setListAsked(false);
  }, [read, listAway, listAsked, setListAsked]);
  // the same for the panel's cards: back beside the page, the sheet that was asked for is let go
  const cardsBack = !!read && apart && panelHere && !sheet;
  const letGo = useEffectEvent(() => onPanelOpenChange?.(false));
  useEffect(() => {
    if (cardsBack) letGo();
  }, [cardsBack]);
  /* a sheet keeps what it holds until its exit has run (the core sheet still draws it), then lets it go */
  const panelSheet = panelHere && sheet;
  const [held, setHeld] = useState({ list: false, panel: false });
  if ((listSheet && !held.list) || (panelSheet && !held.panel))
    setHeld({ list: held.list || listSheet, panel: held.panel || panelSheet });
  const side = (where: { sheet: boolean; folded?: boolean }, slot: AppFrameBlockProps["sidebar"]) =>
    typeof slot === "function" ? slot(where) : slot;
  const railOf = (form: "desk" | "phone") => (typeof rail === "function" ? rail({ form }) : rail);
  const topRow = typeof top === "function" ? top({ form: fold }) : top;
  const headRow = typeof head === "function" ? head({ form: fold, panelAway: panel != null && sheet }) : head;

  /* with `resize` the list's width is a person's: the frame writes it on its root as --mu-shell-sidebar (the strip's
     88 while it is folded), so the top row's lead and the skip link follow the list. Written straight to the root, so
     a drag never draws the frame again */
  const listW = useRef(listSize ?? 320);
  const listFolded = useRef(false);
  const writeList = () => {
    const el = root.current;
    if (!el) return;
    if (!resize) {
      // off, the list is the host's 320 again, and a later resize starts unfolded
      listFolded.current = false;
      el.style.removeProperty("--mu-shell-sidebar");
    } else el.style.setProperty("--mu-shell-sidebar", `${listFolded.current ? SIDEBAR_FOLD.strip : listW.current}px`);
  };
  useLayoutEffect(() => {
    if (listSize != null) listW.current = listSize;
    writeList();
  });

  // with no sheet under it, what stands there before the page's own cards do is the frame's: its words, its bones
  const bare =
    pageOn === "frame" &&
    (!!loadFailed || (region === "loading" && !bones) || (region === "empty" && children == null));
  const pageEl = (
    <main
      id={mainId}
      className="mu-app-frame-block-page"
      data-mu-system={bare ? "" : undefined}
      data-mu-chrome={bare ? "" : undefined}
    >
      <Skeleton
        ready={region !== "loading" || !!loadFailed}
        label={data.title}
        labels={{ loading: words.loading, loaded: loadFailed ? "" : words.loaded }}
        shape={
          bones ?? (
            <div className="mu-app-frame-block-bones">
              <Bone kind="line" width="40%" />
              <Bone kind="key" width="100%" height={36} />
              <Bone kind="key" width="100%" height={36} />
              <Bone kind="key" width="72%" height={36} />
            </div>
          )
        }
      >
        {region === "loading" && !loadFailed ? null : page}
      </Skeleton>
    </main>
  );
  // the panel's block is its own landmark (an aside): the frame's box round it has no name of its own
  const panelEl = <div className="mu-app-frame-block-panel">{side({ sheet: false }, panel)}</div>;
  // over a rail block it stands on the frame alone, so its palette is made again on it; the frame's own rail has that
  const listKeyEl = listKey && (
    <div
      ref={listKeyBox}
      className="mu-app-frame-block-list-key"
      {...(rail != null && { "data-mu-system": "", "data-mu-chrome": "" })}
    >
      <Key
        size={40}
        intent="ghost"
        icon={<Icon icon={listAway ? List : PanelLeft} size={16} />}
        label={words.showList}
        aria-expanded={listSheet}
        aria-haspopup="dialog"
        onClick={() => setListAsked(!listSheet)}
      />
    </div>
  );
  // the list and the panel beside the page: at a desk only (under 960 each comes as the core sheet)
  const listBeside = sidebar != null && fold === "desk" && !(listAway && resize);
  // the list on the frame (a desk, no resize): its own system root between the rail and the card, in the chrome
  const onFrame = listOn === "frame" && !resize && sidebar != null;
  // no rail at a desk: the list on the frame is the side
  const railless = !deskRail && onFrame && listBeside;

  return (
    <div
      data-slot="app-frame-block"
      {...rest}
      ref={root}
      data-mu-system
      data-region={region}
      data-load-failed={loadFailed || undefined}
      data-readonly={readOnly || undefined}
      data-list={sidebar != null || undefined}
      data-list-on={onFrame ? "frame" : undefined}
      data-rail={railless ? "none" : undefined}
      data-top={top != null || undefined}
      data-side={rail != null || undefined}
      data-list-away={listAway || undefined}
      data-under={under != null || undefined}
      data-width={fold}
      data-sheets={head != null || apart || pageOn === "frame" || undefined}
      data-page-on={pageOn === "frame" ? pageOn : undefined}
      data-panel={panelBeside || undefined}
      data-panel-full={(panelFull && panelHere && !sheet) || undefined}
      data-resize={(resize && fold === "desk") || undefined}
      className={cn("mu-app-frame-block", className)}
    >
      <div className="mu-app-frame-block-frame">
        {/* the page's first Tab stop: past the top row, the rail and the list, to the page */}
        <SkipLink target={mainId} labels={{ skip: words.skip }} />
        {/* the frame's own top row and rail stand on the frame: their palette is made again there (data-mu-chrome, the
            chrome's light ink in Modern, by day too), as the list's on the frame is */}
        {top != null && (
          <div className="mu-app-frame-block-top" data-mu-system data-mu-chrome>
            {topRow}
          </div>
        )}
        {under != null && (
          <div className="mu-app-frame-block-under" data-mu-system data-mu-chrome>
            {under}
          </div>
        )}
        {railless ? null : rail != null ? (
          // a rail block is its own nav, with its own padding: the frame's box round it adds neither
          <div className="mu-app-frame-block-rail" data-slotted>
            {listKeyEl}
            {fold !== "phone" && <SideFrame.Provider value={frame}>{railOf("desk")}</SideFrame.Provider>}
          </div>
        ) : (
          <nav className="mu-app-frame-block-rail" aria-label={words.places} data-mu-system data-mu-chrome>
            {listKeyEl}
            {places.some((p) => !p.foot) && (
              <ul className="mu-app-frame-block-places">{places.filter((p) => !p.foot).map(railKey)}</ul>
            )}
            {(user || mark != null || places.some((p) => p.foot)) && (
              <ul className="mu-app-frame-block-places" data-foot>
                {places.filter((p) => p.foot).map(railKey)}
                {mark != null && (
                  <li className="mu-app-frame-block-mark">
                    <span className="mu-app-frame-block-hair" aria-hidden />
                    {mark}
                  </li>
                )}
                {user && (
                  <li>
                    <UserMenu {...user} compact side="top" />
                  </li>
                )}
              </ul>
            )}
          </nav>
        )}
        {/* the work: one card at every fold (a phone's lies flat, by its CSS), so the page keeps its place in the tree
            and a fold never remounts it. With `resize` both splits stand at every fold and with the panel shut, a
            pane that is not beside the page left out (data-bare) */}
        {onFrame && listBeside && (
          // on the frame its palette is made again, as the rail's is (data-mu-chrome: the chrome in Modern)
          <div className="mu-app-frame-block-list" data-on="frame" data-mu-system data-mu-chrome>
            {side({ sheet: false }, sidebar)}
          </div>
        )}
        {head != null && <div className="mu-app-frame-block-head">{headRow}</div>}
        <Card inset="none" className="mu-app-frame-block-work">
          {resize ? (
            <ResizableSplit
              className="mu-app-frame-block-split"
              data-bare={!listBeside || undefined}
              size={listSize}
              defaultSize={320}
              onSizeChange={(size) => {
                listW.current = size;
                writeList();
                onListSizeChange?.(size);
              }}
              onFoldedChange={(folded) => {
                listFolded.current = folded;
                writeList();
              }}
              min={128}
              max={400}
              fold={SIDEBAR_FOLD}
              label={words.resizeList}
              storeKey={typeof resize === "string" ? `${resize}-list` : undefined}
              pane={
                sidebar != null
                  ? (folded) => <div className="mu-app-frame-block-list">{side({ sheet: false, folded }, sidebar)}</div>
                  : undefined
              }
            >
              <ResizableSplit
                className="mu-app-frame-block-split"
                data-bare={!panelBeside || undefined}
                side="end"
                size={panelSize}
                defaultSize={panelWidth}
                onSizeChange={onPanelSizeChange}
                min={320}
                max={panelMost}
                storeKey={typeof resize === "string" ? `${resize}-panel` : undefined}
                label={words.resizePanel}
                pane={panelBeside ? panelEl : undefined}
              >
                {pageEl}
              </ResizableSplit>
            </ResizableSplit>
          ) : (
            // one row in the card, as the split is: the list, the page and the panel side by side in it
            <div className="mu-app-frame-block-row">
              {sidebar != null && !onFrame && (
                <div className="mu-app-frame-block-list">{side({ sheet: false }, sidebar)}</div>
              )}
              {pageEl}
              {panelBeside && !apart && panelEl}
            </div>
          )}
        </Card>
        {panelBeside && apart && <div className="mu-app-frame-block-side">{side({ sheet: false }, panel)}</div>}
        {/* a phone's places: the same places, the same place you are in, at the frame's foot (or the rail block's) */}
        {rail != null ? (
          fold === "phone" && <div className="mu-app-frame-block-tabs">{railOf("phone")}</div>
        ) : (
          <TabBar
            className="mu-app-frame-block-tabs"
            fit
            items={tabs}
            // the list's tab while its sheet is open, or while you are in a place it holds
            current={phoneList && (listSheet || cut.some((p) => p.id === here)) ? LIST_TAB : here}
            onCurrentChange={(id) => {
              if (id === LIST_TAB) return setListAsked(!listSheet);
              const place = byId.get(id);
              if (place) press(place);
            }}
            renderLink={renderLink ? (item) => renderLink(byId.get(item.id) as AppFramePlace) : undefined}
            labels={{ nav: words.places }}
          />
        )}
      </div>
      {(sidebar != null || phoneSheet) && (
        <Sheet
          side="start"
          title={words.list}
          labels={{ close: words.close, back: words.back }}
          open={listSheet}
          onOpenChange={(next) => {
            if (!next) setListAsked(false);
          }}
          onOpenChangeComplete={(next) => {
            if (!next) setHeld((h) => ({ ...h, list: false }));
          }}
        >
          {listSheet || held.list ? (
            <div className="mu-app-frame-block-sheet-list">
              {fold === "phone" && mark != null && <div className="mu-app-frame-block-sheet-mark">{mark}</div>}
              {cut.length > 0 && <ul className="mu-app-frame-block-sheet-places">{cut.map(sheetKey)}</ul>}
              {side({ sheet: true }, sidebar)}
              {fold === "phone" && user && <UserMenu {...user} side="top" />}
            </div>
          ) : null}
        </Sheet>
      )}
      {panel != null && (
        <Sheet
          side={fold === "phone" ? "bottom" : "end"}
          title={words.panel}
          labels={{ close: words.close, back: words.back }}
          open={panelSheet}
          onOpenChange={(next) => {
            if (!next) onPanelOpenChange?.(false);
          }}
          onOpenChangeComplete={(next) => {
            if (!next) setHeld((h) => ({ ...h, panel: false }));
          }}
        >
          {panelSheet || held.panel ? side({ sheet: true }, panel) : null}
        </Sheet>
      )}
    </div>
  );
}

export type AppFrameCardProps = Omit<ComponentProps<"section">, "title"> & {
  /** What the card is ("Inbox"): its landmark's name. */
  name: string;
  /** What stays as the rest scrolls: its head, a field. */
  top?: ReactNode;
};

/** One card of a panel on the frame (`panelOn="frame"`): the page's own paper beside the page. Each is as tall as what it
 *  holds; the last takes what height is left and scrolls under its `top`. */
export function AppFrameCard({ name, top, className, children, ...rest }: AppFrameCardProps) {
  return (
    <section aria-label={name} {...rest} className={cn("mu-app-frame-block-card", className)}>
      <JoinPage data-mu-system className="mu-app-frame-block-card-in">
        {top}
        <div className="mu-app-frame-block-card-body">{children}</div>
      </JoinPage>
    </section>
  );
}
