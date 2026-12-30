"use client";
// @mu-release 1.0.0

/* ══ User menu ═══════════════════════════════════════════════
   You, at the foot of the sidebar or the end of a top bar: who is signed
   in, the theme, settings, help, the keyboard's shortcuts and sign out.

   Calm, one look. The trigger is the core key, ghost, at 40: your 24
   face at an even 8 from its edges, your name over your address (14/20
   at 500 over 13/18 in ink-3, the core row's title over its description,
   each cut with an ellipsis), and the
   up-down chevron at its end; `compact` is the face alone on a round 32
   key, for a top bar.

   At a desk it opens the core menu (the float, rows of 32 with 16
   glyphs, keycaps at their ends): you first, a 32 face beside your name
   and address, not a row; then Account and Settings (⌘, on a Mac, Ctrl ,
   elsewhere); then Theme, whose end is the theme switch's segmented form
   at 28 (day, night and the device's choice as glyphs);
   after a hairline Keyboard shortcuts (?) and Help; after a hairline
   Sign out. The Theme row is one stop for the keys: ← and → move the
   choice, Enter or Space takes the next, and a press on a glyph takes
   that one; the segmented itself is drawn, not reached (inert), so the
   menu stays one list for a screen reader, which hears the row's name
   from `labels.themeRow` ("Theme: Dark"). The row is drawn only when
   `onThemeChange` is given: a row that can't change anything is left out.
   Movement, under it and only with `onMovementChange`, is how much the
   page moves (core glide): full, calm or off, its word at the row's end,
   the next one on a press, ← and → either way.

   On a phone (a finger, under 600) it is the core sheet from the foot:
   your name as its title and your address under it, Theme as the theme
   switch's segmented, full width at 36, the rows at 44, and Sign out as
   the key at the
   thumb. A phone has no keyboard, so no shortcuts row and no keycaps.

   Sign out waits on `onSignOut` when it returns a promise: the row (or
   the key) says "Signing out" and holds the menu open; refused (or
   thrown), it says so, aloud too, stays open so you can try again, and
   hands the reason to `onActionError`. */

import "../core/tokens.css";
import "./user-menu.css";
import {
  type ComponentProps,
  forwardRef,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import { useAction } from "../core/action";
import { Avatar, type AvatarProps, type AvatarTint } from "../core/avatar/Avatar";
import { usePhone } from "../core/float";
import { MOVEMENTS, type Movement } from "../core/glide";
import { Icon } from "../core/icon/Icon";
import {
  Activity,
  ChevronsUpDown,
  CircleHelp,
  CircleUser,
  Keyboard,
  LogOut,
  Settings,
  SunMoon,
} from "../core/icon/icons";
import { composing } from "../core/input";
import { Key } from "../core/key/Key";
import { useWords } from "../core/language";
import { List, ListItem } from "../core/list/List";
import { Menu, MenuItem, MenuSeparator } from "../core/menu/Menu";
import { Sheet } from "../core/sheet/Sheet";
import type { Pressable } from "../core/states";
import { THEME_CHOICES, THEME_SWITCH_LABELS, type ThemeChoice, ThemeSwitch } from "../theme-switch/ThemeSwitch";

/** The theme choice: the theme switch's own words. */
export type UserMenuTheme = ThemeChoice;
const THEMES = THEME_CHOICES;

export type UserMenuPerson = {
  name: string;
  /** The quiet line under the name: an address, or a plan. */
  email?: string;
  /** A picture; initials from the name when it is missing or fails. */
  src?: string;
  tint?: AvatarTint;
  /** Their own colour, as their face wears it everywhere (core avatar's `color`). */
  color?: AvatarProps["color"];
};

export type UserMenuLabels = {
  /** The trigger's name: {name} is yours. */
  trigger: string;
  account: string;
  settings: string;
  theme: string;
  /** The theme choices' words; the theme switch's by default ("Light", "Dark", "System"). */
  light: string;
  dark: string;
  system: string;
  /** The theme row's name for a screen reader, from the chosen theme's word ("Theme: Dark"): words with a {choice}, or a
   *  function of it. */
  themeRow: string | ((choice: string) => string);
  /** How much the page moves, and its three settings. */
  movement: string;
  full: string;
  calm: string;
  off: string;
  shortcuts: string;
  help: string;
  signOut: string;
  signingOut: string;
  signOutFailed: string;
};
const LABELS = {
  trigger: "Account: {name}",
  account: "Account",
  settings: "Settings",
  theme: "Theme",
  light: THEME_SWITCH_LABELS.light,
  dark: THEME_SWITCH_LABELS.dark,
  system: THEME_SWITCH_LABELS.system,
  themeRow: "Theme: {choice}",
  movement: "Movement",
  full: "Full",
  calm: "Calm",
  off: "Off",
  shortcuts: "Keyboard shortcuts",
  help: "Help",
  signOut: "Sign out",
  signingOut: "Signing out",
  signOutFailed: "Couldn't sign out. Try again",
} satisfies UserMenuLabels;

export type UserMenuKeys = {
  /** Settings' keycap; "" draws none. Left out, the platform's own: "⌘," on a Mac, "Ctrl ," elsewhere (drawn once
   * the page wakes, so the server never guesses). */
  settings?: string;
  /** Keyboard shortcuts' keycap. */
  shortcuts?: string;
  /** Help's keycap. */
  help?: string;
};
const KEYS: UserMenuKeys = { shortcuts: "?", help: "" };

/** The rows a person may find off: each with its reason (`{ settings: { disabled: true, reason: "Your company
 * sets these" } }`); an off row stays, says why at its end, and does nothing. */
export type UserMenuRow = "account" | "settings" | "theme" | "shortcuts" | "help" | "signOut";

// the platform's modifier, read in the browser only: null on the server and while the page wakes
const noop = () => () => {};
const modKey = () => (/Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent) ? "⌘" : "Ctrl ");

