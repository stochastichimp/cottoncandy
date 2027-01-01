"use client";
// @mu-release 1.0.0

/* ══ Tab menu ══════════════════════════════════════════════
   A saved view's own menu, for tabs a person keeps (views of a table,
   of a chat list). Set in a TabList's `end`, it draws a 24 ghost ⋯ key
   right after the active tab's words, in room every tab keeps (in the
   page it stands outside the tablist, which holds tabs only), and a right-click on a tab picks it and opens its menu.
   The menu is yours, a core Menu on the trigger it hands you; return
   nothing for a tab without one. Its `rename` lays a field over the tab
   with its words chosen: Enter or leaving it keeps a new name (you draw
   the tab with it), Escape puts it back, and focus returns to the tab.

   <TabList label="Views" end={<TabMenu onRename={rename} menu={(value, trigger, { rename }) => (
     <Menu trigger={trigger} align="end"><MenuItem onClick={rename}>Rename</MenuItem></Menu>)} />}> */

import "../tokens.css";
import "./tab-menu.css";
import {
  type CSSProperties,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { composing, focusBy } from "../input";
import { Key } from "../key/Key";
import { type SomeOf, useWords } from "../language";

/** The words the menu says on its own: its key's name and its rename field's ({tab} is the tab's words). Pass your
 *  own through `label` and `renameLabel`. */
export type TabMenuLabels = { menu: string; rename: string };
export const TAB_MENU_LABELS: TabMenuLabels = { menu: "Options for {tab}", rename: "Rename {tab}" };

/** What a tab's menu can ask of the strip: `rename` (given with `onRename`) turns the tab into a field. */
export type TabMenuActions = { rename?: () => void };

export type TabMenuProps = {
  /** The active tab's menu: a core Menu on `trigger`, or nothing for a tab without one. */
  menu: (value: string, trigger: ReactElement, actions: TabMenuActions) => ReactNode;
  /** A new name typed in place: the host draws the tab with it. */
  onRename?: (value: string, name: string) => void;
  /** The ⋯ key's name and tip: {tab} is the active tab's words. */
  label?: string;
  /** The rename field's name: {tab} is the tab's words. */
  renameLabel?: string;
  /** Its own words (`TAB_MENU_LABELS`); `label` and `renameLabel` win over them. */
  labels?: SomeOf<TabMenuLabels>;
};

const DOTS = (
  <svg viewBox="0 0 14 14" aria-hidden="true">
    <path d="M3.5 7h0M7 7h0M10.5 7h0" />
  </svg>
);
const fill = (line: string, tab: string) => line.replace("{tab}", tab);
const words = (tab: Element) => tab.querySelector(".mu-tab-words")?.textContent?.trim() ?? "";
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
const tabsOf = (at: Element | null) => at?.closest(".mu-tab-strip")?.querySelector('[role="tablist"]');
const tabOf = (at: Element | null, v: string) =>
  tabsOf(at)?.querySelector<HTMLElement>(`:scope > [data-tab="${CSS.escape(v)}"]`) ?? null;

/** Its ref is its own box, which takes no room (display: contents): the key and the field are the strip's. */
export const TabMenu = forwardRef<HTMLSpanElement, TabMenuProps>(function TabMenu(
  { menu, onRename, label, renameLabel, labels },
  ref,
) {
  const L = useWords("core-tab-menu", TAB_MENU_LABELS, labels);
  const here = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => here.current as HTMLSpanElement);
  const more = useRef<HTMLButtonElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const ask = useRef(menu);
  ask.current = menu;
  const [active, setActive] = useState<{ value: string; name: string } | null>(null);
  const [editing, setEditing] = useState<{ value: string; name: string; box: CSSProperties } | null>(null);

  // the key stands at its own tab's end, past its dot (data-menu on that tab)
  const place = useRef(() => {});
  place.current = () => {
    const list = tabsOf(here.current);
    const strip = list?.parentElement;
    const tab = list?.querySelector<HTMLElement>('[aria-selected="true"]');
    const has = tab?.dataset.tab !== undefined && !!ask.current(tab.dataset.tab, <i />, {});
    for (const t of list?.querySelectorAll<HTMLElement>("[data-menu]") ?? [])
      if (t !== tab || !has) delete t.dataset.menu;
    if (!strip || !tab || !has) return;
    const dot = tab.querySelector(".mu-tab-dot:not([data-off])")?.getBoundingClientRect();
    if (tab.dataset.menu === undefined) tab.dataset.menu = "";
    const s = strip.getBoundingClientRect();
    const t = tab.getBoundingClientRect();
    const rtl = getComputedStyle(strip).direction === "rtl";
    const at = rtl ? s.right - Math.min(t.left, dot?.left ?? t.left) : Math.max(t.right, dot?.right ?? 0) - s.left;
    here.current?.style.setProperty("--mu-tab-menu-at", `${Math.round(at)}px`);
  };
  useIso(() => place.current());

  // the active tab and its words, read from the tabs themselves (a press, a key, a host, a rename all change them); a
  // right-click on a tab with a menu picks it, then opens its menu once it is the active one
  useEffect(() => {
    const list = tabsOf(here.current);
    const strip = list?.parentElement;
    if (!list || !strip) return;
    const read = () => {
      const tab = list.querySelector<HTMLElement>('[aria-selected="true"]');
      const value = tab?.dataset.tab;
      setActive((was) =>
        !tab || !value ? null : was?.value === value && was.name === words(tab) ? was : { value, name: words(tab) },
      );
    };
    read();
    const watch = new MutationObserver(() => {
      read();
      place.current();
    });
    watch.observe(list, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: ["aria-selected", "data-off"],
    });
    const size = new ResizeObserver(() => place.current());
    size.observe(list);
    const pick = (e: MouseEvent) => {
      const tab = (e.target as Element).closest<HTMLElement>('[role="tab"]');
      const value = tab?.dataset.tab;
      if (!tab || !value || tab.matches("[data-disabled]") || !ask.current(value, <i />, {})) return;
      e.preventDefault();
      if (tab.getAttribute("aria-selected") !== "true") tab.click();
      requestAnimationFrame(() => requestAnimationFrame(() => more.current?.click()));
    };
    strip.addEventListener("contextmenu", pick);
    return () => {
      watch.disconnect();
      size.disconnect();
      strip.removeEventListener("contextmenu", pick);
    };
  }, []);

  // the field takes the focus once the menu that asked for it has shut and handed its own focus back
  const renaming = editing?.value;
  useEffect(() => {
    const tab = renaming ? tabOf(here.current, renaming) : null;
    if (!tab) return;
    tab.dataset.renaming = "";
    let id = requestAnimationFrame(() => {
      id = requestAnimationFrame(() => focusBy(field.current));
    });
    return () => {
      cancelAnimationFrame(id);
      delete tab.dataset.renaming;
    };
  }, [renaming]);

  const rename = (value: string) => {
    const tab = tabOf(here.current, value);
    const strip = tab?.closest(".mu-tab-strip");
    if (!tab || !strip) return;
    const s = strip.getBoundingClientRect();
    const t = tab.getBoundingClientRect();
    setEditing({
      value,
      name: words(tab),
      box: { left: t.left - s.left, top: t.top - s.top + t.height / 2, minWidth: t.width },
    });
  };
  // once: Enter, Escape or leaving the field (a field taken away by Enter may still report its blur)
  const done = (name?: string) => {
    if (!editing || !field.current?.isConnected || field.current.dataset.done != null) return;
    field.current.dataset.done = "";
    const { value, name: was } = editing;
    setEditing(null);
    const now = name?.trim();
    if (now && now !== was) onRename?.(value, now);
    const tab = tabOf(here.current, value);
    requestAnimationFrame(() => focusBy(tab));
  };

  const own = (idle?: boolean) => (
    <Key
      ref={idle ? undefined : more}
      intent="ghost"
      size={24}
      icon={DOTS}
      label={fill(label ?? L.menu, active?.name ?? "")}
      className="mu-tab-more"
      {...(idle && { tabIndex: -1, "data-idle": "" })}
    />
  );
  const key =
    (active &&
      renaming !== active.value &&
      menu(active.value, own(), { rename: onRename && (() => rename(active.value)) })) ||
    own(true);
  return (
    <span ref={here} data-mu-system="core" className="mu-tab-menu">
      {/* while a tab has no menu or is renamed, the key stays unseen and out of reach, so nothing after it moves */}
      <span className="mu-tab-more-slot">{key}</span>
      {editing && (
        <input
          ref={field}
          aria-label={fill(renameLabel ?? L.rename, editing.name)}
          defaultValue={editing.name}
          className="mu-tab-rename"
          style={editing.box}
          onFocus={(e) => e.currentTarget.select()}
          onKeyDown={(e) => {
            if (composing(e)) return;
            if (e.key === "Enter") done(e.currentTarget.value);
            if (e.key === "Escape") {
              e.preventDefault();
              e.stopPropagation();
              done();
            }
          }}
          onBlur={(e) => done(e.currentTarget.value)}
        />
      )}
    </span>
  );
});
