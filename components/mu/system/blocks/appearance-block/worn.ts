"use client";
// @mu-release 1.0.0
/* What a device wears, and the light it shows: apart from the card that changes it, so an app that only wears them
   carries none of its rows. */

import { useEffect, useState, useSyncExternalStore } from "react";
import { applyTheme, useTheme } from "../../theme-switch/ThemeSwitch";
import { THEME_DARK_QUERY, type ThemeChoice } from "../../theme-switch/theme";

/** The light: the device's, or always day, or always night. */
export type AppearanceBlockLight = "device" | "day" | "night";
/** The theme (core/tokens.css): Classic, the default, or Modern. */
export type AppearanceBlockTheme = "classic" | "modern";
/** The motion: the device's, or less (no slides, no breathing lights). */
export type AppearanceBlockMotion = "device" | "less";

/** This device's appearance, as saved. */
export type AppearanceBlockValues = {
  light: AppearanceBlockLight;
  motion: AppearanceBlockMotion;
  /** A small cheer on firsts and wins. */
  playful: boolean;
  /** A soft tick when an agent needs you. */
  sounds: boolean;
  /** The theme, where the app offers both; left out, its row isn't drawn. */
  look?: AppearanceBlockTheme;
};

/** What a device starts with: its own light and motion, playful moments on, sounds off. */
export const APPEARANCE_DEFAULTS: AppearanceBlockValues = {
  light: "device",
  motion: "device",
  playful: true,
  sounds: false,
};

const CHOICE = { device: "system", day: "light", night: "dark" } as const satisfies Record<
  AppearanceBlockLight,
  ThemeChoice
>;
const nightWorn = () => document.documentElement.classList.contains("dark");
const watchWorn = (change: () => void) => {
  const seen = new MutationObserver(change);
  seen.observe(document.documentElement, { attributeFilter: ["class"] });
  return () => seen.disconnect();
};
const nothing = () => () => {};
const day = () => false;
const followed = (): ThemeChoice => "system";
/** What the page wore when the hook first read it: the device's own light, or a day or night your page set itself. */
const wornAtFirst = () => {
  let first: ThemeChoice | undefined;
  return () => {
    first ??= nightWorn() === matchMedia(THEME_DARK_QUERY).matches ? "system" : nightWorn() ? "dark" : "light";
    return first;
  };
};

/** The light this window shows, and what changes it: hand the first to `values.light` and call the second from
 *  `onSave("light", …)`. The choice is worn at once (`.dark` and `color-scheme` on `<html>`) and kept on this device,
 *  as the theme switch keeps it (its useTheme), so the two always agree. With nothing kept the page's own light stands;
 *  a light your page puts on by itself later is said too, so the row never says Night by day. */
export function useAppearanceLight() {
  const [read] = useState(wornAtFirst);
  const defaultValue = useSyncExternalStore(nothing, read, followed);
  const { theme, resolved, setTheme } = useTheme({ defaultValue });
  const night = useSyncExternalStore(watchWorn, nightWorn, day);
  const worn: AppearanceBlockLight = night ? "night" : "day";
  const light = theme === "system" && night === (resolved === "dark") ? "device" : worn;
  const setLight = (next: AppearanceBlockLight) => {
    setTheme(CHOICE[next]);
    // worn here too: where your page put its own light on since, the choice kept is no news to useTheme
    applyTheme(CHOICE[next]);
  };
  return [light, setLight] as const;
}

/** Where a device keeps the theme it chose (localStorage), beside the theme switch's "mu-theme". */
export const APPEARANCE_LOOK_KEY = "mu-look";
const keptLook = (): AppearanceBlockTheme => {
  try {
    const saved = localStorage.getItem(APPEARANCE_LOOK_KEY);
    if (saved === "modern" || saved === "classic") return saved;
  } catch {
    // storage refused (a private window): the page's own theme stands
  }
  return document.documentElement.getAttribute("data-mu-look") === "modern" ? "modern" : "classic";
};

/** The theme on this device, and what changes it (`values.look`, `onSave("look", …)`): what was kept, else what the
 *  page's `<html>` already wears, else Classic. Read once mounted (a server has neither), so the first paint matches the
 *  server's. It is written as `data-mu-look` on `<html>` (Classic takes it off), so menus, dialogs and toasts drawn at
 *  the root wear it too; what `<html>` wore before comes back when the app leaves the page. */
export function useAppearanceLook() {
  const [chosen, setChosen] = useState<AppearanceBlockTheme>();
  const first = useSyncExternalStore(nothing, keptLook, () => undefined);
  const look = chosen ?? first;
  useEffect(() => {
    if (!look) return;
    const html = document.documentElement;
    const was = html.getAttribute("data-mu-look");
    if (look === "modern") html.setAttribute("data-mu-look", "modern");
    else html.removeAttribute("data-mu-look");
    return () => {
      if (was === null) html.removeAttribute("data-mu-look");
      else html.setAttribute("data-mu-look", was);
    };
  }, [look]);
  const choose = (next: AppearanceBlockTheme) => {
    setChosen(next);
    try {
      localStorage.setItem(APPEARANCE_LOOK_KEY, next);
    } catch {
      // not kept past this visit; the page still wears it
    }
  };
  return [look ?? "classic", choose] as const;
}
