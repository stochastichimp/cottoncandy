"use client";
// @mu-release 1.0.0

/* ══ Settings layout ═════════════════════════════════════════════
   Find a setting by its job and change it in place, each change saved or put back.

   The settings screen's own parts, laid into the app frame's two slots. In the list's 320 stands the nav
   (`SettingsLayoutNav`): the title (20/28 at 600) with the Yours · Workspace switch beside it (a core segmented at 28,
   so you see whose settings these are before you scroll), the search (a 32 search field, 12 under them, 8 in from the
   list's sides), then the pages grouped by job, each group a core section head over core rows of 32, each a link (a 16
   glyph or a 24 face). Typing searches both sets at once: the hits stand under a head for each set with its count,
   each naming the page it lives on; nothing found says so, with Clear search. In the page's place stands this block:
   the page column, 760 at most (the core's --mu-shell-page), 24 in at a desk and 16 on a phone, its title row (24/28
   at 600, the page's one key at its end), a 13/18 line in ink-3 on what the page holds, then the page's groups, 24
   apart: a slot, so any page block sits in it. On a phone the title row gives way to the phone's bar (its key stays,
   at the row's end), and with no page open the nav itself is the page. The path row (`SettingsLayoutPath`, a core
   breadcrumb: Settings › Yours › General) and Close with Esc (`SettingsLayoutClose`) go in the top bar's page part and
   end.

   Settings save on change: `useSettingSave` shows the new value at once with the row's busy face, and a refusal puts
   it back and says so in the row with Try again. Identity fields save together: the core save bar (`save`) floats at
   the column's foot with the count, Saving…, the refusal's reason, and Saved.

   `head="large"` sets the line under the title at 14/20, for a page that leads with its title (the title is 24/28 on
   every page). `aside` is the page's right panel: 336 (the sm width and 16) at the page's end, a hairline at its start,
   the page's full height, holding what the page reads beside its groups (the next invoice, an open delivery); under
   960 of the page it stands under the groups, the hairline above it.

   `tabs` splits one page into sections (Profile, Security, Notifications, Billing), the page's groups the slot for the
   one open (`tab`, `onTabChange`). `nav="tabs"` (the default) sets the core page tabs between the head and the
   groups, 24 under the line and 24 over the groups; on a phone they scroll sideways with the core's fade at the end.
   `nav="side"` sets them as a list at the head's left edge, as wide as its longest name (200 to 320), rows of 32
   (44 to a finger), its words on the head's edge, the groups 32 beside it in a column of the page's 760, so the page
   grows by the list; on a phone the list is the page, and a row pushes its section in place of the list, with a Back key (32, quiet) at its top that
   returns to it.

   A block: typed data in, callbacks out (onNavigate, onScopeChange, onSearch), the page a slot. No fetch, no router,
   no store, nothing set globally. Where the page is (`region`): `loading` stands the page's bones (a title line, its
   line, a group, another) under the nav; `empty` is the nav finding nothing; the run words keep the page (the save
   bar says where a save stands); a failed load (`loadFailed`) says so with its code and Try again. Calm, one look.

   Parts: core-segmented, core-row, core-section-head, core-skeleton, core-save-bar, core-key, core-icon,
   core-action, core-float, core-input, core-language, core-tabs, search-field, breadcrumb, empty-view. */

