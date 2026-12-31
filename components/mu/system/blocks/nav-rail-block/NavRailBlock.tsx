"use client";
// @mu-release 1.0.0

/* ══ Nav rail ═════════════════════════════════════════════
   The app's rail: its places at the top, then at its foot what is not a
   place (the provider meters, the bell), the foot's places (Connections,
   Help, Settings) and, under a hairline, the workspace's mark; on a phone
   the same places stand in the tab bar at the foot.

   Calm, one look. A column 56 wide
   (the core's --mu-shell-rail): each place the nav item's 40 ghost key,
   its glyph 16 in ink-2, its name its tooltip, the current one on the
   key's "on" wash; 6 between keys (40 + 6 is the rail's step); 4 above
   the first place and 12 under the mark. Something there needs you: the
   amber notice dot; something new that needs nothing (an update ready):
   the dot in ink. A place with `menu` opens a core menu beside the rail,
   into the page, lined up with its key (Help: what's new, guides, the
   keyboard sheet, a report, feedback, a restart; More: the places the rail
   has no room for); a menu row that is new wears the core badge. A place
   with `opens` opens a layer of the host's instead (an app's bell, the same
   on every page). A layer opened never moves the lit place: what is lit is
   the page you are on. The workspace's mark is the switcher's mark-only
   key, its list opening beside it. The meters and the bell are slots: the
   host's (a notifications block's bell, its panel notched on the key).
   With `folds` it opens to its places' names, 56 to 240, by the key at its
   top or ⌘B (core-fold): the glyphs, the bell and the workspace's mark stay
   where they are and their names come out beside them, a count where the
   dot was, the meter with its words; the page beside it follows. An app
   shares one fold and its meters with every page (`NavRailShare`). Under
   the frame's 1144 it is icons alone.
   `openSize={208}` is a slimmer side for an app whose side holds more than
   places: its rows are 32 and 2 apart, open and folded, its glyphs on the
   same line in both. `over` stands above the places (the app's name, Find,
   the fold key at that row's end) and `under` below them (a person's own
   lists); each is told whether the side is open.
   A region only moves the meters: `loading` stands two 20 bones in their
   place in the core skeleton, `empty` (no provider yet) leaves it empty;
   the dots are data.
   On a phone (`form="phone"`) the rail is the core tab bar: the places
   that are not at the foot and not for a desk only, at most five, each
   with its short word where five share 320 (`fit`), a count turning
   amber when it waits on you. The foot's places, the meters, the bell
   and the mark are not in it: the host gives them their way on a phone
   (a place for a phone only, as Inbox stands in for the bell, and More,
   whose menu opens over the bar with its rows for a phone).

   Parts: core-key, core-icon, core-menu, core-badge, core-skeleton,
   core-float (useValue), core-fold, core-action, nav-item, tab-bar,
   workspace-switcher. */

