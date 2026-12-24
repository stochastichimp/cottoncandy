"use client";
// @mu-release 1.0.0

/* ══ Appearance ═════════════════════════════════════════════
   How the app looks and moves on this device: light, theme, motion, playful moments and sounds, each saved on change.

   A settings page's body, under the settings layout's title and line. Look: Light, a 28 segmented (Match device ·
   Day · Night), Match device first since it follows day and night on its own; Theme, a 28 segmented (Classic ·
   Modern), drawn only where the app offers both (values.look set). Motion and sound: Motion, a 32 select
   (Match device · Less motion); Playful moments, a switch, on at first; Sounds, a switch, off at first. Each row
   saves the moment it changes (the settings layout's useSettingSave: the new value at once with the row's busy face;
   a refusal puts it back and says so in the row, with Try again). Motion and Playful moments sit together: when the
   device asks for less motion (or Motion is Less motion) Playful moments is held, off, its reason in its line, since
   a moment would only show its last frame. There is no free accent colour or font (colour carries meaning, one type
   pair) and no text size (the browser's zoom covers it).

   The region: `loading` its bones; a failed load (`loadFailed`) the empty view with its code and Try again; `empty`
   nothing changed yet (a line says light and motion follow the device); `running` a row saving, `failed` one put back,
   `asking` the device asking for less motion: each is what its rows say. Read-only: the controls are read.

   Daily settings stay calm: no playful layer of its own. One look.

   Parts: core-card, core-segmented, core-select, core-switch, core-skeleton, core-icon, core-language, core-motion,
   core-states, settings-row, settings-layout-block (useSettingSave), empty-view, theme-switch (useTheme). */

