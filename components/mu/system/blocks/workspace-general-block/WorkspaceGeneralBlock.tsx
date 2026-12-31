"use client";
// @mu-release 1.0.0

/* ══ Workspace general ═════════════════════════════════════
   The workspace's mark, name and address, the defaults new people start with, and where its data lives.

   A settings page's body, under the settings layout's title and line, for an admin. Workspace: the mark's row
   (avatar-upload's `mark`: the rounded square, Upload or Change and Remove, the crop window, the ring while it
   uploads), then Name and Address, 36 fields 16 apart, 16 in from the card's rows; the address carries its host
   before the words (app.example.com/). For new people: Language, Time zone for routines (32 selects) and Week starts
   on (a 28 segmented); each person can change these for themselves. Where it lives: the data region (a link row, set
   when the workspace was made) and the workspace ID (a value row with its copy key). The five fields save together
   through the core save bar at the column's foot; the mark saves on its own as it uploads.

   The address can change after it is made: while a new one is unsaved a banner says old links and invites go to it
   for 30 days, then stop. A taken address (`addressError`, the host's words with a free one to try) says so under the
   field, and Save is held with its reason until the address is free. No danger zone here: leaving or deleting a
   workspace lives on its own page.

   The region: `loading` its bones; a failed load (`loadFailed`) the empty view with its code and Try again;
   `empty` a new workspace (no mark, no name: the name's line says Untitled workspace); `running`, `asking` and
   `failed` are what its own parts say (the mark's ring and Saving…; the banner; the taken address). Read-only (not
   an admin): the fields are read and the mark has no keys.

   `playful` (off by default): a mark that lands pops once (avatar-upload's own). Calm, one look.

   Parts: core-card, core-field, core-select, core-segmented, core-skeleton, core-save-bar, core-icon, core-language,
   core-states, settings-row, banner, empty-view, avatar-upload. */

