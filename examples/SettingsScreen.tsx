"use client";

/* A settings area: yours and the workspace's in one list, a page of settings beside it, each change saved or put back.
   Made only from the pieces in this repository. Hand it your own person, pages and saves. */
import { useState } from "react";
import { AppearanceBlock } from "@/components/mu/system/blocks/appearance-block/AppearanceBlock";
import { ProfileBlock, type ProfileBlockPerson } from "@/components/mu/system/blocks/profile-block/ProfileBlock";
import { SettingsLayoutBlock, type SettingsLayoutData, SettingsLayoutNav, type SettingsScope } from "@/components/mu/system/blocks/settings-layout-block/SettingsLayoutBlock";
import { TopBarBlock } from "@/components/mu/system/blocks/top-bar-block/TopBarBlock";
import { WorkspaceGeneralBlock } from "@/components/mu/system/blocks/workspace-general-block/WorkspaceGeneralBlock";
import { EmptyView } from "@/components/mu/system/empty-view/EmptyView";
import { Icon } from "@/components/mu/system/core/icon/Icon";
import { Bell, Building2, Keyboard, Laptop, Palette, ShieldCheck, UserRound } from "@/components/mu/system/core/icon/icons";
import "./screens.css";

const icon = (glyph: typeof UserRound) => <Icon icon={glyph} size={16} />;
const DATA: SettingsLayoutData = {
  yours: [
    { id: "you", title: "You", pages: [{ id: "profile", label: "Profile", icon: icon(UserRound) }, { id: "look", label: "Appearance", icon: icon(Palette) }] },
    { id: "work", title: "Your work", pages: [{ id: "alerts", label: "Notifications", icon: icon(Bell), count: 2 }, { id: "keys", label: "Shortcuts", icon: icon(Keyboard) }] },
    { id: "in", title: "Signing in", pages: [{ id: "security", label: "Password", icon: icon(ShieldCheck) }, { id: "devices", label: "Devices", icon: icon(Laptop) }] },
  ],
  workspace: [{ id: "shop", title: "Shop", pages: [{ id: "general", label: "General", icon: icon(Building2) }] }],
};
const ZONES = [
  { value: "Europe/London", label: "London" },
  { value: "Europe/Madrid", label: "Madrid" },
  { value: "Asia/Tokyo", label: "Tokyo" },
];
const LANGUAGES = [
  { value: "en-GB", label: "English (UK)" },
  { value: "es", label: "Español" },
  { value: "ja", label: "日本語" },
];

export type SettingsScreenProps = { form?: "desk" | "phone"; face?: string };

export function SettingsScreen({ form = "desk", face }: SettingsScreenProps) {
  const [scope, setScope] = useState<SettingsScope>("yours");
  const [at, setAt] = useState("profile");
  const [person, setPerson] = useState<ProfileBlockPerson>({ name: "Lucía Navarro", email: "lucia@cottoncandy.example", zone: "Europe/London", language: "en-GB", photo: face });
  const [look, setLook] = useState({ light: "device", motion: "device", playful: true, sounds: false } as const);
  const phone = form === "phone";
  const nav = { data: DATA, scope, onScopeChange: setScope, at, onNavigate: setAt };
  return (
    <div className="screen screen-wide-side" data-form={form} data-mu-system="core" data-mu-surface="ours" data-mu-light="calm">
      <TopBarBlock form={form} windowKeys={!phone} title={at === "profile" ? "Profile" : "Settings"} phone={{ name: "Profile", onBack: () => setAt("") }} />
      {!phone && (
        <aside className="screen-side" data-mu-system="core" data-mu-chrome="">
          <SettingsLayoutNav {...nav} />
        </aside>
      )}
      <main className="screen-page screen-settings">
        <SettingsLayoutBlock {...nav}>
          {at === "look" ? (
            <AppearanceBlock values={look} onSave={(key, value) => setLook({ ...look, [key]: value })} />
          ) : at === "general" ? (
            <WorkspaceGeneralBlock
              workspace={{ name: "CottonCandy", address: "cottoncandy", language: "en-GB", zone: "Europe/London", week: "monday", dataRegion: "London", id: "ws_4f8c21" }}
              languages={LANGUAGES}
              zones={ZONES}
            />
          ) : at === "profile" ? (
            <ProfileBlock person={person} zones={ZONES} languages={LANGUAGES} defaultDraft={{ zone: "Europe/Madrid" }} onSave={(changes) => setPerson({ ...person, ...changes })} />
          ) : (
            <EmptyView icon={icon(Laptop)} title="Your own page goes here" />
          )}
        </SettingsLayoutBlock>
      </main>
    </div>
  );
}