import "../../core/tokens.css";
import "./settings-layout-block.css";
import {
  type ComponentProps,
  type ReactNode,
  type RefObject,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { Breadcrumb, type BreadcrumbCrumb } from "../../breadcrumb/Breadcrumb";
import { useAction } from "../../core/action";
import { useLast, useValue } from "../../core/float";
import { Icon } from "../../core/icon/Icon";
import { ChevronLeft, CloudOff, Search, X } from "../../core/icon/icons";
import { focusBy, keyTaken } from "../../core/input";
import { Key } from "../../core/key/Key";
import { fill, useWords } from "../../core/language";
import { Row } from "../../core/row/Row";
import { SaveBar, type SaveBarProps } from "../../core/save-bar/SaveBar";
import { ScrollArea } from "../../core/scroll-area/ScrollArea";
import { SectionHead } from "../../core/section-head/SectionHead";
import { Segmented } from "../../core/segmented/Segmented";
import { Bone, Skeleton } from "../../core/skeleton/Skeleton";
import type { Pressable, Region } from "../../core/states";
import { Tab, TabList, TabPanel, Tabs } from "../../core/tabs/Tabs";
import { UNSEEN } from "../../core/unseen";
import { EmptyView } from "../../empty-view/EmptyView";
import { SearchField } from "../../search-field/SearchField";

/** Where the region is: the six words every block shares (core/states.ts Region); it rests on `done`. */
export type SettingsLayoutBlockRegion = Region;

/** Whose settings: your own, or the workspace's. */
export type SettingsScope = "yours" | "workspace";

/** One setting on a page, found by the search: its words, and its own glyph if it has one. */
export type SettingsLayoutSetting = { id: string; label: string; icon?: ReactNode; href?: string };

/** One page of settings in the nav: its words, a 16 glyph or a 24 face, its address (every row is a link: with none,
 *  its anchor, and a plain press is your onNavigate), and
 *  the settings on it the search can find. Off with its reason when a person may not open it. */
export type SettingsLayoutPage = Pressable & {
  id: string;
  label: string;
  icon?: ReactNode;
  /** The icon is a 24 face (an agent's), not a 16 glyph. */
  face?: boolean;
  href?: string;
  settings?: readonly SettingsLayoutSetting[];
  /** A count at the row's end, in the host's words ("2", "6"). */
  count?: ReactNode;
};

/** A group of pages by job (Agents, Team, Safety); the first may go untitled. */
export type SettingsLayoutGroup = { id: string; title?: string; pages: readonly SettingsLayoutPage[] };

/** The two sets of pages, yours and the workspace's. */
export type SettingsLayoutData = Readonly<Record<SettingsScope, readonly SettingsLayoutGroup[]>>;

/** One search hit, when the host searches: the set, the page and, if it is one setting, which. */
export type SettingsLayoutHit = { scope: SettingsScope; page: string; setting?: string };

/** Its words; a pack gives them as "settings-layout-block" (core-language). */
export type SettingsLayoutBlockLabels = {
  title?: string;
  scope?: string;
  yours?: string;
  workspace?: string;
  find?: string;
  noMatch?: string;
  clear?: string;
  where?: string;
  close?: string;
  loadFailed?: string;
  retry?: string;
  rolledBack?: string;
  sections?: string;
  back?: string;
};

export const SETTINGS_LAYOUT_BLOCK_LABELS: Required<SettingsLayoutBlockLabels> = {
  title: "Settings",
  scope: "Whose settings",
  yours: "Yours",
  workspace: "Workspace",
  find: "Find a setting",
  noMatch: "No setting matches “{query}”",
  clear: "Clear search",
  where: "{group} › {page}",
  close: "Close settings (Esc)",
  loadFailed: "Couldn't load this page",
  retry: "Try again",
  rolledBack: "Couldn't save the change. It's back to how it was.",
  sections: "Sections",
  back: "Back",
};

/** One section of a page split by `tabs`: its words, and a 16 glyph for the side list. */
export type SettingsLayoutTab = { id: string; label: string; icon?: ReactNode };

/** What the nav and the page share: the pages, whose they are, which is open, and the search. */
export type SettingsLayoutNavProps = {
  /** The pages, yours and the workspace's, grouped by job. */
  data: SettingsLayoutData;
  /** Whose settings the nav lists, held by you (with onScopeChange) or by the nav; yours at first. */
  scope?: SettingsScope;
  defaultScope?: SettingsScope;
  onScopeChange?: (scope: SettingsScope) => void;
  /** The open page's id: its row is current. Left out (or "") on a phone, the nav is the page. */
  at?: string;
  /** A row with no address pressed, or a hit: open that page (and that setting). A promise keeps it busy; a refusal
   *  is said and handed to onActionError. */
  onNavigate?: (page: string, setting?: string) => unknown;
  /** What is typed in the search, held by you (with onSearch) or by the nav. */
  query?: string;
  defaultQuery?: string;
  /** Every change to the search, and "" when it is cleared. */
  onQueryChange?: (query: string) => void;
  /** Enter in the search: search for what is typed (your own search, if you have one). */
  onSearch?: (query: string) => void;
  /** The host's own hits for the search; left out, the nav finds them in `data` (pages and their settings). */
  hits?: readonly SettingsLayoutHit[];
  /** A line under "No setting matches": where else it may be. */
  searchHint?: ReactNode;
  labels?: SettingsLayoutBlockLabels;
  /** A refused open is handed back here; never rethrown. */
  onActionError?: (error: unknown) => unknown;
};

const NONE: readonly SettingsLayoutGroup[] = [];
const fold = (s: string) => s.toLocaleLowerCase();
const other = (s: SettingsScope): SettingsScope => (s === "yours" ? "workspace" : "yours");
const pagesOf = (data: SettingsLayoutData, scope: SettingsScope) => (data[scope] ?? NONE).flatMap((g) => g.pages);

/* the hits for what is typed: every setting and page in both sets whose words hold it, each set's pages in order */
function find(data: SettingsLayoutData, query: string): SettingsLayoutHit[] {
  const q = fold(query.trim());
  if (!q) return [];
  const out: SettingsLayoutHit[] = [];
  for (const scope of ["yours", "workspace"] as const)
    for (const g of data[scope] ?? NONE)
      for (const p of g.pages) {
        // a setting found names its page, so the page itself is listed only when none of its settings is
        const settings = (p.settings ?? []).filter((s) => fold(s.label).includes(q));
        if (!settings.length && fold(p.label).includes(q)) out.push({ scope, page: p.id });
        for (const s of settings) out.push({ scope, page: p.id, setting: s.id });
      }
  return out;
}

export type SettingsLayoutNavOwnProps = SettingsLayoutNavProps &
  Omit<ComponentProps<"div">, "children"> & {
    /** `empty`: it says nothing matched the search, whatever it found. */
    region?: SettingsLayoutBlockRegion;
    /** Its title's heading level (2). */
    level?: 2 | 3;
    /** Drawn as the phone's page: no title (the phone's bar says it), the switch across the column. */
    inPage?: boolean;
    /** The product's lockup (its mark and name) at the list's top in place of the title, which stays for a reader. */
    brand?: ReactNode;
    /** `false`: no search in the list (the host puts it in the top row, holding `query`). */
    search?: boolean;
  };

/** The settings nav: the title and Yours · Workspace, the search, and the pages by job (or the search's hits). It
 *  goes in the app frame's list; on a phone the page block draws it as the page when none is open. */
export function SettingsLayoutNav({
  data,
  scope,
  defaultScope = "yours",
  onScopeChange,
  at,
  onNavigate,
  query,
  defaultQuery = "",
  onQueryChange,
  onSearch,
  hits,
  searchHint,
  labels,
  onActionError,
  region = "done",
  level = 2,
  inPage,
  brand,
  search = true,
  className,
  ...rest
}: SettingsLayoutNavOwnProps) {
  const words = useWords("settings-layout-block", SETTINGS_LAYOUT_BLOCK_LABELS, labels);
  const [whose, setWhose] = useValue<SettingsScope>(scope, defaultScope, onScopeChange);
  const [typed, setTyped] = useValue<string>(query, defaultQuery, onQueryChange);
  const go = useLast(useAction(onNavigate, { onError: onActionError }), (page, setting) => `${page} ${setting}`);
  const H = `h${level}` as "h2";
  const head = level === 2 ? 3 : 4;
  const searching = typed.trim() !== "";
  const found = useMemo(() => (searching ? (hits ?? find(data, typed)) : []), [searching, hits, data, typed]);
  const scopeName = { yours: words.yours, workspace: words.workspace };

  // a row is a link: the page's own address, or its anchor with the host's move on a plain press (a new tab still
  // opens); the row writes its words into it
  const link = (label: string, href: string | undefined, page: string, setting?: string) => (
    <a
      href={href ?? `#${setting ?? page}`}
      onClick={
        href
          ? undefined
          : (e) => {
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
              e.preventDefault();
              void go.run(page, setting);
            }
      }
    >
      {label}
    </a>
  );

  let body: ReactNode;
  if (searching && (region === "empty" || found.length === 0))
    body = (
      <EmptyView
        icon={<Icon icon={Search} size={20} />}
        align="start"
        title={fill(words.noMatch, { query: typed.trim() })}
        hint={searchHint}
        action={{ label: words.clear, onAction: () => setTyped("") }}
      />
    );
  else if (searching)
    body = (["yours", "workspace"] as const).map((s) => {
      const mine = found.filter((h) => h.scope === s);
      if (!mine.length) return null;
      return (
        <section key={s} className="mu-settings-layout-block-nav-group" aria-label={scopeName[s]}>
          <SectionHead name={scopeName[s]} count={mine.length} level={head} />
          {mine.map((h) => {
            const group = (data[s] ?? NONE).find((g) => g.pages.some((p) => p.id === h.page));
            const page = group?.pages.find((p) => p.id === h.page);
            if (!group || !page) return null;
            const setting = h.setting ? page.settings?.find((x) => x.id === h.setting) : undefined;
            return (
              <Row
                key={`${h.page}:${h.setting ?? ""}`}
                size={36}
                leadSize={16}
                lead={setting?.icon ?? page.icon}
                description={
                  page.disabled
                    ? page.reason
                    : group.title
                      ? fill(words.where, { group: group.title, page: page.label })
                      : page.label
                }
                disabled={page.disabled}
                render={
                  page.disabled
                    ? undefined
                    : link(setting?.label ?? page.label, setting?.href ?? page.href, h.page, h.setting)
                }
              >
                {setting?.label ?? page.label}
              </Row>
            );
          })}
        </section>
      );
    });
  else
    body = (data[whose] ?? NONE).map((g) => (
      <section key={g.id} className="mu-settings-layout-block-nav-group" aria-label={g.title ?? scopeName[whose]}>
        {g.title && <SectionHead name={g.title} level={head} />}
        {g.pages.map((p) => (
          <Row
            key={p.id}
            size={32}
            leadSize={p.face ? 24 : 16}
            lead={p.icon}
            current={at === p.id}
            description={p.disabled ? p.reason : undefined}
            disabled={p.disabled}
            trail={p.count != null ? <span className="mu-settings-layout-block-nav-count">{p.count}</span> : undefined}
            render={p.disabled ? undefined : link(p.label, p.href, p.id)}
          >
            {p.label}
          </Row>
        ))}
      </section>
    ));

  return (
    <div
      data-slot="settings-layout-nav"
      {...rest}
      data-mu-system
      data-in-page={inPage || undefined}
      data-busy={go.busy || undefined}
      aria-busy={go.busy || undefined}
      className={cn("mu-settings-layout-block-nav", className)}
    >
      {brand != null && !inPage && <div className="mu-settings-layout-block-nav-brand">{brand}</div>}
      <div className="mu-settings-layout-block-nav-head" data-brand={(brand != null && !inPage) || undefined}>
        {!inPage && <H className={cn("mu-settings-layout-block-nav-title", brand != null && UNSEEN)}>{words.title}</H>}
        <Segmented
          label={words.scope}
          size={inPage ? 36 : 28}
          fill={inPage}
          value={whose}
          onValueChange={(v) => setWhose(v as SettingsScope)}
          options={[
            { value: "yours", children: words.yours },
            { value: "workspace", children: words.workspace },
          ]}
        />
      </div>
      {search && (
        <div className="mu-settings-layout-block-nav-search">
          <SearchField
            size={inPage ? 36 : 32}
            placeholder={words.find}
            aria-label={words.find}
            landmark={false}
            shortcut={false}
            value={typed}
            onValueChange={setTyped}
            onSearch={onSearch}
          />
        </div>
      )}
      <ScrollArea className="mu-settings-layout-block-nav-scroll" fade={false} stop={false}>
        <nav className="mu-settings-layout-block-nav-body" aria-label={words.title}>
          {body}
        </nav>
      </ScrollArea>
    </div>
  );
}

/** The path row's crumbs, for the top bar's page part: Settings › Yours › General (› a page inside it). */
export type SettingsLayoutPathProps = Omit<ComponentProps<"nav">, "children" | "ref"> & {
  data: SettingsLayoutData;
  scope: SettingsScope;
  /** The open page's id; left out, the path is Settings alone (the nav). */
  at?: string;
  /** Pages inside the open one (a provider's own page), the last the current. */
  inside?: readonly { id: string; label: string; href?: string }[];
  /** A crumb pressed: "" for Settings (the nav), the set's first page for Yours or Workspace, else the page's id (a
   *  crumb inside it, its own id). Your router moves; a crumb's link still opens in a new tab. */
  onNavigate?: (page: string) => void;
  /** Settings' own address (the nav), for its crumb's link and any crumb with none of its own. */
  href?: string;
  labels?: SettingsLayoutBlockLabels;
};

/** The path in the top row: where a deep page is, each crumb one press back up. */
export function SettingsLayoutPath({
  data,
  scope,
  at,
  inside = [],
  onNavigate,
  href = "#settings",
  labels,
  ...rest
}: SettingsLayoutPathProps) {
  const words = useWords("settings-layout-block", SETTINGS_LAYOUT_BLOCK_LABELS, labels);
  // the open page stays open while the nav lists the other set: its own set names the path
  const home = at && !pagesOf(data, scope).some((p) => p.id === at) ? other(scope) : scope;
  const page = at ? pagesOf(data, home).find((p) => p.id === at) : undefined;
  const first = pagesOf(data, home)[0];
  const crumb = (key: string, id: string, label: string, to: string): BreadcrumbCrumb => ({
    id: key,
    label,
    href: to,
    onClick: onNavigate
      ? (e) => {
          e.preventDefault();
          onNavigate(id);
        }
      : undefined,
  });
  const all = [crumb("settings", "", words.title, href)];
  if (page) {
    all.push(crumb("scope", first?.id ?? "", words[home], first?.href ?? href));
    all.push(crumb(`page:${page.id}`, page.id, page.label, page.href ?? href));
    for (const t of inside) all.push(crumb(`inside:${t.id}`, t.id, t.label, t.href ?? href));
  }
  const current = all.pop();
  return <Breadcrumb {...rest} parents={all} current={current?.label ?? words.title} />;
}

/** Close settings: the top row's × at a desk, and Esc anywhere a key is free (never in a field or under a layer). */
export function SettingsLayoutClose({
  onClose,
  labels,
  onActionError,
}: {
  onClose: () => unknown;
  labels?: SettingsLayoutBlockLabels;
  onActionError?: (error: unknown) => unknown;
}) {
  const words = useWords("settings-layout-block", SETTINGS_LAYOUT_BLOCK_LABELS, labels);
  const close = useAction(onClose, { onError: onActionError });
  const run = close.run;
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (keyTaken(e) || e.key !== "Escape") return;
      void run();
    };
    addEventListener("keydown", k);
    return () => removeEventListener("keydown", k);
  }, [run]);
  return (
    <Key
      intent="ghost"
      size={28}
      icon={<Icon icon={X} size={14} />}
      label={words.close}
      busy={close.busy}
      onClick={() => void run()}
    />
  );
}

