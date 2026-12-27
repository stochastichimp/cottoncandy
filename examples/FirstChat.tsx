import { SidebarBlock } from "@/components/mu/system/blocks/sidebar-block/SidebarBlock";

export default function Page() {
  return (
    <div style={{ width: 320, height: "100vh" }}>
      <SidebarBlock
        pinned={[
          { id: "atlas", name: "Atlas", bot: "navy", state: "running",
            doing: "Matching receipts", progress: "31 of 43", when: "now" },
        ]}
        folders={[
          { id: "books", name: "Accounts", chats: [
            { id: "tally", name: "Tally", bot: "sand", last: "February is closed", when: "Mon" },
          ] },
        ]}
      />
    </div>
  );
}