/** Pressable, and the root element's own props less what the part owns. */
type UserMenuRoot = Pressable & Omit<ComponentProps<"div">, "ref" | "children">;

export type UserMenuProps = UserMenuRoot & {
  /** Who is signed in. */
  me: UserMenuPerson;
  /** The theme chosen (controlled, with onThemeChange). */
  theme?: UserMenuTheme;
  /** The theme at first (uncontrolled); "system" when left out. */
  defaultTheme?: UserMenuTheme;
  /** Every theme chosen. Left out, the Theme row is not drawn (a row that can't change anything); `useTheme` from the
   * theme switch gives you a value and a setter that store and apply it. */
  onThemeChange?: (theme: UserMenuTheme) => void;
  /** How much the page moves (controlled, with onMovementChange); give the Screen `motionOf(movement)`. */
  movement?: Movement;
  /** Every setting chosen. Left out, the Movement row is not drawn. */
  onMovementChange?: (movement: Movement) => void;
  /** Each row is drawn only when its handler is given. */
  onAccount?: () => void;
  onSettings?: () => void;
  onShortcuts?: () => void;
  onHelp?: () => void;
  /** The real sign out: a promise keeps the row busy, and a refusal (or a throw) keeps you in. */
  onSignOut?: () => unknown;
  /** A sign out that was refused or threw, handed back with its reason, never rethrown; the row says so as well. */
  onActionError?: (error: unknown) => unknown;
  /** The keycaps at the rows' ends (the app binds the keys). */
  keys?: UserMenuKeys;
  /** Rows that are off, each with why. */
  rows?: Partial<Record<UserMenuRow, Pressable>>;
  /** "menu" at a desk, "sheet" on a phone; left out, it picks by the screen. */
  form?: "menu" | "sheet";
  /** The face alone, on a round 32 key (a top bar). */
  compact?: boolean;
  /** Compact: the face's size on its key, 24 or 28. */
  face?: AvatarProps["size"];
  /** Where the menu opens: below the trigger (the default), or above it (a sidebar's foot). */
  side?: "top" | "bottom";
  align?: "start" | "center" | "end";
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<UserMenuLabels>;
};

