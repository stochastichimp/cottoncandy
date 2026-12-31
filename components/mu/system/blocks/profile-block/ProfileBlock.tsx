"use client";
// @mu-release 1.0.0

/* ══ Profile ═════════════════════════════════════════════
   Your photo, name and email, and the time zone and language that are about you, saved together.

   A settings page's body, under the settings layout's title and line. About you: the photo row (avatar-upload:
   initials or the picture, Upload or Change and Remove, the crop window, the ring while it uploads), then Name and
   Email, 36 fields 16 apart, side by side from 600, 16 in from the card's rows. Time and language: Time zone and
   Language, each a settings row with a 32 select, both about you. The four fields save together through the core
   save bar at the column's foot (the count, Discard, Save; the refusal's words where the count was); the photo
   saves on its own the moment it uploads. A new email is held until its link is opened: while it is unsaved the ask
   banner says a link goes to the new address and the old one stays; once saved, it says the link went, with Send
   again, until the host says it was opened.

   The region: `loading` its bones (a title line, a card, a line, a card); a failed load (`loadFailed`) the empty
   view with its code and Try again, in a card; `empty` a new person (no photo, no name yet: the name's line asks
   for it); `running`, `asking` and `failed` are what its own parts say (the photo's ring and the save bar's
   Saving…; the banner; the bar's refusal). Read-only: the fields are read and the photo has no keys.

   `playful` (off by default): a photo that lands pops once (avatar-upload's own). Calm, one look.

   Parts: core-card, core-field, core-select, core-skeleton, core-save-bar, core-icon, core-language, core-states,
   settings-row, banner, empty-view, avatar-upload. */