/** One setting saved the moment it changes: the new value shows at once with the row's busy face while the host's
 *  promise is out; a refusal puts it back and says so (`error`), with `retry` for the row's Try again. Hand `busy`,
 *  `error` and `retry` to the settings row, and `value` and `set` to its control. */
export function useSettingSave<T>(
  value: T,
  onChange: ((next: T) => unknown) | undefined,
  options: {
    /** What the row says once it is back (the block's "Couldn't save the change…" by default). */
    failed?: string;
    onActionError?: (error: unknown) => unknown;
    root?: RefObject<Element | null>;
    labels?: SettingsLayoutBlockLabels;
  } = {},
) {
  const words = useWords("settings-layout-block", SETTINGS_LAYOUT_BLOCK_LABELS, options.labels);
  const said = options.failed ?? words.rolledBack;
  const save = useAction(onChange, { onError: options.onActionError, words: { failed: said }, root: options.root });
  const [asked, setAsked] = useState<{ value: T } | null>(null);
  const set = (next: T) => {
    if (save.busy) return;
    setAsked({ value: next });
    void save.run(next);
  };
  return {
    /** What the control shows: the asked value while it saves, else yours (so a refused one is back as it was). */
    value: save.busy && asked ? asked.value : value,
    busy: save.busy,
    error: save.failed ? said : undefined,
    set,
    retry: () => {
      if (asked) set(asked.value);
    },
  };
}