export const UserMenu = forwardRef<HTMLDivElement, UserMenuProps>(function UserMenu(
  {
    me,
    theme,
    defaultTheme = "system",
    onThemeChange,
    movement = "full",
    onMovementChange,
    onAccount,
    onSettings,
    onShortcuts,
    onHelp,
    onSignOut,
    onActionError,
    keys: givenKeys,
    rows = {},
    disabled,
    reason,
    form,
    compact,
    face = 24,
    side,
    align = "start",
    open,
    defaultOpen,
    onOpenChange,
    labels: given,
    className,
    ...rest
  },
  ref,
) {
  const L = useWords("user-menu", LABELS, given as Partial<typeof LABELS>) as UserMenuLabels;
  const mod = useSyncExternalStore(noop, modKey, () => null);
  const K = { ...KEYS, settings: mod ? `${mod},` : "", ...givenKeys };
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement);
  const phone = usePhone();
  const asSheet = (form ?? (phone ? "sheet" : "menu")) === "sheet";

  const [ownOpen, setOwnOpen] = useState(!!defaultOpen);
  const shown = open ?? ownOpen;
  // refused or thrown: the row (or the key) says so, the words are read out, the menu stays, and the host hears why
  const leave = useAction(() => onSignOut?.(), { onError: onActionError, words: { failed: L.signOutFailed }, root });
  const out = leave.busy ? "busy" : leave.failed ? "failed" : "";
  const setShown = (o: boolean) => {
    // never shut while signing out, and never open while off
    if (!o && out === "busy") return;
    if (o && disabled) return;
    if (open === undefined) setOwnOpen(o);
    onOpenChange?.(o);
    if (!o && out === "failed") leave.reset();
  };

  const [ownTheme, setOwnTheme] = useState<UserMenuTheme>(defaultTheme);
  const chosen = theme ?? ownTheme;
  const pickTheme = (t: UserMenuTheme) => {
    if (theme === undefined) setOwnTheme(t);
    onThemeChange?.(t);
  };
  const turn = (by: number) => {
    const i = THEMES.indexOf(chosen);
    pickTheme(THEMES[(i + by + THEMES.length) % THEMES.length] ?? "system");
  };
  const showTheme = onThemeChange !== undefined;
  const move = (by: number) =>
    onMovementChange?.(MOVEMENTS[(MOVEMENTS.indexOf(movement) + by + MOVEMENTS.length) % MOVEMENTS.length] ?? "full");
  const moveName = `${L.movement}: ${L[movement]}`;

  const signOut = async () => {
    if (out === "busy" || rows.signOut?.disabled) return;
    // signed out: the menu shuts (the press's own setShown, from before the wait, so the busy hold never stops it)
    if (await leave.run()) setShown(false);
  };
  // a row's work runs in the same press that asks the layer to shut, not after the shut has landed: the menu hands
  // focus back to its trigger as it closes
  const then = (fn?: () => void) => () => {
    setShown(false);
    fn?.();
  };

  const name = L.trigger.replace("{name}", me.name);
  const trigger = compact ? (
    <Key
      intent="ghost"
      size={32}
      icon={<Avatar size={face} name={me.name} src={me.src} tint={me.tint} color={me.color} />}
      label={name}
      disabled={disabled}
      reason={reason}
      className="mu-user-menu-key"
      data-compact=""
    />
  ) : (
    <Key
      intent="ghost"
      size={40}
      aria-label={name}
      icon={<Avatar size={24} name={me.name} src={me.src} tint={me.tint} color={me.color} />}
      iconEnd={<Icon icon={ChevronsUpDown} className="mu-user-menu-turn" />}
      sub={me.email || undefined}
      disabled={disabled}
      reason={reason}
      className="mu-user-menu-key"
    >
      {me.name}
    </Key>
  );

  const themeWords = { theme: L.theme, light: L.light, dark: L.dark, system: L.system };

  const outWords = out === "busy" ? L.signingOut : out === "failed" ? L.signOutFailed : L.signOut;

  let layer: ReactNode;
  if (asSheet) {
    layer = (
      <Sheet
        trigger={trigger}
        side="bottom"
        title={me.name}
        description={me.email}
        open={shown}
        onOpenChange={setShown}
        held={out === "busy"}
        footer={
          onSignOut && (
            <Key
              icon={<Icon icon={LogOut} />}
              busy={out === "busy"}
              busyLabel={L.signingOut}
              disabled={rows.signOut?.disabled}
              reason={rows.signOut?.reason}
              onClick={signOut}
            >
              {out === "failed" ? L.signOutFailed : L.signOut}
            </Key>
          )
        }
      >
        {showTheme && (
          <div className="mu-user-menu-theme-block">
            <span className="mu-user-menu-theme-label" aria-hidden="true">
              {L.theme}
            </span>
            <ThemeSwitch
              look="segmented"
              system
              size={32}
              labels={themeWords}
              value={chosen}
              onValueChange={pickTheme}
              disabled={rows.theme?.disabled}
              reason={rows.theme?.reason}
              className="mu-user-menu-theme-switch"
            />
          </div>
        )}
        {(onAccount || onSettings || onHelp || onMovementChange) && (
          <List label={L.account} className="mu-user-menu-rows">
            {onMovementChange && (
              <ListItem size={32} lead={<Icon icon={Activity} />} aria-label={moveName} onClick={() => move(1)}>
                {L.movement}
                <span className="mu-user-menu-now">{L[movement]}</span>
              </ListItem>
            )}
            {onAccount && (
              <ListItem size={32} lead={<Icon icon={CircleUser} />} {...rows.account} onClick={then(onAccount)}>
                {L.account}
              </ListItem>
            )}
            {onSettings && (
              <ListItem size={32} lead={<Icon icon={Settings} />} {...rows.settings} onClick={then(onSettings)}>
                {L.settings}
              </ListItem>
            )}
            {onHelp && (
              <ListItem size={32} lead={<Icon icon={CircleHelp} />} {...rows.help} onClick={then(onHelp)}>
                {L.help}
              </ListItem>
            )}
          </List>
        )}
      </Sheet>
    );
  } else {
    // a press on the theme row: the glyph under the pointer, or the next one from the keys (no pointer)
    const pressTheme = (e: MouseEvent<HTMLElement>) => {
      const opts = [...e.currentTarget.querySelectorAll<HTMLElement>(".mu-user-menu-seg [role=radio]")];
      const hit = e.detail
        ? opts.findIndex((o) => {
            const r = o.getBoundingClientRect();
            return e.clientX >= r.left && e.clientX < r.right && e.clientY >= r.top && e.clientY < r.bottom;
          })
        : -1;
      const t = THEMES[hit];
      if (t) pickTheme(t);
      else turn(1);
    };
    // a row whose choice turns in place: a press takes the next, ← and → go either way, and the menu stays open
    const turns = (by: (n: number) => void) => ({
      closeOnClick: false,
      onClick: () => by(1),
      onKeyDown: (e: KeyboardEvent<HTMLElement>) => {
        if (composing(e)) return;
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
        by((e.key === "ArrowRight") !== rtl ? 1 : -1);
      },
    });
    const top = onAccount || onSettings;
    const help = onShortcuts || onHelp;
    layer = (
      <Menu
        trigger={trigger}
        side={side}
        align={align}
        aria-label={name}
        open={shown}
        onOpenChange={setShown}
        className="mu-user-menu-float"
      >
        <div className="mu-user-menu-me">
          <Avatar size={32} name={me.name} src={me.src} tint={me.tint} color={me.color} />
          <span className="mu-user-menu-who-words">
            <span className="mu-user-menu-name">{me.name}</span>
            {me.email && <span className="mu-user-menu-line">{me.email}</span>}
          </span>
        </div>
        {(top || showTheme || onMovementChange) && <MenuSeparator />}
        {onAccount && (
          <MenuItem icon={<Icon icon={CircleUser} />} {...rows.account} onClick={onAccount}>
            {L.account}
          </MenuItem>
        )}
        {onSettings && (
          <MenuItem
            icon={<Icon icon={Settings} />}
            shortcut={K.settings || undefined}
            {...rows.settings}
            onClick={onSettings}
          >
            {L.settings}
          </MenuItem>
        )}
        {showTheme && (
          <MenuItem
            icon={<Icon icon={SunMoon} />}
            {...turns(turn)}
            aria-label={
              typeof L.themeRow === "function" ? L.themeRow(L[chosen]) : L.themeRow.replace("{choice}", L[chosen])
            }
            {...rows.theme}
            onClick={pressTheme}
            end={
              <span
                className="mu-user-menu-seg"
                ref={(el) => {
                  // drawn, not reached: the row is the one stop (set through the ref: React 18 passes no inert)
                  if (el) el.inert = true;
                }}
              >
                <ThemeSwitch look="segmented" system size={28} words={false} labels={themeWords} value={chosen} />
              </span>
            }
          >
            {L.theme}
          </MenuItem>
        )}
        {onMovementChange && (
          <MenuItem
            icon={<Icon icon={Activity} />}
            {...turns(move)}
            aria-label={moveName}
            end={<span className="mu-user-menu-now">{L[movement]}</span>}
          >
            {L.movement}
          </MenuItem>
        )}
        {help && <MenuSeparator />}
        {onShortcuts && (
          <MenuItem
            icon={<Icon icon={Keyboard} />}
            shortcut={K.shortcuts || undefined}
            {...rows.shortcuts}
            onClick={onShortcuts}
          >
            {L.shortcuts}
          </MenuItem>
        )}
        {onHelp && (
          <MenuItem icon={<Icon icon={CircleHelp} />} shortcut={K.help || undefined} {...rows.help} onClick={onHelp}>
            {L.help}
          </MenuItem>
        )}
        {onSignOut && (
          <>
            <MenuSeparator />
            <MenuItem
              icon={<Icon icon={LogOut} />}
              closeOnClick={false}
              reason={rows.signOut?.reason}
              disabled={out === "busy" || rows.signOut?.disabled}
              aria-busy={out === "busy" || undefined}
              onClick={signOut}
              className="mu-user-menu-out"
            >
              {outWords}
            </MenuItem>
          </>
        )}
      </Menu>
    );
  }

  return (
    <div
      {...rest}
      ref={root}
      data-mu-system
      data-slot="user-menu"
      data-compact={compact || undefined}
      className={cn("mu-user-menu", className)}
    >
      {layer}
    </div>
  );
});