import "../../core/tokens.css";
import "./profile-block.css";
import { type ComponentProps, type ReactNode, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { AvatarUpload, type AvatarUploadLabels, type AvatarUploadPicture } from "../../avatar-upload/AvatarUpload";
import { Banner } from "../../banner/Banner";
import type { AvatarTint } from "../../core/avatar/Avatar";
import { Card } from "../../core/card/Card";
import { Field } from "../../core/field/Field";
import { useDraft } from "../../core/held-draft";
import { Icon } from "../../core/icon/Icon";
import { CloudOff } from "../../core/icon/icons";
import { fill, useWords } from "../../core/language";
import { SaveBar } from "../../core/save-bar/SaveBar";
import { Select, SelectItem } from "../../core/select/Select";
import { Bone, Skeleton } from "../../core/skeleton/Skeleton";
import type { Region } from "../../core/states";
import { EmptyView } from "../../empty-view/EmptyView";
import { SettingsGroup, SettingsRow } from "../../settings-row/SettingsRow";

/** Where the region is: the six words every block shares (core/states.ts Region); it rests on `done`. */
export type ProfileBlockRegion = Region;

/** You, as saved. `zone` and `language` are the values of `zones` and `languages`. */
export type ProfileBlockPerson = {
  name: string;
  email: string;
  zone: string;
  language: string;
  /** Your photo; left out, your initials. */
  photo?: string;
  tint?: AvatarTint;
};

/** The fields that save together. */
export type ProfileBlockFields = Pick<ProfileBlockPerson, "name" | "email" | "zone" | "language">;

/** One choice in a select: its value and its words (a language in its own words: English, 日本語). */
export type ProfileBlockOption = { value: string; label: string };

/** Its words; a pack gives them as "profile-block" (core-language). */
export type ProfileBlockLabels = {
  title?: string;
  about?: string;
  name?: string;
  namePlaceholder?: string;
  nameHint?: string;
  email?: string;
  badEmail?: string;
  time?: string;
  zone?: string;
  zoneHint?: string;
  language?: string;
  languageHint?: string;
  checkTitle?: string;
  checkLine?: string;
  sentLine?: string;
  sendAgain?: string;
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

export const PROFILE_BLOCK_LABELS = {
  title: "Profile",
  about: "About you",
  name: "Name",
  namePlaceholder: "Your name",
  nameHint: "Add your name so teammates know it's you.",
  email: "Email",
  /** Under an address that can't be one, once the field is left; Save waits for it. */
  badEmail: "Use an email, like name@example.com",
  time: "Time and language",
  zone: "Time zone",
  zoneHint: "Dates, times and reminders use it.",
  language: "Language",
  languageHint: "Menus and messages use it.",
  checkTitle: "Check your new address",
  checkLine: "We'll send a link to {next} when you save. Until you open it, {now} stays.",
  sentLine: "We sent a link to {next}. Until you open it, {now} stays.",
  sendAgain: "Send again",
  changes: { one: "{count} unsaved change", other: "{count} unsaved changes" },
  discard: "Discard",
  save: "Save",
  saving: "Saving…",
  saved: "Saved",
  saveFailed: "Couldn't save. Your changes are kept.",
  unsaved: "Unsaved changes",
  loading: "Loading your profile",
  loadFailed: "Couldn't load your profile",
  loadFailedHint: "Nothing about you changed.",
  retry: "Try again",
} satisfies Required<ProfileBlockLabels>;

export type ProfileBlockProps = Omit<ComponentProps<"section">, "children" | "title"> & {
  /** Your own groups under these, over the save bar (how they sign in). */
  children?: ReactNode;
  /** A row of your own after Language, with the time: 24 hours or 12. */
  clock?: ReactNode;
  /** You, as saved. */
  person: ProfileBlockPerson;
  /** The time zones to choose from. */
  zones: readonly ProfileBlockOption[];
  /** The languages to choose from, each in its own words. */
  languages: readonly ProfileBlockOption[];
  /** A new email waiting for its link to be opened; until then `person.email` stays. */
  pendingEmail?: string;
  /** The fields changed and not saved yet, held by you (with onDraftChange) or by the block. */
  draft?: Partial<ProfileBlockFields>;
  defaultDraft?: Partial<ProfileBlockFields>;
  onDraftChange?: (draft: Partial<ProfileBlockFields>) => void;
  /** Save the changed fields together: a promise keeps Save busy; a refusal's words show in the bar, and the
   *  changes stay. Hand back the saved `person` (and `pendingEmail` for a new address) once it lands. */
  onSave?: (changes: Partial<ProfileBlockFields>) => unknown;
  /** Send the new address's link again; left out, no Send again. */
  onResend?: () => unknown;
  /** The photo is cropped: upload it (avatar-upload's onUpload). A promise keeps the row busy. */
  onUpload?: (picture: AvatarUploadPicture) => unknown;
  /** How far the photo's upload is, 0 to 100; left out, the ring turns. */
  uploadProgress?: number;
  /** Stop the photo's upload. */
  onUploadStop?: () => unknown;
  /** Take the photo away; left out, no Remove. */
  onRemovePhoto?: () => unknown;
  /** Why the last photo was refused, when the host holds it. */
  photoError?: string;
  /** A photo the host already holds (pasted, or dropped on the page): the crop window opens on it. */
  photoPicked?: File;
  /** Where the region is; `done` by default. */
  region?: ProfileBlockRegion;
  /** The load failed: the empty view says so with its code and Try again, in the page's place. */
  loadFailed?: boolean;
  /** The failed load's code ("profile/503/unavailable"). */
  loadCode?: string;
  onRetry?: () => unknown;
  /** Its groups' heading level (2): set it to where the block sits in the page's outline. */
  level?: 2 | 3 | 4;
  /** It can be read, not changed: the fields are read, and the photo has no keys. */
  readOnly?: boolean;
  /** The playful layer: a photo that lands pops once. Off by default. */
  playful?: boolean;
  labels?: ProfileBlockLabels;
  /** The photo row's own words (avatar-upload's); a pack gives them as "avatar-upload". */
  photoLabels?: AvatarUploadLabels;
  /** A refused save, upload, remove, resend or retry is handed back here; never rethrown. */
  onActionError?: (error: unknown) => unknown;
};

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELDS = ["name", "email", "zone", "language"] as const;
const NO_DRAFT: Partial<ProfileBlockFields> = {};
const optionsOf = (list: readonly ProfileBlockOption[]) => Object.fromEntries(list.map((o) => [o.value, o.label]));

export function ProfileBlock({
  person,
  zones,
  languages,
  pendingEmail,
  draft,
  defaultDraft = NO_DRAFT,
  onDraftChange,
  onSave,
  onResend,
  onUpload,
  uploadProgress,
  onUploadStop,
  onRemovePhoto,
  photoError,
  photoPicked,
  region = "done",
  loadFailed,
  loadCode,
  onRetry,
  level = 2,
  readOnly,
  playful,
  labels,
  photoLabels,
  onActionError,
  clock,
  children,
  className,
  ref,
  ...rest
}: ProfileBlockProps) {
  const words = useWords("profile-block", PROFILE_BLOCK_LABELS, labels);
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement, []);
  // a field that is saved is no longer a change: what is changed elsewhere from then on shows
  const [held, setHeld, send] = useDraft<ProfileBlockFields>({ saved: person, draft, defaultDraft, onDraftChange });

  // the address as it was when its field was left: nothing is wrong while it is being typed
  const [left, setLeft] = useState<string>();

  // what each field shows (the draft, else as saved), and the fields changed: a new email that is already waiting
  // for its link is no change
  const shown: ProfileBlockFields = {
    name: held.name ?? person.name,
    email: held.email ?? person.email,
    zone: held.zone ?? person.zone,
    language: held.language ?? person.language,
  };
  const changes: Partial<ProfileBlockFields> = {};
  for (const k of FIELDS)
    if (shown[k] !== person[k] && !(k === "email" && shown.email === pendingEmail)) changes[k] = shown[k];
  const count = Object.keys(changes).length;
  const set = (k: keyof ProfileBlockFields, v: string) => setHeld({ ...held, [k]: v });

  // the new address: unsaved, a link goes when you save; saved, it went (and can go again)
  const badEmail = changes.email !== undefined && !EMAIL.test(changes.email.trim());
  const fresh = badEmail ? undefined : changes.email;
  const next = fresh ?? pendingEmail;
  const pick = (k: "zone" | "language", list: readonly ProfileBlockOption[]) => (row: { props: object }) => (
    <Select
      {...row.props}
      className="mu-profile-block-pick"
      size={32}
      fit="items"
      // both are as wide as the longer of the two shown, so their edges line up
      items={optionsOf([...zones, ...languages].filter((o) => o.value === shown.zone || o.value === shown.language))}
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
      <Card className="mu-profile-block-empty">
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
        {next && (
          <Banner
            tone="ask"
            title={words.checkTitle}
            action={!fresh && onResend ? { label: words.sendAgain, onAction: onResend } : undefined}
            onActionError={onActionError}
          >
            {fill(fresh ? words.checkLine : words.sentLine, { next, now: person.email })}
          </Banner>
        )}
        <SettingsGroup title={words.about} level={level}>
          <AvatarUpload
            name={shown.name || person.email}
            src={person.photo}
            tint={person.tint}
            onUpload={onUpload}
            progress={uploadProgress}
            onUploadStop={onUploadStop}
            onRemove={onRemovePhoto}
            error={photoError}
            picked={photoPicked}
            readOnly={readOnly}
            playful={playful}
            labels={photoLabels}
            onActionError={onActionError}
          />
          <div className="mu-profile-block-form">
            <Field
              size={36}
              label={words.name}
              dir="auto"
              value={shown.name}
              placeholder={words.namePlaceholder}
              hint={shown.name ? undefined : words.nameHint}
              autoComplete="name"
              readOnly={readOnly}
              onChange={(e) => set("name", e.target.value)}
            />
            <Field
              size={36}
              type="email"
              label={words.email}
              dir="auto"
              value={shown.email}
              autoComplete="email"
              error={badEmail && left === shown.email ? words.badEmail : undefined}
              readOnly={readOnly}
              onBlur={() => setLeft(shown.email)}
              onChange={(e) => set("email", e.target.value)}
            />
          </div>
        </SettingsGroup>
        <SettingsGroup title={words.time} level={level}>
          <SettingsRow title={words.zone} hint={words.zoneHint} control={pick("zone", zones)} />
          <SettingsRow title={words.language} hint={words.languageHint} control={pick("language", languages)} />
          {clock}
        </SettingsGroup>
        {children}
        {!readOnly && (
          <SaveBar
            count={count}
            disabled={badEmail}
            reason={words.badEmail}
            onSave={onSave && (() => send(changes, () => onSave(changes)))}
            onDiscard={() => setHeld(NO_DRAFT)}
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
      data-slot="profile-block"
      aria-label={words.title}
      {...rest}
      ref={root}
      data-mu-system
      data-region={region}
      data-load-failed={loadFailed || undefined}
      data-readonly={readOnly || undefined}
      aria-busy={region === "loading" || undefined}
      className={cn("mu-profile-block", className)}
    >
      <Skeleton
        ready={region !== "loading" || !!loadFailed}
        label={words.loading}
        shape={
          <div className="mu-profile-block-bones">
            <Bone kind="line" width={120} />
            <Bone kind="block" width="100%" height={248} />
            <Bone kind="line" width={160} />
            <Bone kind="block" width="100%" height={124} />
          </div>
        }
      >
        {body && <div className="mu-profile-block-body">{body}</div>}
      </Skeleton>
    </section>
  );
}