/** A settings page's head: its title row (24/28 at 600, the page's one key at its end) and its line (13/18, ink-3).
 *  The page column draws it from `title`, `lede` and `end`; a page block that brings its own head (its title changes
 *  with what it shows) draws this, so every page's head is the same. On a phone frame the title gives way to the
 *  phone's bar, and the key ends the line that is left, never one of its own: the count's, else its own line's. A page
 *  whose groups follow gives the key to the first one's header (`moves` here, `pageEnd` there). */
export function SettingsLayoutHead({
  title,
  lede,
  end,
  eyebrow,
  ledeEnd,
  count,
  moves,
  level = 1,
}: {
  title?: ReactNode;
  lede?: ReactNode;
  end?: ReactNode;
  /** A small line over the title: where the page is ("Workspace · Billing"). */
  eyebrow?: ReactNode;
  /** At the line's end: a quiet link out (Billing help). */
  ledeEnd?: ReactNode;
  /** On a phone, at the start of the key's line: how many there are ("12 categories"). */
  count?: ReactNode;
  /** On a phone the key is on the first group's header (its `pageEnd`), so the head gives it up. */
  moves?: boolean;
  level?: 1 | 2 | 3;
}) {
  const H = `h${level}` as "h1";
  const line = lede != null && <p className="mu-settings-layout-block-lede">{lede}</p>;
  const head = (title != null || end) && (
    <div
      className="mu-settings-layout-block-head"
      data-key={!!end || undefined}
      data-moves={(!!end && moves) || undefined}
    >
      {title != null && (
        <H className="mu-settings-layout-block-title" dir="auto">
          {title}
        </H>
      )}
      {end && count != null && <span className="mu-settings-layout-block-count">{count}</span>}
      {end && <div className="mu-settings-layout-block-end">{end}</div>}
    </div>
  );
  return (
    <>
      {eyebrow != null && title != null && <p className="mu-settings-layout-block-eyebrow">{eyebrow}</p>}
      {end && !moves && count == null && line && ledeEnd == null ? (
        // on a phone the two share a line: its words, then the key
        <div className="mu-settings-layout-block-beside">
          {head}
          {line}
        </div>
      ) : (
        <>
          {head}
          {ledeEnd == null
            ? line
            : line && (
                <div className="mu-settings-layout-block-lede-row">
                  {line}
                  <span className="mu-settings-layout-block-lede-end">{ledeEnd}</span>
                </div>
              )}
        </>
      )}
    </>
  );
}

