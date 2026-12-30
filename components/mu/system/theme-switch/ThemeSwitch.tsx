"use client";
// @mu-release 1.0.0

/* ══ Theme switch ════════════════════════════════════════════
   Day, night, or whatever the device prefers, from one control. The
   control only reports the choice; `useTheme` (below) is the small
   helper that puts it on the page, remembers it and keeps up with the
   device, and any other theme store works just as well.

   Calm, one look, all ink (nothing spins, bounces or sparkles); its
   `look` is the core part it is drawn as:
   - `key`: the core ghost key, square at its step, showing the theme in
     use (a sun, a moon, or a screen while the device decides); the next
     glyph sharpens in from a 2px blur over --mu-morph as the last fades.
   - `switch`: the core switch (role=switch, on means night) with a sun or
     a moon laid over its knob (12 in the 16 knob, 14 in the 20 one),
     riding the knob's glide and fading across as it goes. A switch has
     two sides, so it only ever flips between day and night.
   - `segmented`: the core segmented control with every choice side by
     side (a settings row, a menu row, a sheet), its glyphs alone or with
     their words.
   The old `variant` words (icon, pill, segmented) are still taken. Off
   (`disabled`, with a `reason`), it stays focusable and says why.
   The key's name and tip say where a press goes ("Switch to dark"), and
   with reduced motion the glyphs change at once. `system` adds the
   device's preference as a third choice; without it, a saved "system"
   shows the theme in use and a press goes to the other one. On the
   server the device is unknown, so "system" draws as day until the page
   wakes; the blocking snippet (`themeScript`, in ./theme, a plain module
   a server layout may import) sets the page's own theme before the first
   paint, so the page never flashes. */

