"use client";

/* The first screen of an app with agents: every chat and what each agent is doing, and a new one ready to start.
   Made only from the pieces in this repository. Hand it your own agents and send the words where your agent listens. */
import { useState } from "react";
import { type SidebarChat, SidebarBlock } from "@/components/mu/system/blocks/sidebar-block/SidebarBlock";
import { TopBarBlock } from "@/components/mu/system/blocks/top-bar-block/TopBarBlock";
import { Key } from "@/components/mu/system/core/key/Key";
import { WorkingDots } from "@/components/mu/system/core/working-dots/WorkingDots";
import { AgentFace } from "@/components/mu/system/entity-row/AgentFace";
import { VoiceComposer } from "@/components/mu/voice-composer/VoiceComposer";
import "./agent-chats.css";

const PINNED: SidebarChat[] = [
  { id: "juniper", name: "Juniper", bot: "petrol", state: "asking", tag: "Your turn", last: "Book the Leeds van for Friday?", when: "2m", unread: 1 },
  { id: "atlas", name: "Atlas", bot: "navy", state: "running", doing: "Matching receipts", progress: "31 of 43", when: "now" },
];
const FOLDERS = [
  {
    id: "shop",
    name: "Spring window",
    chats: [
      { id: "quill", name: "Quill", bot: "clay", last: "The Casa Ruiz letter is ready", when: "09:12" },
      { id: "sorrel", name: "Sorrel", bot: "sage", last: "Six photos resized, named", when: "08:40" },
    ] satisfies SidebarChat[],
  },
  {
    id: "books",
    name: "Accounts",
    chats: [
      { id: "ledger", name: "Ledger", bot: "plum", state: "failed", tag: "Failed", last: "The bank wants a new sign-in", when: "Mon" },
      { id: "tally", name: "Tally", bot: "sand", last: "February is closed", when: "Mon" },
    ] satisfies SidebarChat[],
  },
];
const IDEAS = ["Chase the three late invoices", "Plan next week's deliveries", "Summarise what customers asked today"];

export type AgentChatsProps = { form?: "desk" | "phone"; onSend?: (text: string) => Promise<unknown> | undefined };

export function AgentChats({ form = "desk", onSend }: AgentChatsProps) {
  const phone = form === "phone";
  const [draft, setDraft] = useState("");
  /* what was said last, and whether your agent has it */
  const [sent, setSent] = useState<{ text: string; taken: boolean }>();
  const [refused, setRefused] = useState(false);

  async function send(text: string) {
    const before = sent;
    const now = { text, taken: false };
    setRefused(false);
    setSent(now);
    try {
      await onSend?.(text);
      setSent((s) => (s === now ? { text, taken: true } : s));
    } catch {
      setSent((s) => (s === now ? before : s));
      setRefused(true);
      return false; // the box says it wasn't sent, and has the words again
    }
  }

  return (
    <div className="agent-chats" data-form={form} data-mu-system="core" data-mu-surface="ours" data-mu-light="calm">
      <TopBarBlock form={form} windowKeys={!phone} title="New chat" phone={{ name: "New chat", line: "With Atlas" }} />
      {!phone && (
        <aside className="agent-chats-side" data-mu-system="core" data-mu-chrome="">
          <SidebarBlock pinned={PINNED} folders={FOLDERS} onNew={() => {
              setSent(undefined);
              setRefused(false);
            }} />
        </aside>
      )}
      <main className="agent-chats-page">
        <div className="agent-chats-middle" data-talking={sent ? "" : undefined} aria-live="polite">
          {sent ? (
            <>
              <p className="agent-chats-said">{sent.text}</p>
              {sent.taken ? (
                <p className="agent-chats-doing">
                  <AgentFace size={32} tint="navy" mark="running" />
                  Atlas is on it <WorkingDots />
                </p>
              ) : (
                <p className="agent-chats-doing">Sending to Atlas</p>
              )}
            </>
          ) : (
            <>
              <span className="agent-chats-face">
                <AgentFace size={36} tint="navy" />
              </span>
              <h2>What should Atlas do?</h2>
              <p>Type it, say it, or start from one of these.</p>
              <div className="agent-chats-ideas">
                {IDEAS.map((idea) => (
                  <Key key={idea} size={32} onClick={() => setDraft(idea)}>
                    {idea}
                  </Key>
                ))}
              </div>
            </>
          )}
        </div>
        {refused && <p className="agent-chats-unsent">That didn't reach Atlas. Send it again when you're ready.</p>}
        <VoiceComposer
          value={draft}
          onValueChange={setDraft}
          placeholder="Ask Atlas for anything"
          onAttach={() => {}}
          onSend={send}
        />
      </main>
    </div>
  );
}