export function SettingsLayoutBones() {
  return (
    <div className="mu-settings-layout-block-bones">
      <Bone kind="line" width={180} />
      <Bone kind="line-sm" width={360} />
      <Bone kind="block" width="100%" height={248} />
      <Bone kind="line" width={140} />
      <Bone kind="block" width="100%" height={124} />
    </div>
  );
}

export type SettingsLayoutBlockProps = Omit<ComponentProps<"section">, "children" | "title"> &
  SettingsLayoutNavProps & {
    /** The page's title (24/28 at 600); left out when the page block brings its own head. */
    title?: ReactNode;
    /** A line under the title on what the page holds (13/18, ink-3). */
    lede?: ReactNode;
    /** The title row's end: the page's one key ("Your own provider"). On a phone it stays, at the row's end. */
    end?: ReactNode;
    /** On a phone, at the start of that key's line: how many the page holds ("12 categories"). */
    count?: ReactNode;
    /** The page: its groups, or a page block. */
    children?: ReactNode;
    /** Where the page is; `done` by default. `loading` stands its bones, `empty` is the nav finding nothing. */
    region?: SettingsLayoutBlockRegion;
    /** The page's load failed: the empty view says so, with its code and Try again, in the page's place. */
    loadFailed?: boolean;
    loadCode?: string;
    onRetry?: () => unknown;
    /** Fields that save together (a profile): the core save bar at the column's foot. */
    save?: Pick<SaveBarProps, "count" | "onSave" | "onDiscard" | "disabled" | "reason" | "labels">;
    /** It can be read, not changed: written on the root for the rows inside. */
    readOnly?: boolean;
    /** The page title's heading level (1: the page's own). */
    level?: 1 | 2 | 3;
    /** The title row's size: the title is 24/28 on every page, its line 13/18 (`page`, by default) or 14/20 (`large`),
     *  for a page that leads with its title (Plan and billing). */
    head?: "page" | "large";
    /** A small line over the title: where the page is ("Workspace · Billing"). */
    eyebrow?: ReactNode;
    /** At the lede's end: a quiet link out ("Billing help"). */
    ledeEnd?: ReactNode;
    /** The page's right panel (336 at a desk, a hairline at its start, the page's full height): what the page reads
     *  beside its groups (the next invoice, an open delivery). Under 960 of the page it stands under the groups. */
    aside?: ReactNode;
    /** The page's sections (Profile, Security, Notifications, Billing): the groups (children) are the open one's. */
    tabs?: readonly SettingsLayoutTab[];
    /** The open section's id, held by you (with onTabChange) or by the block; the first at first. */
    tab?: string;
    defaultTab?: string;
    /** A section picked. */
    onTabChange?: (tab: string) => void;
    /** How the sections are reached: `tabs` (the default), the core page tabs under the head; `side`, a list at the
     *  head's left edge, which on a phone is the page and pushes the section in its place, with Back. */
    nav?: "tabs" | "side";
    /** With `nav="side"` on a phone: the section is pushed in place of the list, held by you (with
     *  onShowPanelChange) or by the block; the list at first. */
    showPanel?: boolean;
    defaultShowPanel?: boolean;
    onShowPanelChange?: (shown: boolean) => void;
    /** `false`: your app's own bar draws the way back on a phone (it sets `showPanel` false), so no Back key stands
     *  over the section. */
    backKey?: boolean;
  };