import "../core/tokens.css";
import {
  type ComponentProps,
  forwardRef,
  type ReactNode,
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import { Icon } from "../core/icon/Icon";
import { Monitor, Moon, Sun } from "../core/icon/icons";
import { Key, type Step } from "../core/key/Key";
import { useWords } from "../core/language";
import { Segmented } from "../core/segmented/Segmented";
import type { Pressable } from "../core/states";
import { Switch } from "../core/switch/Switch";
import { Tooltip } from "../core/tooltip/Tooltip";
import { THEME_DARK_QUERY, THEME_STORAGE_KEY, type ThemeChoice } from "./theme";
// last, so its rules follow the parts it dresses
import "./theme-switch.css";

export type { ThemeChoice };
/** Every choice, in the order a control lists them. */
export const THEME_CHOICES: readonly ThemeChoice[] = ["light", "dark", "system"];

/** Its words. `light`, `dark` and `system` name the choices; `toLight`, `toDark` and `toSystem` name a press by
 * where it goes (the key's name and tip); `theme` names the control as a whole (the segmented's group). */
export type ThemeSwitchLabels = {
  theme: string;
  light: string;
  dark: string;
  system: string;
  toLight: string;
  toDark: string;
  toSystem: string;
};
export const THEME_SWITCH_LABELS: ThemeSwitchLabels = {
  theme: "Theme",
  light: "Light",
  dark: "Dark",
  system: "System",
  toLight: "Switch to light",
  toDark: "Switch to dark",
  toSystem: "Follow the system",
};

/** Pressable, and the root element's own props less what the part owns. */
type ThemeSwitchRoot = Pressable & Omit<ComponentProps<"span">, "ref" | "children" | "defaultValue">;

export type ThemeSwitchProps = ThemeSwitchRoot & {
  /** The choice (held by you, with onValueChange). */
  value?: ThemeChoice;
  /** The choice at first; "system" when left out, drawn as the theme in use. */
  defaultValue?: ThemeChoice;
  /** Hears each choice: light or dark, and system when `system` is on. */
  onValueChange?: (value: ThemeChoice) => void;
  /** The core part it is drawn as: key, a ghost key (a top bar, the default); switch, day or night (a settings row);
   * segmented, every choice side by side (a settings row, a menu, a sheet). */
  look?: "key" | "switch" | "segmented";
  /** The old name for `look` (deprecated): icon is key, pill is switch. */
  variant?: "icon" | "pill" | "segmented";
  /** The device's preference as a third choice (key and segmented; the switch keeps to two). */
  system?: boolean;
  /** The step: the key 28 to 40 (32 by default); the segmented 28 to 36. The switch is the core switch's 20 (24 to
   * a finger). */
  size?: Exclude<Step, 24>;
  /** Segmented: the words beside the glyphs (the default); false draws the glyphs alone, the words their names. */
  words?: boolean;
  /** Key: the glyph it shows. `now` (the default), the theme in use; `next`, where a press goes, as its name says (a
   *  moon by day, a sun by night). */
  shows?: "now" | "next";
  /** Its words, over the English ones. */
  labels?: Partial<ThemeSwitchLabels>;
};

const GLYPH = { light: Sun, dark: Moon, system: Monitor } as const;
const PAIR: readonly ThemeChoice[] = ["light", "dark"];
const DARK = THEME_DARK_QUERY;
const watchScheme = (change: () => void) => {
  const q = matchMedia(DARK);
  q.addEventListener("change", change);
  return () => q.removeEventListener("change", change);
};
const deviceScheme = (): "light" | "dark" => (matchMedia(DARK).matches ? "dark" : "light");
const serverScheme = () => "light" as const;
const TO = { light: "toLight", dark: "toDark", system: "toSystem" } as const;
// false while React hydrates over the server's markup (it draws the server's answers then), true once the page has
// its own: so nothing is put on the page from the server's guess
const still = () => () => {};
const awake = () => true;
const asleep = () => false;

/** Puts a choice on the page the plain way: the `.dark` class and `color-scheme` on the root (or on `target`, a part
 *  of the page that flips on its own), which the core tokens and shadcn's own read; "system" asks the device. It
 *  returns the theme it put on. On the server it touches nothing and returns "light" for "system". To remember the
 *  choice and follow the device as it changes, use `useTheme`. */
export function applyTheme(choice: ThemeChoice, target?: HTMLElement | null): "light" | "dark" {
  if (typeof document === "undefined") return choice === "system" ? "light" : choice;
  const el = target ?? document.documentElement;
  const theme = choice === "system" ? deviceScheme() : choice;
  el.classList.toggle("dark", theme === "dark");
  el.style.colorScheme = theme;
  return theme;
}

const isChoice = (v: unknown): v is ThemeChoice => v === "light" || v === "dark" || v === "system";
// a choice made where storage is refused (a private window, a blocked frame) still holds for this page
const kept = new Map<string, ThemeChoice>();
const heard = new Set<() => void>();
const readStored = (key: string): ThemeChoice | null => {
  try {
    const v = localStorage.getItem(key);
    if (isChoice(v)) return v;
  } catch {
    // storage refused: the choice kept for this page below
  }
  return kept.get(key) ?? null;
};
const watchStored = (change: () => void) => {
  heard.add(change);
  // another tab's choice arrives here too
  addEventListener("storage", change);
  return () => {
    heard.delete(change);
    removeEventListener("storage", change);
  };
};

export type UseThemeOptions = {
  /** The localStorage key; THEME_STORAGE_KEY ("mu-theme", from ./theme) by default. Give `themeScript` the same. */
  storageKey?: string;
  /** The choice before anything is stored; "system" by default. */
  defaultValue?: ThemeChoice;
  /** Where the theme goes; the document's root by default. */
  target?: HTMLElement | null;
};

/** The choice, kept and applied: it reads what was stored, puts it on the page (`applyTheme`), keeps up with the
 *  device while the choice is "system", and stores each new choice (other tabs follow). Until the page wakes it
 *  reports `defaultValue`; pair it with `themeScript` (./theme) so the page itself is right from the first paint. */
export function useTheme({ storageKey = THEME_STORAGE_KEY, defaultValue = "system", target }: UseThemeOptions = {}) {
  const stored = useSyncExternalStore(
    watchStored,
    () => readStored(storageKey),
    () => null,
  );
  const theme: ThemeChoice = stored ?? defaultValue;
  const device = useSyncExternalStore(watchScheme, deviceScheme, serverScheme);
  const resolved: "light" | "dark" = theme === "system" ? device : theme;
  // on hydration the first draw holds the server's answer ("light") until the stores give the client's; the page is
  // only touched once they have (the blocking snippet has set it right meanwhile), never light then dark in one task
  const woke = useSyncExternalStore(still, awake, asleep);
  useEffect(() => {
    if (woke) applyTheme(resolved, target);
  }, [woke, resolved, target]);
  const setTheme = useCallback(
    (next: ThemeChoice) => {
      kept.set(storageKey, next);
      try {
        localStorage.setItem(storageKey, next);
      } catch {
        // storage refused: the choice is kept for this page (above) and still applied
      }
      for (const f of heard) f();
    },
    [storageKey],
  );
  return { theme, resolved, setTheme };
}

/* the glyphs in one cell: the one shown is on, the rest fade out */
function Glyphs({ show, forms, size }: { show: ThemeChoice; forms: readonly ThemeChoice[]; size: 12 | 14 | 16 }) {
  return (
    <span aria-hidden className="mu-theme-switch-glyphs">
      {forms.map((t) => (
        <Icon key={t} icon={GLYPH[t]} size={size} className="mu-theme-switch-glyph" data-on={t === show || undefined} />
      ))}
    </span>
  );
}

/** Day, night, or the device's preference, from one control: it reports the choice; `useTheme` applies it. */
export const ThemeSwitch = forwardRef<HTMLSpanElement, ThemeSwitchProps>(function ThemeSwitch(
  {
    value: given,
    defaultValue = "system",
    onValueChange,
    look: lookProp,
    variant,
    system = false,
    size = 32,
    words = true,
    shows = "now",
    labels,
    disabled,
    reason,
    className,
    ...rest
  },
  ref,
) {
  const L = useWords("theme-switch", THEME_SWITCH_LABELS, labels);
  const look = lookProp ?? (variant === "pill" ? "switch" : variant === "segmented" ? "segmented" : "key");
  const [own, setOwn] = useState<ThemeChoice>(defaultValue);
  const value = given ?? own;
  const set = (next: ThemeChoice) => {
    if (given === undefined) setOwn(next);
    onValueChange?.(next);
  };
  const device = useSyncExternalStore(watchScheme, deviceScheme, serverScheme);
  // the switch keeps to two sides, so it never offers the device's step
  const three = system && look !== "switch";
  // what it shows: the choice, or (without the device's step) the theme the device gives
  const shown: ThemeChoice = value === "system" && !three ? device : value;
  const root = {
    ref,
    "data-mu-system": "",
    "data-slot": "theme-switch",
    "data-look": look,
    "data-value": value,
    "data-disabled": disabled || undefined,
  };

  if (look === "segmented") {
    const step = size === 40 ? 36 : size;
    return (
      <span {...rest} {...root} className={cn("mu-theme-switch", className)}>
        <Segmented
          size={step}
          label={L.theme}
          value={shown}
          onValueChange={set}
          options={(three ? THEME_CHOICES : PAIR).map((t) => {
            const glyph = <Icon key={t} icon={GLYPH[t]} size={step >= 36 ? 16 : 14} />;
            const off = { disabled, reason };
            return words
              ? { value: t, icon: glyph, children: L[t], ...off }
              : { value: t, label: L[t], children: glyph, ...off };
          })}
        />
      </span>
    );
  }

  if (look === "switch") {
    // a switch: on is night; a press flips to the other side of what is shown
    const dark = shown === "dark";
    const to: ThemeChoice = dark ? "light" : "dark";
    return (
      <span {...rest} {...root} data-dark={dark || undefined} className={cn("mu-theme-switch", className)}>
        <Tooltip content={disabled && reason ? reason : L[TO[to]]}>
          <Switch
            checked={dark}
            onCheckedChange={() => set(to)}
            aria-label={L.dark}
            disabled={disabled}
            reason={reason}
          />
        </Tooltip>
        <span aria-hidden className="mu-theme-switch-knob">
          <Glyphs show={dark ? "dark" : "light"} forms={PAIR} size={12} />
        </span>
      </span>
    );
  }

  const next: ThemeChoice = three
    ? shown === "light"
      ? "dark"
      : shown === "dark"
        ? "system"
        : "light"
    : shown === "dark"
      ? "light"
      : "dark";
  const name = L[TO[next]];
  const glyph: ReactNode = (
    <Glyphs show={shows === "next" ? next : shown} forms={three ? THEME_CHOICES : PAIR} size={size >= 36 ? 16 : 14} />
  );
  return (
    <span {...rest} {...root} className={cn("mu-theme-switch", className)}>
      <Tooltip content={disabled && reason ? reason : name}>
        <Key
          size={size}
          intent="ghost"
          icon={glyph}
          label={name}
          disabled={disabled}
          reason={reason}
          onClick={() => set(next)}
        />
      </Tooltip>
    </span>
  );
});