import "../../core/tokens.css";
import "./appearance-block.css";
import { type ComponentProps, useImperativeHandle, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";
import { Card } from "../../core/card/Card";
import { Icon } from "../../core/icon/Icon";
import { CloudOff } from "../../core/icon/icons";
import { fill, useWords } from "../../core/language";
import { useStill } from "../../core/motion";
import { Segmented } from "../../core/segmented/Segmented";
import { Select, SelectItem } from "../../core/select/Select";
import { Bone, Skeleton } from "../../core/skeleton/Skeleton";
import type { Region } from "../../core/states";
import { Switch } from "../../core/switch/Switch";
import { EmptyView } from "../../empty-view/EmptyView";
import { SettingsGroup, SettingsRow } from "../../settings-row/SettingsRow";
import { applyTheme, useTheme } from "../../theme-switch/ThemeSwitch";
import { THEME_DARK_QUERY, type ThemeChoice } from "../../theme-switch/theme";
import { useSettingSave } from "../settings-layout-block/SettingsLayoutBlock";

/** Where the region is: the six words every block shares (core/states.ts Region); it rests on `done`. */
export type AppearanceBlockRegion = Region;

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

/** Its words; a pack gives them as "appearance-block" (core-language). */
export type AppearanceBlockLabels = {
  title?: string;
  untouched?: string;
  look?: string;
  light?: string;
  lightHint?: string;
  device?: string;
  day?: string;
  night?: string;
  lightFailed?: string;
  theme?: string;
  themeHint?: string;
  classic?: string;
  modern?: string;
  movement?: string;
  motion?: string;
  motionHint?: string;
  less?: string;
  playful?: string;
  playfulHint?: string;
  heldByDevice?: string;
  heldByMotion?: string;
  sounds?: string;
  soundsHint?: string;
  rolledBack?: string;
  loading?: string;
  loadFailed?: string;
  loadFailedHint?: string;
  retry?: string;
};

export const APPEARANCE_BLOCK_LABELS = {
  title: "Appearance",
  untouched: "Nothing changed yet: light and motion follow this device.",
  look: "Look",
  light: "Light",
  lightHint: "Match device follows day and night on its own.",
  device: "Match device",
  day: "Day",
  night: "Night",
  lightFailed: "Couldn't switch to {next}, so it's back to {now}.",
  theme: "Theme",
  themeHint: "Modern puts the work on a dark frame, with round buttons and softer shadows.",
  classic: "Classic",
  modern: "Modern",
  movement: "Motion and sound",
  motion: "Motion",
  motionHint: "Less motion keeps the work still: no slides, no breathing lights.",
  less: "Less motion",
  playful: "Playful moments",
  playfulHint: "A small cheer on firsts and wins: a first agent, a finished goal. Daily work stays calm.",
  heldByDevice: "This device asks for less motion, so moments show their last frame only.",
  heldByMotion: "Less motion is on, so moments show their last frame only.",
  sounds: "Sounds",
  soundsHint: "A soft tick when an agent needs you. Off at first.",
  rolledBack: "Couldn't save the change. It's back to how it was.",
  loading: "Loading appearance",
  loadFailed: "Couldn't load your appearance settings",
  loadFailedHint: "This device keeps how it looks now.",
  retry: "Try again",
} satisfies Required<AppearanceBlockLabels>;

export type AppearanceBlockProps = Omit<ComponentProps<"section">, "children" | "title" | "onChange"> & {
  /** This device's appearance, as saved; left out, the defaults (playful moments on, sounds off). */
  values?: AppearanceBlockValues;
  /** Save one setting the moment it changes. A promise keeps its row busy; a refusal puts it back and says so, with Try
   *  again. Left out, the controls are read. */
  onSave?: <K extends keyof AppearanceBlockValues>(key: K, value: AppearanceBlockValues[K]) => unknown;
  /** The device asks for less motion; left out, read from the device (and an app's own reduced motion above). */
  lessMotion?: boolean;
  /** Where the region is; `done` by default. */
  region?: AppearanceBlockRegion;
  /** The load failed: the empty view says so with its code and Try again, in the page's place. */
  loadFailed?: boolean;
  /** The failed load's code ("appearance/503/unavailable"). */
  loadCode?: string;
  onRetry?: () => unknown;
  /** Its groups' heading level (2): set it to where the block sits in the page's outline. */
  level?: 2 | 3 | 4;
  /** It can be read, not changed. */
  readOnly?: boolean;
  labels?: AppearanceBlockLabels;
  /** A refused change or retry is handed back here; never rethrown. */
  onActionError?: (error: unknown) => unknown;
};

export function AppearanceBlock({
  values = APPEARANCE_DEFAULTS,
  onSave,
  lessMotion,
  region = "done",
  loadFailed,
  loadCode,
  onRetry,
  level = 2,
  readOnly,
  labels,
  onActionError,
  className,
  ref,
  ...rest
}: AppearanceBlockProps) {
  const words = useWords("appearance-block", APPEARANCE_BLOCK_LABELS, labels);
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  const still = useStill(root);
  const off = readOnly || !onSave;
  const change =
    <K extends keyof AppearanceBlockValues>(key: K) =>
    (v: AppearanceBlockValues[K]) =>
      onSave?.(key, v);
  const options = { onActionError, root, failed: words.rolledBack };
  // the light the person asked for last, so a refusal names it ("Couldn't switch to Night…")
  const lights = { device: words.device, day: words.day, night: words.night };
  const [asked, setAsked] = useState<AppearanceBlockLight>(values.light);
  const light = useSettingSave(values.light, change("light"), {
    ...options,
    failed: fill(words.lightFailed, { next: lights[asked], now: lights[values.light] }),
  });
  const look = useSettingSave(values.look ?? "classic", change("look"), options);
  const motion = useSettingSave(values.motion, change("motion"), options);
  const playful = useSettingSave(values.playful, change("playful"), options);
  const sounds = useSettingSave(values.sounds, change("sounds"), options);
  // playful moments are held while motion is less: the device's ask, or this setting's own
  const held = motion.value === "less" ? words.heldByMotion : (lessMotion ?? still) ? words.heldByDevice : undefined;

  let body = null;
  if (loadFailed)
    body = (
      <Card className="mu-appearance-block-empty">
        <EmptyView
          icon={<Icon icon={CloudOff} size={20} />}
          tone="fail"
          title={words.loadFailed}
          hint={words.loadFailedHint}
          code={loadCode}
          action={onRetry ? { label: words.retry, onAction: onRetry } : undefined}
          onActionError={onActionError}
        />
      </Card>
    );
  else if (region !== "loading")
    body = (
      <>
        {region === "empty" && <p className="mu-appearance-block-note">{words.untouched}</p>}
        <SettingsGroup title={words.look} level={level}>
          <SettingsRow
            title={words.light}
            hint={words.lightHint}
            busy={light.busy}
            error={light.error}
            onRetry={light.retry}
            control={
              <Segmented
                label={words.light}
                fill
                size={28}
                value={light.value}
                onValueChange={(v) => {
                  if (off || light.busy) return;
                  setAsked(v);
                  light.set(v);
                }}
                options={[
                  { value: "device", children: lights.device },
                  { value: "day", children: lights.day },
                  { value: "night", children: lights.night },
                ]}
              />
            }
          />
          {values.look && (
            <SettingsRow
              title={words.theme}
              hint={words.themeHint}
              busy={look.busy}
              error={look.error}
              onRetry={look.retry}
              control={
                <Segmented
                  label={words.theme}
                  fill
                  size={28}
                  value={look.value}
                  onValueChange={(v) => {
                    if (off || look.busy) return;
                    look.set(v);
                  }}
                  options={[
                    { value: "classic", children: words.classic },
                    { value: "modern", children: words.modern },
                  ]}
                />
              }
            />
          )}
        </SettingsGroup>
        <SettingsGroup title={words.movement} level={level}>
          <SettingsRow
            title={words.motion}
            hint={words.motionHint}
            busy={motion.busy}
            error={motion.error}
            onRetry={motion.retry}
            control={(row) => (
              <Select
                {...row.props}
                size={32}
                fit="items"
                items={{ device: words.device, less: words.less }}
                value={motion.value}
                readOnly={off}
                onValueChange={(v) => v && motion.set(v as AppearanceBlockMotion)}
              >
                <SelectItem value="device">{words.device}</SelectItem>
                <SelectItem value="less">{words.less}</SelectItem>
              </Select>
            )}
          />
          <SettingsRow
            title={words.playful}
            hint={words.playfulHint}
            busy={playful.busy}
            error={playful.error}
            onRetry={playful.retry}
            disabled={!!held}
            reason={held}
            control={(row) => (
              <Switch
                {...row.props}
                size={20}
                checked={!held && playful.value}
                onCheckedChange={playful.set}
                busy={row.busy}
                readOnly={off}
              />
            )}
          />
          <SettingsRow
            title={words.sounds}
            hint={words.soundsHint}
            busy={sounds.busy}
            error={sounds.error}
            onRetry={sounds.retry}
            control={(row) => (
              <Switch
                {...row.props}
                size={20}
                checked={sounds.value}
                onCheckedChange={sounds.set}
                busy={row.busy}
                readOnly={off}
              />
            )}
          />
        </SettingsGroup>
      </>
    );

  return (
    <section
      data-slot="appearance-block"
      aria-label={words.title}
      {...rest}
      ref={root}
      data-mu-system
      data-region={region}
      data-load-failed={loadFailed || undefined}
      data-readonly={readOnly || undefined}
      aria-busy={region === "loading" || undefined}
      className={cn("mu-appearance-block", className)}
    >
      <Skeleton
        ready={region !== "loading" || !!loadFailed}
        label={words.loading}
        shape={
          <div className="mu-appearance-block-bones">
            <Bone kind="line" width={80} />
            <Bone kind="block" width="100%" height={72} />
            <Bone kind="line" width={140} />
            <Bone kind="block" width="100%" height={196} />
          </div>
        }
      >
        {body && <div className="mu-appearance-block-body">{body}</div>}
      </Skeleton>
    </section>
  );
}
