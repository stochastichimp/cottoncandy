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
   keyboard sheet, a report, feedback, a restart); a menu row that is new
   wears the core badge. The workspace's mark is the switcher's mark-only
   key, its list opening beside it. The meters and the bell are slots: the
   host's (a notifications block's bell, its panel notched on the key).
   A region only moves the meters: `loading` stands two 20 bones in their
   place in the core skeleton, `empty` (no provider yet) leaves it empty;
   the dots are data.
   On a phone (`form="phone"`) the rail is the core tab bar: the places
   that are not at the foot and not for a desk only, at most five, each
   with its short word where five share 320 (`fit`), a count turning
   amber when it waits on you. The foot's places, the meters, the bell
   and the mark are not in it: the host gives them their way on a phone
   (a place for a phone only, as Inbox stands in for the bell, or a More
   place that opens the app frame's list sheet).

   Parts: core-key, core-icon, core-menu, core-badge, core-skeleton,
   core-float (useValue), core-action, nav-item, tab-bar,
   workspace-switcher. */

import "../../core/tokens.css";
import "./nav-rail-block.css";
import { type ComponentProps, type ReactElement, type ReactNode, useImperativeHandle, useRef } from "react";
import { cn } from "@/lib/utils";
import { useAction } from "../../core/action";
import { Badge } from "../../core/badge/Badge";
import { useValue } from "../../core/float";
import { Icon, type IconGlyph } from "../../core/icon/Icon";
import { Key } from "../../core/key/Key";
import { useWords } from "../../core/language";
import { Menu, MenuItem, MenuSeparator } from "../../core/menu/Menu";
import { Bone, Skeleton } from "../../core/skeleton/Skeleton";
import type { Pressable, Region } from "../../core/states";
import { NavItem } from "../../nav-item/NavItem";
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
  /** How many wait there: shown on its tab on a phone (the rail shows the dot only). */
  count?: number;
  /** What a reader hears for the count ("2 waiting"). */
  countLabel?: string;
  /** At the rail's foot, after the meters and the bell (Connections, Help, Settings); never in a phone's bar. */
  foot?: boolean;
  /** Shown in one form only: `desk` (the rail; Usage when a phone shows Inbox) or `phone` (the tab bar; Inbox). */
  form?: "desk" | "phone";
  /** A menu beside the rail in place of a page (Help): its rows. A row picked calls onPick with the place and the row. */
  menu?: readonly NavRailMenuRow[];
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
};

/** Its English: every word it shows, and the language pack's keys for "nav-rail-block". */
export const NAV_RAIL_BLOCK_LABELS: Required<NavRailBlockLabels> = {
  places: "Places",
  needs: "Your turn",
  new: "New",
  refused: "That didn't work. Nothing changed.",
  loading: "Loading usage",
  loaded: "Usage loaded",
};

export type NavRailBlockProps = Omit<ComponentProps<"nav">, "children" | "title"> & {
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

/** One rail: the places, the foot, the mark; on a phone, the tab bar. */
export function NavRailBlock({
  places,
  region = "done",
  form = "desk",
  current,
  defaultCurrent = "",
  onCurrentChange,
  onOpen,
  onPick,
  renderLink,
  meters,
  bell,
  workspace,
  labels,
  onActionError,
  className,
  ref,
  ...rest
}: NavRailBlockProps) {
  const words = useWords("nav-rail-block", NAV_RAIL_BLOCK_LABELS, labels);
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  // a place pressed or a row picked runs through the core's action: one out at a time, a refusal handed back
  const open = useAction(onOpen, { onError: onActionError, words: { failed: words.refused }, root });
  const pick = useAction(onPick, { onError: onActionError, words: { failed: words.refused }, root });
  const [here, setHere] = useValue(current, defaultCurrent, onCurrentChange);
  const press = (place: NavRailPlace) => {
    setHere(place.id);
    if (place.href == null) open.run(place.id);
  };

  if (form === "phone") {
    const shown = places.filter((p) => !p.foot && p.form !== "desk").slice(0, TAB_BAR_MOST);
    const byId = new Map(shown.map((p) => [p.id, p]));
    const items: TabBarItem[] = shown.map((p) => ({
      id: p.id,
      label: p.label,
      short: p.short,
      icon: <Icon icon={p.icon} size={20} />,
      href: p.href,
      count: p.count,
      tone: p.needsYou ? "ask" : "neutral",
      dot: (!!p.needsYou || !!p.news) && !p.count,
      dotTone: p.needsYou ? "ask" : "neutral",
      dotLabel: p.needsYou ? words.needs : undefined,
      countLabel: p.countLabel,
      disabled: p.disabled,
      reason: p.reason,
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
    if (place.menu) {
      // a menu beside the rail, into the page, lined up with its key: the top's from its top, the foot's from its foot
      const rows = place.menu;
      return (
        <li key={place.id}>
          <Menu
            trigger={
              <Key
                intent="ghost"
                size={40}
                icon={<Icon icon={place.icon} size={16} />}
                label={place.label}
                dot={place.needsYou ? "ask" : !!place.news}
                disabled={place.disabled}
                reason={place.reason}
              />
            }
            side="inline-end"
            align={place.foot ? "end" : "start"}
            aria-label={place.label}
          >
            {rows.map((row, i) => [
              row.group && i > 0 ? <MenuSeparator key={`${row.id}-sep`} /> : null,
              <MenuItem
                key={row.id}
                icon={row.icon ? <Icon icon={row.icon} size={16} /> : undefined}
                shortcut={row.shortcut}
                end={row.news ? <Badge label={words.new} /> : row.end}
                disabled={row.disabled}
                reason={row.reason}
                onClick={() => pick.run(place.id, row.id)}
              >
                {row.label}
              </MenuItem>,
            ])}
          </Menu>
        </li>
      );
    }
    return (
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
  };
  const top = desk.filter((p) => !p.foot);
  const foot = desk.filter((p) => p.foot);
  return (
    <nav
      data-slot="nav-rail-block"
      aria-label={words.places}
      {...rest}
      ref={root}
      data-mu-system
      data-form="desk"
      data-region={region}
      className={cn("mu-nav-rail-block", className)}
    >
      {top.length > 0 && <ul className="mu-nav-rail-block-places">{top.map(key)}</ul>}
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
            <WorkspaceSwitcher {...workspace} mark />
          </li>
        )}
      </ul>
    </nav>
  );
}