import "../../core/tokens.css";
import "./nav-rail-block.css";
import {
  type ComponentProps,
  createContext,
  type ReactElement,
  type ReactNode,
  useContext,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import { useAction } from "../../core/action";
import { Badge } from "../../core/badge/Badge";
import { useLast, useValue } from "../../core/float";
import { SideFrame, SideOpen, useFold } from "../../core/fold";
import { Icon, type IconGlyph } from "../../core/icon/Icon";
import { PanelLeft } from "../../core/icon/icons";
import { Key } from "../../core/key/Key";
import { useWords } from "../../core/language";
import { Menu, MenuItem, MenuSeparator } from "../../core/menu/Menu";
import { Bone, Skeleton } from "../../core/skeleton/Skeleton";
import type { Pressable, Region } from "../../core/states";
import { NavItem, railFace } from "../../nav-item/NavItem";
import { TAB_BAR_MOST, TabBar, type TabBarItem } from "../../tab-bar/TabBar";
import { WorkspaceSwitcher, type WorkspaceSwitcherProps } from "../../workspace-switcher/WorkspaceSwitcher";

/** Where the rail is: the six words every block shares (core/states.ts Region). Only the meters' slot reads it. */
export type NavRailBlockRegion = Region;

/** One row of a place's menu (Help's): its words, its glyph, what it does. */
export type NavRailMenuRow = Pressable & {
  id: string;
  label: string;
  icon?: IconGlyph;
  /** The key that does the same ("?"), in a keycap at the row's end. */
  shortcut?: string;
  /** What stands at the row's end in ink-3: a version ("1.4.2"), a count. */
  end?: ReactNode;
  /** It is new: the core badge at the row's end, named by `labels.new`. */
  news?: boolean;
  /** A hairline before it: the start of a group. */
  group?: boolean;
  /** Shown in one form only: `desk` (the rail) or `phone` (the tab bar), as a place's: what the rail holds and the
   *  bar has no room for stands under More on a phone alone. */
  form?: "desk" | "phone";
  /** The page you are on is this row's: its words in ink with a tick, while its place is the lit one. */
  current?: boolean;
  /** Something there needs you: the amber dot at the row's end, and on the place whose menu holds it. */
  needsYou?: boolean;
  /** What it does, in place of the block's onPick: a row that carries its own way. */
  onPick?: () => unknown;
};

/** One place: a rail key at a desk, a tab on a phone. */
export type NavRailPlace = Pressable & {
  /** Its id: what `current` names. */
  id: string;
  /** Its name: the rail key's name and tip, the tab's word. */
  label: string;
  /** A shorter word for a phone's tab, where five places share 320 (the full label stays its name). */
  short?: string;
  /** Its glyph (an icon component): 16 in the rail, 20 in the tab bar. */
  icon: IconGlyph;
  /** Where it goes; left out, it is a key that calls onOpen (or opens its menu). */
  href?: string;
  /** Something there needs you: the amber dot; on a phone its count turns amber. */
  needsYou?: boolean;
  /** Something new there that needs nothing (an update ready): the dot in ink. `needsYou` wins. */
  news?: boolean;
  /** How many wait there: shown on its tab on a phone and beside its name in an open rail (icons alone show the dot). */
  count?: number;
  /** What a reader hears for the count ("2 waiting"). */
  countLabel?: string;
  /** At the rail's foot, after the meters and the bell (Connections, Help, Settings); never in a phone's bar. */
  foot?: boolean;
  /** Shown in one form only: `desk` (the rail; Usage when a phone shows Inbox) or `phone` (the tab bar; Inbox). */
  form?: "desk" | "phone";
  /** A menu in place of a page (Help, More): beside the rail at a desk, over the tab bar on a phone. A row picked runs
   *  its own onPick, else the block's with the place and the row. Opening it never moves the lit place. */
  menu?: readonly NavRailMenuRow[];
  /** A layer of your own in place of a page (a notifications block's panel), in both forms: given the place's key,
   *  return the layer with that key as its trigger. Opening it never moves the lit place. */
  opens?: (key: ReactElement) => ReactNode;
};

/** Its words: the rail's name, a needs-you dot's on a phone, a new menu row's badge, a refused open's, and the
 *  meters' wait (its name while they load, and what is said once they have). */
export type NavRailBlockLabels = {
  places?: string;
  needs?: string;
  new?: string;
  refused?: string;
  loading?: string;
  loaded?: string;
  /** The key at the rail's top: what a press does. */
  open?: string;
  fold?: string;
};

/** Its English: every word it shows, and the language pack's keys for "nav-rail-block". */
export const NAV_RAIL_BLOCK_LABELS: Required<NavRailBlockLabels> = {
  places: "Places",
  needs: "Your turn",
  new: "New",
  refused: "That didn't work. Nothing changed.",
  loading: "Loading usage",
  loaded: "Usage loaded",
  open: "Open the sidebar",
  fold: "Fold the sidebar",
};

/** How a rail opens to its places' names, and closes to their icons. */
export type NavRailFold = {
  /** It opens and closes: a key at its top, and the shortcut. Off, it is icons alone. */
  folds?: boolean;
  /** Icons alone, held by you (with onFoldedChange). */
  folded?: boolean;
  /** Icons alone at first: `true` (a remembered fold wins). */
  defaultFolded?: boolean;
  onFoldedChange?: (folded: boolean) => void;
  /** The shortcut, heard at the window: "mod+b" (⌘ on a Mac, Ctrl elsewhere). */
  foldKey?: string;
  /** The localStorage key it is remembered under; left out, nothing is. */
  foldStore?: string | false;
};

const Shared = createContext<
  NavRailFold &
    Pick<NavRailBlockProps, "meters"> & {
      /** New workspace, a row under the workspaces in the switcher. */
      onNewWorkspace?: () => void;
      /** Sign out, the last row in the switcher, and who is signed in. */
      onSignOut?: () => unknown;
      email?: string;
    }
>({});
/** What every rail under it shares, so each page of an app has the same side without saying so: whether it is open, and
 *  the meters at its foot. A rail's own props win. */
export const NavRailShare = Shared.Provider;
/** What is shared here (a page that would show the same meter itself leaves it to the rail). */
export const useNavRailShare = () => useContext(Shared);

type RailSlot = ReactNode | ((where: { open: boolean }) => ReactNode);

export type NavRailBlockProps = Omit<ComponentProps<"nav">, "children" | "title"> &
  NavRailFold & {
    /** The places, in order: the top ones first, then the foot's (`foot`). */
    places: readonly NavRailPlace[];
    /** Where the rail is; `done` by default. `loading` stands the meters' bones, `empty` leaves their slot empty. */
    region?: NavRailBlockRegion;
    /** A desk's rail (the default) or a phone's tab bar: the app frame tells it (its `rail` slot's `form`). */
    form?: "desk" | "phone";
    /** The place you are in, when you hold it (with onCurrentChange). */
    current?: string;
    /** The place you are in at first, then the rail holds it. */
    defaultCurrent?: string;
    /** Called with the place just pressed (a link's own navigation still runs). */
    onCurrentChange?: (id: string) => void;
    /** A place with no href and no menu pressed: the host opens it. A promise is waited out through the core's action. */
    onOpen?: (id: string) => unknown;
    /** A menu row picked: the place's id and the row's. */
    onPick?: (place: string, row: string) => unknown;
    /** Your router's link for a place with an href (the core key's `render`). */
    renderLink?: (place: NavRailPlace) => ReactElement;
    /** How wide it opens: 240, or 208 with every row 32 high and 2 apart, for a side that holds more than places. */
    openSize?: 240 | 208;
    /** What stands over the places (the app's name, a key that finds). Given as a function, it is told whether the side is
     *  open to its words. A desk only. */
    over?: RailSlot;
    /** What stands under the places, in the same column (a person's own lists), told the same. A desk only. */
    under?: RailSlot;
    /** The provider meters, at the top of the foot (a desk only). */
    meters?: ReactNode;
    /** The bell, after the meters (a desk only): a notifications block's bell and its panel. */
    bell?: ReactNode;
    /** The workspace's mark, under a hairline at the very foot: the switcher's props (it is drawn mark-only). */
    workspace?: Omit<WorkspaceSwitcherProps, "mark">;
    /** Its words. */
    labels?: NavRailBlockLabels;
    /** A refused open or pick (a throw or a refused promise) is handed back here; never rethrown. */
    onActionError?: (error: unknown) => unknown;
  };

/** A place's menu rows in this form: the ones for both, and this one's own. */
const rowsOf = (place: NavRailPlace, form: "desk" | "phone") =>
  (place.menu ?? []).filter((r) => r.form === undefined || r.form === form);

/** One rail: the places, the foot, the mark; on a phone, the tab bar. */
export function NavRailBlock(props: NavRailBlockProps) {
  const {
    places,
    region = "done",
    form = "desk",
    current,
    defaultCurrent = "",
    onCurrentChange,
    onOpen,
    onPick,
    renderLink,
    openSize = 240,
    over,
    under,
    meters,
    bell,
    workspace,
    labels,
    onActionError,
    folds,
    folded,
    defaultFolded = true,
    onFoldedChange,
    foldKey,
    foldStore,
    onNewWorkspace,
    onSignOut,
    email,
    className,
    ref,
    ...rest
  } = { ...useContext(Shared), ...props };
  const words = useWords("nav-rail-block", NAV_RAIL_BLOCK_LABELS, labels);
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  // a place pressed or a row picked runs through the core's action: the last one pressed wins, so the place that is lit
  // is the one asked for; a refusal is handed back
  const open = useLast(useAction(onOpen, { onError: onActionError, words: { failed: words.refused }, root }));
  const pick = useLast(
    useAction((place: string, row: NavRailMenuRow) => (row.onPick ? row.onPick() : onPick?.(place, row.id)), {
      onError: onActionError,
      words: { failed: words.refused },
      root,
    }),
    (place, row) => `${place} ${row.id}`,
  );
  // open to its names, where the frame has the room; closing, it keeps them until the side has travelled
  const { room, tell } = useContext(SideFrame);
  const canFold = !!folds && form === "desk" && room;
  const side = useFold({ root, folded, defaultFolded, onFoldedChange, foldKey, foldStore, off: !canFold });
  const isOpen = canFold && !side.folded;
  const wide = isOpen || (canFold && side.moving);
  // the frame hears it before paint, so what gives way to the open side never shows first
  useLayoutEffect(() => {
    tell?.(isOpen);
    return () => tell?.(false);
  }, [isOpen, tell]);
  const [here, setHere] = useValue(current, defaultCurrent, onCurrentChange);
  const press = (place: NavRailPlace) => {
    setHere(place.id);
    if (place.href == null) open.run(place.id);
  };

  // a place's own menu, its rows for this form: beside the rail into the page, or up from a phone's bar
  const menuOf = (place: NavRailPlace, trigger: ReactElement) => (
    <Menu
      trigger={trigger}
      side={form === "phone" ? "top" : "inline-end"}
      align={place.foot || form === "phone" ? "end" : "start"}
      aria-label={place.label}
    >
      {rowsOf(place, form).map((row, i) => [
        row.group && i > 0 ? <MenuSeparator key={`${row.id}-sep`} /> : null,
        <MenuItem
          key={row.id}
          data-goes={row.id}
          icon={row.icon ? <Icon icon={row.icon} size={16} /> : undefined}
          shortcut={row.shortcut}
          selected={row.current}
          end={
            row.needsYou ? <Badge tone="ask" label={words.needs} /> : row.news ? <Badge label={words.new} /> : row.end
          }
          disabled={row.disabled}
          reason={row.reason}
          onClick={() => pick.run(place.id, row)}
        >
          {row.label}
        </MenuItem>,
      ])}
    </Menu>
  );
  const asks = (place: NavRailPlace) => !!place.needsYou || rowsOf(place, form).some((r) => r.needsYou);

  if (form === "phone") {
    const shown = places.filter((p) => !p.foot && p.form !== "desk").slice(0, TAB_BAR_MOST);
    const byId = new Map(shown.map((p) => [p.id, p]));
    const items: TabBarItem[] = shown.map((p) => ({
      id: p.id,
      label: p.label,
      short: p.short === p.label ? undefined : p.short,
      icon: <Icon icon={p.icon} size={20} />,
      href: p.href,
      count: p.count,
      tone: asks(p) ? "ask" : "neutral",
      dot: (asks(p) || !!p.news) && !p.count,
      dotTone: asks(p) ? "ask" : "neutral",
      dotLabel: asks(p) ? words.needs : undefined,
      countLabel: p.countLabel,
      disabled: p.disabled,
      reason: p.reason,
      opens: p.opens ?? (p.menu ? (trigger) => menuOf(p, trigger) : undefined),
    }));
    return (
      <TabBar
        data-slot="nav-rail-block"
        {...(rest as Omit<ComponentProps<"nav">, "ref">)}
        ref={root}
        data-mu-system
        data-form="phone"
        data-region={region}
        className={cn("mu-nav-rail-block", className)}
        fit
        items={items}
        current={here}
        onCurrentChange={(id) => {
          const p = byId.get(id);
          if (p) press(p);
        }}
        renderLink={renderLink ? (item) => renderLink(byId.get(item.id) as NavRailPlace) : undefined}
        labels={{ nav: words.places }}
      />
    );
  }

  const desk = places.filter((p) => p.form !== "phone");
  const key = (place: NavRailPlace) => {
    if ((place.menu || place.opens) && !place.disabled) {
      // a menu, or a layer of the host's, beside the rail: the top's from its top, the foot's from its foot
      const trigger = (
        <Key
          {...railFace(wide, { ...place, icon: <Icon icon={place.icon} size={16} />, needsYou: asks(place) })}
          aria-current={here === place.id ? "page" : undefined}
        />
      );
      return <li key={place.id}>{place.opens ? place.opens(trigger) : menuOf(place, trigger)}</li>;
    }
    return (
      <li key={place.id} data-goes={place.id}>
        <NavItem
          icon={<Icon icon={place.icon} size={16} />}
          label={place.label}
          href={place.href}
          render={place.href != null && renderLink ? renderLink(place) : undefined}
          onOpen={place.href == null ? () => press(place) : undefined}
          onClick={place.href != null ? () => setHere(place.id) : undefined}
          current={here === place.id}
          count={place.count}
          countLabel={place.countLabel}
          needsYou={place.needsYou}
          news={place.news}
          disabled={place.disabled}
          reason={place.reason}
        />
      </li>
    );
  };
  const top = desk.filter((p) => !p.foot);
  const foot = desk.filter((p) => p.foot);
  const slot = (what: RailSlot) => (typeof what === "function" ? what({ open: wide }) : what);
  return (
    <nav
      data-slot="nav-rail-block"
      aria-label={words.places}
      {...rest}
      ref={root}
      data-mu-system
      data-form="desk"
      data-region={region}
      data-folds={canFold || undefined}
      data-open={isOpen || undefined}
      data-wide={wide || undefined}
      data-moves={side.moving || undefined}
      data-slim={openSize === 208 || undefined}
      className={cn("mu-nav-rail-block", className)}
    >
      <SideOpen.Provider value={wide}>
        {canFold && (
          <div className="mu-nav-rail-block-head">
            <Key
              size={40}
              intent="ghost"
              icon={<Icon icon={PanelLeft} size={16} />}
              label={isOpen ? words.fold : words.open}
              tipSide="inline-end"
              shortcut={side.signs}
              aria-expanded={isOpen}
              onClick={() => side.fold(isOpen)}
            />
          </div>
        )}
        {over != null && <div className="mu-nav-rail-block-over">{slot(over)}</div>}
        {top.length > 0 && <ul className="mu-nav-rail-block-places">{top.map(key)}</ul>}
        {under != null && <div className="mu-nav-rail-block-under">{slot(under)}</div>}
        <ul className="mu-nav-rail-block-places" data-foot>
          {/* the meters' slot: one core skeleton, their bones while the rail loads (it holds them its least time and says
            when they land), nothing before a provider (empty) */}
          {(region === "loading" || (region !== "empty" && meters != null)) && (
            <li className="mu-nav-rail-block-meters">
              <Skeleton
                ready={region !== "loading"}
                label={words.loading}
                labels={{ loading: words.loading, loaded: words.loaded }}
                shape={
                  <span className="mu-nav-rail-block-meter-col">
                    <span className="mu-nav-rail-block-bone">
                      <Bone kind="circle" width={20} height={20} />
                    </span>
                    <span className="mu-nav-rail-block-bone">
                      <Bone kind="circle" width={20} height={20} />
                    </span>
                  </span>
                }
              >
                {region === "loading" ? null : <span className="mu-nav-rail-block-meter-col">{meters}</span>}
              </Skeleton>
            </li>
          )}
          {bell != null && <li>{bell}</li>}
          {foot.map(key)}
          {workspace && (
            <li className="mu-nav-rail-block-mark">
              <span className="mu-nav-rail-block-hair" aria-hidden />
              <WorkspaceSwitcher
                onCreate={onNewWorkspace}
                onSignOut={onSignOut}
                email={email}
                {...workspace}
                mark={!wide}
              />
            </li>
          )}
        </ul>
      </SideOpen.Provider>
    </nav>
  );
}
