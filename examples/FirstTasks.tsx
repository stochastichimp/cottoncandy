"use client";
import { AgentTasksApp } from "@/components/mu/system/apps/agent-tasks-app/AgentTasksApp";
import { useSampleAgents } from "@/components/mu/system/apps/agent-tasks-app/sample-agents";

const me = { id: "me", name: "Asha" };

export default function App() {
  return (
    <div className="grid h-dvh">
      <AgentTasksApp agents={useSampleAgents(me)} me={me} />
    </div>
  );
}
