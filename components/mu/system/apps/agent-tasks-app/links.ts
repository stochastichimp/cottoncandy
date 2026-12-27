// @mu-release 1.0.0
/* The app's ways out: three pages of CottonCandy Pro, each in a tab of its own. Change them here, hand your own to
   `links`, or take them out with `links={false}`. Their addresses end in `utm_source=tasks-app`, which tells our site
   the visit came from this app: it is part of the link and nothing else is sent. */
import type { IconGlyph } from "../../core/icon/Icon";
import { Bot, MessageSquare, Workflow } from "../../core/icon/icons";

/** One way out: at the rail's foot at a desk, on the page's last line on a phone. */
export type AgentTasksLink = {
  id: string;
  /** Its name; left out, the app's own word for its `id` (chat, agents, workflow), in the app's language. */
  label?: string;
  href: string;
  icon: IconGlyph;
  /** A page of CottonCandy Pro: its name says so. */
  pro?: boolean;
};

const FROM = "?utm_source=tasks-app&utm_medium=app";

export const LINKS: readonly AgentTasksLink[] = [
  {
    id: "chat",
    href: `https://cottoncandy.dev/system/chat-screen${FROM}`,
    icon: MessageSquare,
    pro: true,
  },
  { id: "agents", href: `https://cottoncandy.dev/system/agent-screen${FROM}`, icon: Bot, pro: true },
  {
    id: "workflow",
    href: `https://cottoncandy.dev/system/workflow-screen${FROM}`,
    icon: Workflow,
    pro: true,
  },
];