import "../../core/tokens.css";
import "./workspace-general-block.css";
import { type ComponentProps, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { AvatarUpload, type AvatarUploadLabels, type AvatarUploadPicture } from "../../avatar-upload/AvatarUpload";
import { Banner } from "../../banner/Banner";
import { Card } from "../../core/card/Card";
import { Field } from "../../core/field/Field";
import { useDraft } from "../../core/held-draft";
import { Icon } from "../../core/icon/Icon";
import { CloudOff } from "../../core/icon/icons";
import { fill, useWords } from "../../core/language";
import { SaveBar } from "../../core/save-bar/SaveBar";
import { Segmented } from "../../core/segmented/Segmented";
import { Select, SelectItem } from "../../core/select/Select";
import { Bone, Skeleton } from "../../core/skeleton/Skeleton";
import type { Region } from "../../core/states";
import { EmptyView } from "../../empty-view/EmptyView";
import { SettingsGroup, SettingsRow } from "../../settings-row/SettingsRow";

/** Where the region is: the six words every block shares (core/states.ts Region); it rests on `done`. */
export type WorkspaceGeneralBlockRegion = Region;

/** The day a week starts on, for new people. */
export type WorkspaceGeneralBlockWeek = "monday" | "sunday";

/** The workspace, as saved. `language` and `zone` are the values of `languages` and `zones`. */
export type WorkspaceGeneralBlockWorkspace = {
  name: string;
  /** Its address after the host ("cottoncandy"). */
  address: string;
  language: string;
  zone: string;
  week: WorkspaceGeneralBlockWeek;
  /** Where its data lives, in words ("EU · Frankfurt"). */
  dataRegion: string;
  /** Its ID ("ws_4kq9cottoncandy"). */
  id: string;
  /** Its mark; left out, its initials. */
  mark?: string;
};

/** The fields that save together. */
export type WorkspaceGeneralBlockFields = Pick<
  WorkspaceGeneralBlockWorkspace,
  "name" | "address" | "language" | "zone" | "week"
>;

/** One choice in a select: its value and its words. */
export type WorkspaceGeneralBlockOption = { value: string; label: string };

/** Its words; a pack gives them as "workspace-general-block" (core-language). */
export type WorkspaceGeneralBlockLabels = {
  title?: string;
  workspace?: string;
  name?: string;
  untitled?: string;
  address?: string;
  addressHint?: string;
  moveTitle?: string;
  moveLine?: string;
  takenReason?: string;
  people?: string;
  peopleHint?: string;
  language?: string;
  zone?: string;
  week?: string;
  monday?: string;
  sunday?: string;
  lives?: string;
  dataRegion?: string;
  dataRegionHint?: string;
  id?: string;
  idHint?: string;
  changes?: { one?: string; other: string };
  discard?: string;
  save?: string;
  saving?: string;
  saved?: string;
  saveFailed?: string;
  unsaved?: string;
  loading?: string;
  loadFailed?: string;
  loadFailedHint?: string;
  retry?: string;
};

export const WORKSPACE_GENERAL_BLOCK_LABELS = {
  title: "General",
  workspace: "Workspace",
  name: "Name",
  untitled: "Untitled workspace",
  address: "Address",
  addressHint: "Letters, numbers and dashes.",
  moveTitle: "Old links redirect for 30 days",
  moveLine: "Links and invites to {host}{now} go to {host}{next} for 30 days after you save, then stop working.",
  takenReason: "Pick an address that's free.",
  people: "For new people",
  peopleHint: "Each person can change these for themselves.",
  language: "Language",
  zone: "Time zone for routines",
  week: "Week starts on",
  monday: "Monday",
  sunday: "Sunday",
  lives: "Where it lives",
  dataRegion: "Data region",
  dataRegionHint: "Set when the workspace was made.",
  id: "Workspace ID",
  idHint: "For support and the API.",
  changes: { one: "{count} unsaved change", other: "{count} unsaved changes" },
  discard: "Discard",
  save: "Save",
  saving: "Saving…",
  saved: "Saved",
  saveFailed: "Couldn't save. Your changes are kept.",
  unsaved: "Unsaved changes",
  loading: "Loading the workspace's settings",
  loadFailed: "Couldn't load the workspace's settings",
  loadFailedHint: "Nothing about the workspace changed.",
  retry: "Try again",
} satisfies Required<WorkspaceGeneralBlockLabels>;

export type WorkspaceGeneralBlockProps = Omit<ComponentProps<"section">, "children" | "title"> & {
  /** The workspace, as saved. */
  workspace: WorkspaceGeneralBlockWorkspace;
  /** The languages new people can start with, each in its own words. Left out, no Language row. */
  languages?: readonly WorkspaceGeneralBlockOption[];
  /** The time zones routines can start in. */
  zones: readonly WorkspaceGeneralBlockOption[];
  /** The address's host, before the words; "app.example.com/" by default. */
  host?: string;
  /** The fields changed and not saved yet, held by you (with onDraftChange) or by the block. */
  draft?: Partial<WorkspaceGeneralBlockFields>;
  defaultDraft?: Partial<WorkspaceGeneralBlockFields>;
  onDraftChange?: (draft: Partial<WorkspaceGeneralBlockFields>) => void;
  /** Save the changed fields together: a promise keeps Save busy; a refusal's words show in the bar, and the changes
   *  stay. Hand back the saved `workspace` once it lands. */
  onSave?: (changes: Partial<WorkspaceGeneralBlockFields>) => unknown;
  /** Why the address can't be had ("cotton-candy is taken. Try cottoncandy-hq."): said under the field, and Save is
   *  held until it is free. */
  addressError?: string;
  /** The mark is cropped: upload it (avatar-upload's onUpload). A promise keeps the row busy. */
  onUpload?: (picture: AvatarUploadPicture) => unknown;
  /** How far the mark's upload is, 0 to 100; left out, the ring turns. */
  uploadProgress?: number;
  /** Stop the mark's upload. */
  onUploadStop?: () => unknown;
  /** Take the mark away; left out, no Remove. */
  onRemoveMark?: () => unknown;
  /** Why the last mark was refused, when the host holds it. */
  markError?: string;
  /** A mark the host already holds (pasted, or dropped on the page): the crop window opens on it. */
  markPicked?: File;
  /** Where the data region row goes (a page on where data lives); left out, the region is said, not linked. */
  onOpenDataRegion?: () => void;
  /** Where the region is; `done` by default. */
  region?: WorkspaceGeneralBlockRegion;
  /** The load failed: the empty view says so with its code and Try again, in the page's place. */
  loadFailed?: boolean;
  /** The failed load's code ("workspace/503/unavailable"). */
  loadCode?: string;
  onRetry?: () => unknown;
  /** Its groups' heading level (2): set it to where the block sits in the page's outline. */
  level?: 2 | 3 | 4;
  /** It can be read, not changed (not an admin): the fields are read, and the mark has no keys. */
  readOnly?: boolean;
  /** The playful layer: a mark that lands pops once. Off by default. */
  playful?: boolean;
  labels?: WorkspaceGeneralBlockLabels;
  /** The mark row's own words (avatar-upload's); a pack gives them as "avatar-upload". */
  markLabels?: AvatarUploadLabels;
  /** A refused save, upload, remove or retry is handed back here; never rethrown. */
  onActionError?: (error: unknown) => unknown;
};

/** Letters, numbers and dashes, as the line under it says. */
const ADDRESS = /^[\p{L}\p{M}\p{N}-]+$/u;
const FIELDS = ["name", "address", "language", "zone", "week"] as const;
const NO_DRAFT: Partial<WorkspaceGeneralBlockFields> = {};
const optionsOf = (list: readonly WorkspaceGeneralBlockOption[]) =>
  Object.fromEntries(list.map((o) => [o.value, o.label]));

export function WorkspaceGeneralBlock({
  workspace,
  languages,
  zones,
  host = "app.example.com/",
  draft,
  defaultDraft = NO_DRAFT,
  onDraftChange,
  onSave,
  addressError,
  onUpload,
  uploadProgress,
  onUploadStop,
  onRemoveMark,
  markError,
  markPicked,
  onOpenDataRegion,
  region = "done",
  loadFailed,
  loadCode,
  onRetry,
  level = 2,
  readOnly,
  playful,
  labels,
  markLabels,
  onActionError,
  className,
  ref,
  ...rest
}: WorkspaceGeneralBlockProps) {
  const words = useWords("workspace-general-block", WORKSPACE_GENERAL_BLOCK_LABELS, labels);
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  // what was typed stays with its own workspace, and a field that is saved is no longer a change
  const [held, setHeld, send] = useDraft<WorkspaceGeneralBlockFields>({
    of: workspace.id,
    saved: workspace,
    draft,
    defaultDraft,
    onDraftChange,
  });

  // what each field shows (the draft, else as saved), and the fields changed
  const shown: WorkspaceGeneralBlockFields = {
    name: held.name ?? workspace.name,
    address: held.address ?? workspace.address,
    language: held.language ?? workspace.language,
    zone: held.zone ?? workspace.zone,
    week: held.week ?? workspace.week,
  };
  const changes: Partial<WorkspaceGeneralBlockFields> = {};
  for (const k of FIELDS) if (shown[k] !== workspace[k]) Object.assign(changes, { [k]: shown[k] });
  const count = Object.keys(changes).length;
  // an address that can't be one is said once its field is left, and Save waits for it
  const [left, setLeft] = useState<string>();
  const bad = changes.address !== undefined && !ADDRESS.test(changes.address);
  const wrong = addressError ?? (bad && left === shown.address ? words.addressHint : undefined);
  const set = <K extends keyof WorkspaceGeneralBlockFields>(k: K, v: WorkspaceGeneralBlockFields[K]) =>
    setHeld({ ...held, [k]: v });
  const pick = (k: "language" | "zone", list: readonly WorkspaceGeneralBlockOption[]) => (row: { props: object }) => (
    <Select
      {...row.props}
      size={32}
      fit="items"
      items={optionsOf(list)}
      value={shown[k]}
      readOnly={readOnly}
      onValueChange={(v) => v != null && set(k, String(v))}
    >
      {list.map((o) => (
        <SelectItem key={o.value} value={o.value}>
          {o.label}
        </SelectItem>
      ))}
    </Select>
  );

  let body = null;
  if (loadFailed)
    body = (
      <Card className="mu-workspace-general-block-empty">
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
        {changes.address && !bad && !addressError && (
          <Banner tone="ask" title={words.moveTitle}>
            {fill(words.moveLine, { host, now: workspace.address, next: changes.address })}
          </Banner>
        )}
        <SettingsGroup title={words.workspace} level={level}>
          <AvatarUpload
            mark
            name={shown.name || words.untitled}
            src={workspace.mark}
            onUpload={onUpload}
            progress={uploadProgress}
            onUploadStop={onUploadStop}
            onRemove={onRemoveMark}
            error={markError}
            picked={markPicked}
            readOnly={readOnly}
            playful={playful}
            labels={markLabels}
            onActionError={onActionError}
          />
          <div className="mu-workspace-general-block-form">
            <Field
              size={36}
              label={words.name}
              dir="auto"
              value={shown.name}
              placeholder={words.untitled}
              readOnly={readOnly}
              onChange={(e) => set("name", e.target.value)}
            />
            <Field
              size={36}
              label={words.address}
              dir="auto"
              value={shown.address}
              start={<span className="mu-workspace-general-block-host">{host}</span>}
              hint={wrong ? undefined : words.addressHint}
              error={wrong}
              onBlur={() => setLeft(shown.address)}
              spellCheck={false}
              autoCapitalize="none"
              readOnly={readOnly}
              onChange={(e) => set("address", e.target.value)}
            />
          </div>
        </SettingsGroup>
        <SettingsGroup title={words.people} hint={words.peopleHint} level={level}>
          {languages && <SettingsRow title={words.language} control={pick("language", languages)} />}
          <SettingsRow title={words.zone} control={pick("zone", zones)} />
          <SettingsRow
            title={words.week}
            control={
              <Segmented
                label={words.week}
                fill
                size={28}
                value={shown.week}
                onValueChange={(v) => !readOnly && set("week", v)}
                options={[
                  { value: "monday", children: words.monday },
                  { value: "sunday", children: words.sunday },
                ]}
              />
            }
          />
        </SettingsGroup>
        <SettingsGroup title={words.lives} level={level}>
          <SettingsRow
            title={words.dataRegion}
            hint={words.dataRegionHint}
            link={onOpenDataRegion ? workspace.dataRegion : undefined}
            onOpen={onOpenDataRegion}
            control={
              onOpenDataRegion ? undefined : (
                <span className="mu-workspace-general-block-said">{workspace.dataRegion}</span>
              )
            }
          />
          <SettingsRow title={words.id} hint={words.idHint} value={workspace.id} />
        </SettingsGroup>
        {!readOnly && (
          <SaveBar
            count={count}
            onSave={onSave && (() => send(changes, () => onSave(changes)))}
            onDiscard={() => setHeld(NO_DRAFT)}
            disabled={!!addressError || bad}
            reason={addressError ? words.takenReason : bad ? words.addressHint : undefined}
            onActionError={onActionError}
            labels={{
              changes: words.changes,
              discard: words.discard,
              save: words.save,
              saving: words.saving,
              saved: words.saved,
              failed: words.saveFailed,
              name: words.unsaved,
            }}
          />
        )}
      </>
    );

  return (
    <section
      data-slot="workspace-general-block"
      aria-label={words.title}
      {...rest}
      ref={root}
      data-mu-system
      data-region={region}
      data-load-failed={loadFailed || undefined}
      data-readonly={readOnly || undefined}
      aria-busy={region === "loading" || undefined}
      className={cn("mu-workspace-general-block", className)}
    >
      <Skeleton
        ready={region !== "loading" || !!loadFailed}
        label={words.loading}
        shape={
          <div className="mu-workspace-general-block-bones">
            <Bone kind="line" width={120} />
            <Bone kind="block" width="100%" height={248} />
            <Bone kind="line" width={140} />
            <Bone kind="block" width="100%" height={176} />
            <Bone kind="line" width={120} />
            <Bone kind="block" width="100%" height={124} />
          </div>
        }
      >
        {body && <div className="mu-workspace-general-block-body">{body}</div>}
      </Skeleton>
    </section>
  );
}