/** The settings page column: title row, line and the page's groups (a slot), the save bar; on a phone with no page
 *  open, the nav as the page. */
export function SettingsLayoutBlock({
  data,
  scope,
  defaultScope,
  onScopeChange,
  at,
  onNavigate,
  query,
  defaultQuery,
  onQueryChange,
  onSearch,
  hits,
  searchHint,
  labels,
  onActionError,
  title,
  lede,
  end,
  count,
  children,
  region = "done",
  loadFailed,
  loadCode,
  onRetry,
  save,
  readOnly,
  level = 1,
  head = "page",
  aside,
  eyebrow,
  ledeEnd,
  tabs,
  tab,
  defaultTab,
  onTabChange,
  nav = "tabs",
  showPanel,
  defaultShowPanel = false,
  onShowPanelChange,
  backKey = true,
  className,
  ref,
  ...rest
}: SettingsLayoutBlockProps) {
  const words = useWords("settings-layout-block", SETTINGS_LAYOUT_BLOCK_LABELS, labels);
  const [open, setOpen] = useValue<string>(tab, defaultTab ?? tabs?.[0]?.id ?? "", onTabChange);
  const [pushed, setPushed] = useValue<boolean>(showPanel, defaultShowPanel, onShowPanelChange);
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  // another page or section begins at its top, wherever the last one was left
  const begun = `${at} ${open} ${pushed}`;
  const seen = useRef(begun);
  useLayoutEffect(() => {
    if (seen.current === begun) return;
    seen.current = begun;
    const main = root.current?.closest("main");
    if (main) main.scrollTop = 0;
  }, [begun]);
  const back = useRef<HTMLButtonElement | HTMLAnchorElement>(null);
  const side = useRef<HTMLElement>(null);
  const panel = useRef<HTMLElement>(null);
  // sent back from your own bar, whose key went with the section: the focus it left goes to the section's row
  const was = useRef(pushed);
  useEffect(() => {
    const left = was.current && !pushed;
    was.current = pushed;
    if (!left || backKey || (document.activeElement && document.activeElement !== document.body)) return;
    const row = side.current?.querySelector<HTMLElement>("[aria-current=page]");
    if (row?.checkVisibility()) focusBy(row);
  }, [pushed, backKey]);
  const page = at ? [...pagesOf(data, "yours"), ...pagesOf(data, "workspace")].find((p) => p.id === at) : undefined;
  const name = page?.label ?? words.title;
  const loading = !!at && region === "loading" && !loadFailed;

  let body: ReactNode;
  if (!at)
    // a phone's settings open on the nav: the nav is the page
    body = (
      <SettingsLayoutNav
        inPage
        region={region}
        data={data}
        scope={scope}
        defaultScope={defaultScope}
        onScopeChange={onScopeChange}
        onNavigate={onNavigate}
        query={query}
        defaultQuery={defaultQuery}
        onQueryChange={onQueryChange}
        onSearch={onSearch}
        hits={hits}
        searchHint={searchHint}
        labels={labels}
        onActionError={onActionError}
      />
    );
  else if (loadFailed)
    body = (
      <div className="mu-settings-layout-block-col">
        <EmptyView
          icon={<Icon icon={CloudOff} size={20} />}
          tone="fail"
          title={words.loadFailed}
          code={loadCode}
          action={onRetry ? { label: words.retry, onAction: onRetry } : undefined}
          onActionError={onActionError}
        />
      </div>
    );
  else {
    const sections = tabs?.length ? tabs : undefined;
    const current = sections?.find((t) => t.id === open) ?? sections?.[0];
    let groups: ReactNode = children;
    if (sections && current && nav === "side")
      groups = (
        <div className="mu-settings-layout-block-sides" data-pushed={pushed || undefined}>
          <nav ref={side} className="mu-settings-layout-block-side" aria-label={words.sections}>
            {sections.map((t) => (
              <Row
                key={t.id}
                size={32}
                leadSize={16}
                lead={t.icon}
                current={t.id === current.id}
                render={
                  <a
                    href={`#${t.id}`}
                    onClick={(e) => {
                      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                      e.preventDefault();
                      setOpen(t.id);
                      setPushed(true);
                      // on a phone the list gives way to the section: focus goes to its Back key (or the section
                      // itself, with the way back in your bar), never to the page
                      requestAnimationFrame(() => {
                        if (back.current?.checkVisibility()) return focusBy(back.current);
                        if (!backKey && !side.current?.checkVisibility({ visibilityProperty: true }))
                          focusBy(panel.current);
                      });
                    }}
                  >
                    {t.label}
                  </a>
                }
              >
                {t.label}
              </Row>
            ))}
          </nav>
          <section
            ref={panel}
            tabIndex={backKey ? undefined : -1}
            className="mu-settings-layout-block-panel"
            aria-label={current.label}
          >
            {children}
          </section>
        </div>
      );
    else if (sections && current)
      groups = (
        <Tabs value={current.id} onValueChange={setOpen} variant="page" className="mu-settings-layout-block-tabs">
          <TabList label={words.sections}>
            {sections.map((t) => (
              <Tab key={t.id} value={t.id}>
                {t.label}
              </Tab>
            ))}
          </TabList>
          {/* a section starts with its own fields, so the panel round them is no stop of its own */}
          <TabPanel value={current.id} tabIndex={-1} className="mu-settings-layout-block-panel">
            {children}
          </TabPanel>
        </Tabs>
      );
    const listed = !!sections && nav === "side";
    const col = (
      <div
        className="mu-settings-layout-block-col"
        data-sides={listed || undefined}
        data-pushed={(listed && pushed) || undefined}
      >
        {listed && backKey && (
          <Key
            ref={back}
            intent="ghost"
            size={32}
            icon={<Icon icon={ChevronLeft} />}
            className="mu-settings-layout-block-back"
            onClick={() => {
              setPushed(false);
              // back on the list, focus on the section it left
              requestAnimationFrame(() => {
                const row = side.current?.querySelector<HTMLElement>("[aria-current=page]");
                if (row?.checkVisibility()) focusBy(row);
              });
            }}
          >
            {words.back}
          </Key>
        )}
        <SettingsLayoutHead {...{ title, lede, end, count, eyebrow, ledeEnd, level }} />
        {groups}
        {save && <SaveBar {...save} onActionError={onActionError} />}
      </div>
    );
    // with a right panel: the column and the panel side by side, the panel the page's full height
    body =
      aside != null ? (
        <div className="mu-settings-layout-block-split">
          {col}
          <div className="mu-settings-layout-block-aside">{aside}</div>
        </div>
      ) : (
        col
      );
  }

  return (
    <section
      data-slot="settings-layout-block"
      aria-label={name}
      {...rest}
      ref={root}
      data-mu-system
      data-region={region}
      data-load-failed={loadFailed || undefined}
      data-readonly={readOnly || undefined}
      data-nav={!at || undefined}
      data-head={head === "large" ? "large" : undefined}
      data-aside={(at && aside != null && !loadFailed) || undefined}
      aria-busy={loading || undefined}
      className={cn("mu-settings-layout-block", className)}
    >
      {at ? (
        <Skeleton
          ready={!loading}
          label={name}
          shape={
            <div className="mu-settings-layout-block-col">
              <SettingsLayoutBones />
            </div>
          }
        >
          {loading ? null : body}
        </Skeleton>
      ) : (
        // the nav as the page loads with the nav: it stands as it is, never through the page's bones
        body
      )}
    </section>
  );
}
