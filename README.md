<h1><picture><source media="(prefers-color-scheme: dark)" srcset="previews/brand/logo-night.svg"><img src="previews/brand/logo-day.svg" width="220" height="48" alt="CottonCandy"></picture></h1>

**Free React components for apps that people and AI agents use together.** Add a piece with one command and its TypeScript is yours to change. MIT licensed, no account needed.

[Website](https://cottoncandy.dev?utm_source=github&utm_medium=readme) &ensp; [Components](https://cottoncandy.dev/system/components?utm_source=github&utm_medium=readme) &ensp; [Docs](https://cottoncandy.dev/docs?utm_source=github&utm_medium=readme) &ensp; [Install](#add-a-piece) &ensp; [Pro](#pro)

<a href="LICENSE"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/badges/licence-night.svg"><img src="previews/badges/licence-day.svg" width="90" height="30" alt="Licence MIT"></picture></a> <a href="https://react.dev"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/badges/react-night.svg"><img src="previews/badges/react-day.svg" width="71" height="30" alt="React 19"></picture></a> <a href="https://tailwindcss.com"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/badges/tailwind-night.svg"><img src="previews/badges/tailwind-day.svg" width="105" height="30" alt="Tailwind CSS 4"></picture></a> <a href="https://ui.shadcn.com/docs/cli"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/badges/shadcn-night.svg"><img src="previews/badges/shadcn-day.svg" width="134" height="30" alt="Installs with shadcn"></picture></a> <a href="CHANGELOG.md"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/badges/updated-night.svg"><img src="previews/badges/updated-day.svg" width="149" height="30" alt="Updated 31 Dec 2026"></picture></a> <a href="CATALOG.md"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/badges/pieces-night.svg"><img src="previews/badges/pieces-day.svg" width="112" height="30" alt="Free pieces 156"></picture></a>

```bash
npx shadcn@latest add https://cottoncandy.dev/r/data-table.json
```

That puts in the table at number 5: rows you sort, tick and act on, and a list on a phone. It needs a React app with Tailwind CSS 4 and shadcn set up. No app yet? [Start here](#set-up).

<p><picture>
  <source media="(min-width: 600px) and (prefers-color-scheme: dark)" srcset="previews/page/orders-desk-night.webp">
  <source media="(prefers-color-scheme: dark)" srcset="previews/page/orders-phone-night.webp">
  <source media="(max-width: 599px)" srcset="previews/page/orders-phone-day.webp">
  <img src="previews/page/orders-desk-day.webp" width="1024" alt="An orders screen for a small shop. On the left: a workspace switcher, five places, three agents with robot faces and the signed-in person. On the right: a chart of boxes sold by three shops, a ring showing 71 percent packed, a filter that keeps orders over 60 pounds, and a table of five orders with their status and amounts. Each piece carries a number that matches the key below.">
</picture></p>

**The numbered pieces are free, and their source is in this repository.** The whole screen is yours to copy too: [OrdersScreen.tsx](examples/OrdersScreen.tsx) and its [stylesheet](examples/orders-screen.css).

①&nbsp;[Top&nbsp;bar](components/mu/system/blocks/top-bar-block) &ensp; ②&nbsp;[Area&nbsp;chart](components/mu/system/mu-area-chart) &ensp; ③&nbsp;[Progress&nbsp;ring](components/mu/system/mu-progress-ring) &ensp; ④&nbsp;[Filter&nbsp;bar](components/mu/system/filter-bar) &ensp; ⑤&nbsp;[Data&nbsp;table](components/mu/system/data-table) &ensp; ⑥&nbsp;[Workspace&nbsp;switcher](components/mu/system/workspace-switcher) &ensp; ⑦&nbsp;[Chat&nbsp;list&nbsp;item](components/mu/system/entity-row) &ensp; ⑧&nbsp;[User&nbsp;menu](components/mu/system/user-menu) &ensp; and, on a phone, ⑨&nbsp;[Tab&nbsp;bar](components/mu/system/tab-bar)

<details>
<summary>Add everything in this picture</summary>

```bash
npx shadcn@latest add https://cottoncandy.dev/r/top-bar-block.json https://cottoncandy.dev/r/mu-area-chart.json https://cottoncandy.dev/r/mu-progress-ring.json https://cottoncandy.dev/r/filter-bar.json https://cottoncandy.dev/r/data-table.json https://cottoncandy.dev/r/workspace-switcher.json https://cottoncandy.dev/r/entity-row.json https://cottoncandy.dev/r/user-menu.json https://cottoncandy.dev/r/tab-bar.json
```

</details>

**Building something like this later?** Star the page and it stays in your list of stars. It also helps other people who build with agents find a free set.

[Add a piece](#add-a-piece) &ensp; [With your coding agent](#with-your-coding-agent) &ensp; [Start from what you're building](#start-from-what-youre-building) &ensp; [Why use it](#why-use-it) &ensp; [Press these](#press-these) &ensp; [Set up](#set-up) &ensp; [Use one](#use-one) &ensp; [Make it yours](#make-it-yours) &ensp; [What we hold every piece to](#what-we-hold-every-piece-to) &ensp; [Every piece](#every-piece) &ensp; [When something doesn't work](#when-something-doesnt-work) &ensp; [Updates](#updates) &ensp; [Pro](#pro) &ensp; [Join in](#join-in)

## Add a piece

In a React app with Tailwind CSS 4 and shadcn set up ([start here](#set-up) if yours isn't yet):

```bash
npx shadcn@latest add https://cottoncandy.dev/r/sidebar-block.json
```

Then paste this into a page, such as `app/page.tsx`, and you have a chat to look at:

```tsx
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
```

The sidebar lands in `components/mu/system/blocks/sidebar-block`, with the parts it stands on in `components/mu/system/core`. The first piece brings the parts they all share, so this one is 105 files. After that a piece adds only what is new: the data table is 58 more. Every piece below comes the same way. Only its name changes.

For a whole chat screen, with a page beside the sidebar and a box to type or speak in, copy [AgentChats.tsx](examples/AgentChats.tsx) and its [stylesheet](examples/agent-chats.css). Your own agent answers in `onSend`.

<details>
<summary>Add everything it uses</summary>

```bash
npx shadcn@latest add https://cottoncandy.dev/r/sidebar-block.json https://cottoncandy.dev/r/top-bar-block.json https://cottoncandy.dev/r/core-key.json https://cottoncandy.dev/r/voice-composer.json https://cottoncandy.dev/r/core-working-dots.json
```

</details>

## With your coding agent

Cursor, VS Code, Codex and other coding agents can look through the pieces and add them for you, using shadcn's own MCP server. Two lines, once per project:

```bash
npx shadcn@latest registry add @cottoncandy=https://cottoncandy.dev/r/{name}.json
npx shadcn@latest mcp init --client cursor    # or vscode, codex
```

For Codex the second line prints what to paste into its settings. The others are set up at once; restart your agent so it sees them. Then ask in plain words:

> Show me what @cottoncandy has for an app with agents. Add the sidebar, and list our own agents and their chats in it.

- **Rules.** [cottoncandy.dev/md/rules.md](https://cottoncandy.dev/md/rules.md) tells an agent how to use and restyle the pieces without breaking them. Add the address to your project's `AGENTS.md`.
- **An index.** [cottoncandy.dev/llms.txt](https://cottoncandy.dev/llms.txt) lists every piece in one short file, each with a link to its own page.

## Start from what you're building

A small app that runs as it is, and four screens people build in almost every app. Each picture here is made only of free pieces. One command brings the pieces; the screen that puts them together is in [examples](examples), yours to copy.

### A task app for you and your agents

One list, whoever does the job. An agent stops and asks, you say yes or answer, and it goes on. It works at once, with four sample agents.

```bash
npx shadcn@latest add https://cottoncandy.dev/r/agent-tasks-app.json
```

```tsx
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
```

Your own agents come in through `agents`, in the shape `sample-agents.ts` shows. Three links at its side go to pages of Pro; `links={false}` takes them out. [Try it](https://cottoncandy.dev/system/agent-tasks-app?utm_source=github&utm_medium=readme), or take its parts one at a time: [App frame](https://cottoncandy.dev/system/app-frame-block?utm_source=github&utm_medium=readme), [Task list](https://cottoncandy.dev/system/tasks-block?utm_source=github&utm_medium=readme), [Approvals inbox](https://cottoncandy.dev/system/approvals-block?utm_source=github&utm_medium=readme), [Approval card](https://cottoncandy.dev/system/approval-card?utm_source=github&utm_medium=readme), [Prompt composer](https://cottoncandy.dev/system/prompt-composer?utm_source=github&utm_medium=readme).

### A dashboard

The screen at the top of this page: two charts, a filter and a table, beside the places and agents of the app. It is [OrdersScreen.tsx](examples/OrdersScreen.tsx), with its [stylesheet](examples/orders-screen.css).

### A settings area

People find a setting by its name, change it in place, and see that it saved.

<p><picture>
  <source media="(min-width: 600px) and (prefers-color-scheme: dark)" srcset="previews/page/settings-desk-night.webp">
  <source media="(prefers-color-scheme: dark)" srcset="previews/page/settings-phone-night.webp">
  <source media="(max-width: 599px)" srcset="previews/page/settings-phone-day.webp">
  <img src="previews/page/settings-desk-day.webp" width="1024" alt="A settings window. A sidebar switches between your own settings and the workspace's, with a search field and six pages. The Profile page shows a photo, a name, an email, a time zone changed to Madrid and a language, with a bar that says 1 unsaved change, Discard and Save.">
</picture></p>

```bash
npx shadcn@latest add https://cottoncandy.dev/r/settings-layout-block.json https://cottoncandy.dev/r/profile-block.json https://cottoncandy.dev/r/appearance-block.json https://cottoncandy.dev/r/workspace-general-block.json https://cottoncandy.dev/r/top-bar-block.json https://cottoncandy.dev/r/empty-view.json
```

Brings [Settings layout](https://cottoncandy.dev/system/settings-layout-block?utm_source=github&utm_medium=readme), [Profile settings](https://cottoncandy.dev/system/profile-block?utm_source=github&utm_medium=readme), [Appearance settings](https://cottoncandy.dev/system/appearance-block?utm_source=github&utm_medium=readme), [Workspace settings](https://cottoncandy.dev/system/workspace-general-block?utm_source=github&utm_medium=readme), [Top bar](https://cottoncandy.dev/system/top-bar-block?utm_source=github&utm_medium=readme), [Empty state](https://cottoncandy.dev/system/empty-view?utm_source=github&utm_medium=readme). The screen is [SettingsScreen.tsx](examples/SettingsScreen.tsx), with its [stylesheet](examples/screens.css).

### A list people search and sort

Type to narrow it, add a filter, sort by any column, tick rows and act on them together. On a phone the rows become a list.

<p><picture>
  <source media="(min-width: 600px) and (prefers-color-scheme: dark)" srcset="previews/page/customers-desk-night.webp">
  <source media="(prefers-color-scheme: dark)" srcset="previews/page/customers-phone-night.webp">
  <source media="(max-width: 599px)" srcset="previews/page/customers-phone-day.webp">
  <img src="previews/page/customers-desk-day.webp" width="1024" alt="A customers window with a search field, a filter that keeps people who spent over 400 pounds, and a table of seven customers with their shops, cities and totals. Two are ticked, and the bar above the table offers Write to them and Export.">
</picture></p>

```bash
npx shadcn@latest add https://cottoncandy.dev/r/data-table.json https://cottoncandy.dev/r/filter-bar.json https://cottoncandy.dev/r/search-field.json https://cottoncandy.dev/r/breadcrumb.json https://cottoncandy.dev/r/top-bar-block.json https://cottoncandy.dev/r/core-avatar.json https://cottoncandy.dev/r/core-chip.json
```

Brings [Data table](https://cottoncandy.dev/system/data-table?utm_source=github&utm_medium=readme), [Filter bar](https://cottoncandy.dev/system/filter-bar?utm_source=github&utm_medium=readme), [Search field](https://cottoncandy.dev/system/search-field?utm_source=github&utm_medium=readme), [Breadcrumb](https://cottoncandy.dev/system/breadcrumb?utm_source=github&utm_medium=readme), [Top bar](https://cottoncandy.dev/system/top-bar-block?utm_source=github&utm_medium=readme), [Avatar](https://cottoncandy.dev/system/avatar?utm_source=github&utm_medium=readme), [Chip](https://cottoncandy.dev/system/chip?utm_source=github&utm_medium=readme). The screen is [CustomersScreen.tsx](examples/CustomersScreen.tsx), with its [stylesheet](examples/screens.css).

### Signing in and first days

The code from the email, a password that says how strong it is, and a short list for day one.

<p><picture>
  <source media="(min-width: 600px) and (prefers-color-scheme: dark)" srcset="previews/page/first-days-desk-night.webp">
  <source media="(prefers-color-scheme: dark)" srcset="previews/page/first-days-phone-night.webp">
  <source media="(max-width: 599px)" srcset="previews/page/first-days-phone-day.webp">
  <img src="previews/page/first-days-desk-day.webp" width="1024" alt="Three cards. Check your email: a drawing of an open envelope over a six-digit code, half typed. About you: a photo, a password marked strong with three rules met, and a Save and go on button. Your first day: a checklist with two of eight ticked.">
</picture></p>

```bash
npx shadcn@latest add https://cottoncandy.dev/r/core-otp-field.json https://cottoncandy.dev/r/password-strength.json https://cottoncandy.dev/r/avatar-upload.json https://cottoncandy.dev/r/checklist.json https://cottoncandy.dev/r/core-card.json https://cottoncandy.dev/r/check-email-figure.json https://cottoncandy.dev/r/core-secret-field.json
```

Brings [Code input](https://cottoncandy.dev/system/otp-field?utm_source=github&utm_medium=readme), [Password strength](https://cottoncandy.dev/system/password-strength?utm_source=github&utm_medium=readme), [Avatar upload](https://cottoncandy.dev/system/avatar-upload?utm_source=github&utm_medium=readme), [Checklist](https://cottoncandy.dev/system/checklist?utm_source=github&utm_medium=readme), [Card](https://cottoncandy.dev/system/card?utm_source=github&utm_medium=readme), [Check your inbox](https://cottoncandy.dev/illustrations/account/check-email?utm_source=github&utm_medium=readme), [Secret input](https://cottoncandy.dev/system/secret-field?utm_source=github&utm_medium=readme). The screen is [FirstDays.tsx](examples/FirstDays.tsx), with its [stylesheet](examples/screens.css).

Need the next step, with whole conversations, runs you can follow and finished screens? Those, and larger apps, are in [Pro](#pro).

## Why use it

- **The awkward moments are built in.** The data table already has its empty, no match, loading and failed states. A button already knows how to look busy, done or refused.
- **It wears your theme.** Pieces read the colours and corners your shadcn theme already has, by day and by night.
- **It is ready for agents.** There are approvals, plans and task lists, and faces that show their state, for software that works beside people, not only for people.
- **There is nothing of ours to depend on.** The code sits in your repository. The only packages it adds are `lucide-react`, `@base-ui/react` and `motion`, and only where a piece needs one.

### Which piece for which job

| When you need to… | Use |
| --- | --- |
| Run an action | [Button](https://cottoncandy.dev/system/key?utm_source=github&utm_medium=readme), [Animated hold to confirm](https://cottoncandy.dev/components/hold-button?utm_source=github&utm_medium=readme), [Toolbar](https://cottoncandy.dev/system/toolbar?utm_source=github&utm_medium=readme) |
| Ask for a word, a code or a file | [Text field](https://cottoncandy.dev/system/field?utm_source=github&utm_medium=readme), [Code input](https://cottoncandy.dev/system/otp-field?utm_source=github&utm_medium=readme), [File upload](https://cottoncandy.dev/system/file-pick?utm_source=github&utm_medium=readme) |
| Ask for a number, a day or a time | [Number input](https://cottoncandy.dev/system/number-field?utm_source=github&utm_medium=readme), [Date picker](https://cottoncandy.dev/system/date-field?utm_source=github&utm_medium=readme), [Time picker](https://cottoncandy.dev/system/time-field?utm_source=github&utm_medium=readme), [Calendar](https://cottoncandy.dev/system/calendar?utm_source=github&utm_medium=readme) |
| Offer a choice | [Select](https://cottoncandy.dev/system/select?utm_source=github&utm_medium=readme), [Searchable select](https://cottoncandy.dev/system/combobox?utm_source=github&utm_medium=readme), [Radio group](https://cottoncandy.dev/system/radio-group?utm_source=github&utm_medium=readme), [Segmented control](https://cottoncandy.dev/system/segmented?utm_source=github&utm_medium=readme) |
| Show many things at once | [Data table](https://cottoncandy.dev/system/data-table?utm_source=github&utm_medium=readme), [Filter bar](https://cottoncandy.dev/system/filter-bar?utm_source=github&utm_medium=readme), [List](https://cottoncandy.dev/system/list?utm_source=github&utm_medium=readme) |
| Show money and logged time | [Money amount](https://cottoncandy.dev/system/money-amount?utm_source=github&utm_medium=readme), [Printable document](https://cottoncandy.dev/system/paper-page?utm_source=github&utm_medium=readme), [Time tracker](https://cottoncandy.dev/system/timer-control?utm_source=github&utm_medium=readme), [Time entry row](https://cottoncandy.dev/system/time-entry-row?utm_source=github&utm_medium=readme) |
| Say what just happened | [Toast notification](https://cottoncandy.dev/system/toast?utm_source=github&utm_medium=readme), [Banner](https://cottoncandy.dev/system/banner?utm_source=github&utm_medium=readme), [Undo toast](https://cottoncandy.dev/components/undo-toast?utm_source=github&utm_medium=readme) |
| Ask before going on | [Dialog](https://cottoncandy.dev/system/dialog?utm_source=github&utm_medium=readme), [Drawer](https://cottoncandy.dev/system/sheet?utm_source=github&utm_medium=readme), [Danger zone](https://cottoncandy.dev/system/danger-zone-block?utm_source=github&utm_medium=readme) |
| Show how far along something is | [Progress bar](https://cottoncandy.dev/system/progress?utm_source=github&utm_medium=readme), [Progress ring](https://cottoncandy.dev/components/mu-progress-ring?utm_source=github&utm_medium=readme), [Progress button](https://cottoncandy.dev/components/progress-button?utm_source=github&utm_medium=readme) |
| Fill an empty page | [Empty state](https://cottoncandy.dev/system/empty-view?utm_source=github&utm_medium=readme), [No results](https://cottoncandy.dev/illustrations/empty/no-results?utm_source=github&utm_medium=readme), [New chat](https://cottoncandy.dev/illustrations/agents/new-chat?utm_source=github&utm_medium=readme) |
| Move people round the app | [Sidebar](https://cottoncandy.dev/system/sidebar-block?utm_source=github&utm_medium=readme), [Top bar](https://cottoncandy.dev/system/top-bar-block?utm_source=github&utm_medium=readme), [Tab bar](https://cottoncandy.dev/system/tab-bar?utm_source=github&utm_medium=readme), [Tabs](https://cottoncandy.dev/system/tabs?utm_source=github&utm_medium=readme) |
| Show who, or which agent | [Avatar](https://cottoncandy.dev/system/avatar?utm_source=github&utm_medium=readme), [Chat list item](https://cottoncandy.dev/system/entity-row?utm_source=github&utm_medium=readme) |
| Let an agent ask first | [Approval card](https://cottoncandy.dev/system/approval-card?utm_source=github&utm_medium=readme), [Approvals inbox](https://cottoncandy.dev/system/approvals-block?utm_source=github&utm_medium=readme) |
| Show what an agent is doing | [Task list](https://cottoncandy.dev/system/tasks-block?utm_source=github&utm_medium=readme), [Agent plan](https://cottoncandy.dev/system/plan-list?utm_source=github&utm_medium=readme) |
| Give an agent a job | [Prompt composer](https://cottoncandy.dev/system/prompt-composer?utm_source=github&utm_medium=readme), [Voice composer](https://cottoncandy.dev/components/voice-composer?utm_source=github&utm_medium=readme) |

## Press these

A few pieces are made to be enjoyed. Each of these is the real one, filmed while a hand uses it.

<p>
<a href="https://cottoncandy.dev/components/daylight-switch?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/loops/daylight-switch-night.webp"><img src="previews/loops/daylight-switch-day.webp" width="412" height="300" alt="The day and night switch: a pointer presses it, the moon rolls away and the day comes up, then night returns"></picture></a>
<a href="https://cottoncandy.dev/components/hold-button?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/loops/hold-button-night.webp"><img src="previews/loops/hold-button-day.webp" width="412" height="300" alt="The hold button: a pointer holds it, light rises inside it, and it says Sent"></picture></a>
<a href="https://cottoncandy.dev/components/plasma-slider?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/loops/plasma-slider-night.webp"><img src="previews/loops/plasma-slider-day.webp" width="412" height="300" alt="The plasma slider: a pointer drags it from 80 percent down and back, and its light cools and warms"></picture></a>
<a href="https://cottoncandy.dev/components/undo-toast?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/loops/undo-toast-night.webp"><img src="previews/loops/undo-toast-day.webp" width="412" height="300" alt="The undo toast: a pointer presses Packed, an order folds away and a message drops out of the button. Undo brings the order back"></picture></a>
</p>

They respect a person's reduced motion setting, and any sound is off until you turn it on.

## Set up

**You need** React 19, Tailwind CSS 4, and [shadcn](https://ui.shadcn.com/docs/installation) in your project. We check every piece on Vite and the Next.js App Router. Other React apps should work if their bundler accepts CSS imports.

### Next.js

```bash
npx shadcn@latest init -t next -d -n my-app
cd my-app
npx shadcn@latest add https://cottoncandy.dev/r/core-key.json
npm run dev
```

Already have an app? Run `npx shadcn@latest init` inside it, then add pieces. They mark themselves `"use client"`, so a server page can import them. A page that hands a piece a function, such as `onClick`, needs `"use client"` at its own top.

### Vite

```bash
npx shadcn@latest init -t vite -d -n my-app
cd my-app
npx shadcn@latest add https://cottoncandy.dev/r/core-key.json
npm run dev
```

Pieces land under `src/components/mu` here. The import stays the same, since `@` points at `src`.

### Short names

Tell shadcn where our pieces live, once per project:

```bash
npx shadcn@latest registry add @cottoncandy=https://cottoncandy.dev/r/{name}.json
```

From then on, a name is enough:

```bash
npx shadcn@latest add @cottoncandy/data-table
```

### Copy and paste

No command line? Copy the piece's folder from [components/mu](components/mu) into your own `components/mu`. Its `requires` and `packages` in [catalog.json](catalog.json) list the parts and npm packages to bring with it.

## Use one

This card is whole and it runs. It uses four pieces:

```bash
npx shadcn@latest add https://cottoncandy.dev/r/core-card.json https://cottoncandy.dev/r/core-field.json https://cottoncandy.dev/r/core-key.json https://cottoncandy.dev/r/core-segmented.json
```

```tsx
"use client";

import { useState } from "react";
import { Card } from "@/components/mu/system/core/card/Card";
import { Field } from "@/components/mu/system/core/field/Field";
import { Key } from "@/components/mu/system/core/key/Key";
import { Segmented } from "@/components/mu/system/core/segmented/Segmented";

type Refund = { part: "all" | "some"; note: string };

type RefundCardProps = { onRefund: (refund: Refund) => Promise<void> };

export function RefundCard({ onRefund }: RefundCardProps) {
  const [part, setPart] = useState<Refund["part"]>("all");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [refused, setRefused] = useState(false);

  async function send() {
    setBusy(true);
    setRefused(false);
    try {
      await onRefund({ part, note });
    } catch {
      setRefused(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card className="grid w-full max-w-sm gap-4">
      <h2 className="text-base font-semibold">Refund order #2050</h2>
      <Segmented
        label="How much to refund"
        fill
        value={part}
        onValueChange={setPart}
        options={[
          { value: "all", children: "All of it" },
          { value: "some", children: "Some of it" },
        ]}
      />
      <Field
        label="Note to Levin Books"
        placeholder="Sorry about the bent corner"
        value={note}
        readOnly={busy}
        onChange={(e) => setNote(e.target.value)}
      />
      <Key
        intent="solid"
        size={40}
        className="w-full"
        busy={busy}
        busyLabel="Refunding"
        onClick={send}
      >
        Refund £86.50
      </Key>
      {refused && (
        <p role="alert" className="text-sm text-destructive">
          The refund didn't go through. Try again when you're ready.
        </p>
      )}
    </Card>
  );
}
```

Give it something to do:

```tsx
<RefundCard onRefund={async ({ part, note }) => { await api.refund("2050", part, note); }} />
```

Every piece has a page with its props, its keys and what a screen reader hears. Swap the name in the address: [cottoncandy.dev/md/data-table.md](https://cottoncandy.dev/md/data-table.md).

## Make it yours

Here is that card in shadcn's own theme, then with one colour and the corners changed.

<p><picture>
  <source media="(min-width: 600px) and (prefers-color-scheme: dark)" srcset="previews/page/theme-desk-night.webp">
  <source media="(prefers-color-scheme: dark)" srcset="previews/page/theme-phone-night.webp">
  <source media="(max-width: 599px)" srcset="previews/page/theme-phone-day.webp">
  <img src="previews/page/theme-desk-day.webp" width="1024" alt="The same refund card twice. The first has a black button and small corners. In the second the button is deep green and every corner is rounder.">
</picture></p>

```css
:root {
  --primary: oklch(0.45 0.09 165);
  --radius: 1.25rem;
}
.dark {
  --primary: oklch(0.8 0.13 165);
}
```

There is no second theme to learn. The app pieces read the names your shadcn theme already uses:

| To change | Set in your CSS |
| --- | --- |
| The main button | `--primary` and `--primary-foreground` |
| Every corner | `--radius` |
| Pages, cards and menus | `--background`, `--card` and `--popover` |
| Words | `--foreground` and `--muted-foreground` |
| Lines and the focus ring | `--border` and `--ring` |
| Failed, done and needs you | `--destructive`, `--success` and `--warning` |

| To switch | Put on `<html>`, or on any part of a page |
| --- | --- |
| Our own colours in place of yours | `data-mu-surface="ours"` |
| The look in the pictures above | `data-mu-look="modern"` |
| Your `--chart-1` to `--chart-5` in the charts | `data-mu-charts="host"` |
| Tighter rows | `data-mu-density="compact"` |

**Dark mode.** Put `class="dark"` on `<html>`, as next-themes does, and every piece follows. The [theme switch](https://cottoncandy.dev/system/theme-switch?utm_source=github&utm_medium=readme) is a ready control for it.

**Motion.** Pieces go still for anyone whose device asks for less motion. If your app has a setting of its own, put `data-mu-motion="reduce"` on `<html>` and the app pieces follow that too.

## What we hold every piece to

Pieces are tried in a real browser before they ship. Here is what that covers, and what it doesn't.

| | What is checked |
| --- | --- |
| **Keyboard** | Everything you can press can be reached and worked from the keyboard, with a focus ring you can see. |
| **Screen readers** | Names, roles and states are checked by a tool.<br>*We don't yet sit with a screen reader for every piece.* |
| **Contrast** | Words meet WCAG AA by day and by night, in our colours.<br>*Your own theme decides its own.* |
| **Reduced motion** | A piece lands in the same place without the movement. |
| **Sizes** | Drawn from 320 pixels wide up to a desktop, in Chromium and WebKit.<br>*Firefox isn't part of the run.* |
| **Installing** | Each piece is added alone to a new app, type checked and built.<br>*React 18 isn't supported.* |
| **Languages** | 97 pieces carry their own words in Japanese and Simplified Chinese as well as English.<br>*For the others you pass your own words.* |

## Every piece

156 pieces, last updated 31 December 2026. Select a name to try it. Prefer pictures? They are all in the [catalogue](CATALOG.md).

[Apps](#apps) &ensp; [Working with agents](#working-with-agents) &ensp; [Blocks](#blocks) &ensp; [Buttons and actions](#buttons-and-actions) &ensp; [Inputs](#inputs) &ensp; [Choosing](#choosing) &ensp; [Getting around](#getting-around) &ensp; [Menus and overlays](#menus-and-overlays) &ensp; [Tables and lists](#tables-and-lists) &ensp; [Charts and progress](#charts-and-progress) &ensp; [Money and time](#money-and-time) &ensp; [Status and messages](#status-and-messages) &ensp; [People and agents](#people-and-agents) &ensp; [Layout](#layout) &ensp; [Playful](#playful) &ensp; [Illustrations](#illustrations)

### Apps

- **[Agent tasks](https://cottoncandy.dev/system/agent-tasks-app?utm_source=github&utm_medium=readme)** &ensp;One list for you and your agents: what needs your yes, what is running, and a box to give the next job<br>`npx shadcn@latest add https://cottoncandy.dev/r/agent-tasks-app.json`

### Working with agents

- **[Approval card](https://cottoncandy.dev/system/approval-card?utm_source=github&utm_medium=readme)** &ensp;An agent asks before it does something, with the facts to check and the keys to answer<br>`npx shadcn@latest add https://cottoncandy.dev/r/mu-approval-card.json`
- **[Approvals inbox](https://cottoncandy.dev/system/approvals-block?utm_source=github&utm_medium=readme)** &ensp;Everything that waits for your yes, answered from the list, one by one or several together<br>`npx shadcn@latest add https://cottoncandy.dev/r/approvals-block.json`
- **[Task list](https://cottoncandy.dev/system/tasks-block?utm_source=github&utm_medium=readme)** &ensp;What each agent is working on, what waits and what is finished<br>`npx shadcn@latest add https://cottoncandy.dev/r/tasks-block.json`
- **[Agent plan](https://cottoncandy.dev/system/plan-list?utm_source=github&utm_medium=readme)** &ensp;An agent's plan as a checklist that ticks itself off, one line for each step<br>`npx shadcn@latest add https://cottoncandy.dev/r/mu-plan-list.json`
- **[Prompt composer](https://cottoncandy.dev/system/prompt-composer?utm_source=github&utm_medium=readme)** &ensp;A message box with files on top, actions under /, and one key that sends or stops<br>`npx shadcn@latest add https://cottoncandy.dev/r/mu-prompt-composer.json`
- **[Attachment chip](https://cottoncandy.dev/system/attachment-chip?utm_source=github&utm_medium=readme)** &ensp;A file in a message: its name, its size, and a line while it goes up<br>`npx shadcn@latest add https://cottoncandy.dev/r/attachment-chip.json`
- **[Message queue toggle](https://cottoncandy.dev/system/queue-switch?utm_source=github&utm_medium=readme)** &ensp;While an agent works: send your message now, or after this step<br>`npx shadcn@latest add https://cottoncandy.dev/r/queue-switch.json`

### Blocks

- **[Settings layout](https://cottoncandy.dev/system/settings-layout-block?utm_source=github&utm_medium=readme)** &ensp;A whole settings area: a list you can search, and the page beside it<br>`npx shadcn@latest add https://cottoncandy.dev/r/settings-layout-block.json`
- **[Profile settings](https://cottoncandy.dev/system/profile-block?utm_source=github&utm_medium=readme)** &ensp;Photo, name, email, time zone and language, saved together<br>`npx shadcn@latest add https://cottoncandy.dev/r/profile-block.json`
- **[Appearance settings](https://cottoncandy.dev/system/appearance-block?utm_source=github&utm_medium=readme)** &ensp;Light, motion and sound settings, each saved as it changes<br>`npx shadcn@latest add https://cottoncandy.dev/r/appearance-block.json`
- **[Workspace settings](https://cottoncandy.dev/system/workspace-general-block?utm_source=github&utm_medium=readme)** &ensp;A workspace's name, address, defaults and where its data lives<br>`npx shadcn@latest add https://cottoncandy.dev/r/workspace-general-block.json`
- **[Danger zone](https://cottoncandy.dev/system/danger-zone-block?utm_source=github&utm_medium=readme)** &ensp;Hand over a workspace or delete it, with the name typed first<br>`npx shadcn@latest add https://cottoncandy.dev/r/danger-zone-block.json`
- **[Top bar](https://cottoncandy.dev/system/top-bar-block?utm_source=github&utm_medium=readme)** &ensp;The bar across the top of an app<br>`npx shadcn@latest add https://cottoncandy.dev/r/top-bar-block.json`
- **[Sidebar](https://cottoncandy.dev/system/sidebar-block?utm_source=github&utm_medium=readme)** &ensp;Chats in a sidebar, grouped and searchable<br>`npx shadcn@latest add https://cottoncandy.dev/r/sidebar-block.json`
- **[Icon sidebar](https://cottoncandy.dev/system/nav-rail-block?utm_source=github&utm_medium=readme)** &ensp;A slim sidebar of icons<br>`npx shadcn@latest add https://cottoncandy.dev/r/nav-rail-block.json`
- **[App frame](https://cottoncandy.dev/system/app-frame-block?utm_source=github&utm_medium=readme)** &ensp;The frame of an app: a top row, places down the side, the work on one card, and a tab bar on a phone<br>`npx shadcn@latest add https://cottoncandy.dev/r/app-frame-block.json`

### Buttons and actions

- **[Button](https://cottoncandy.dev/system/key?utm_source=github&utm_medium=readme)** &ensp;A button that runs one action<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-key.json`
- **[Copy button](https://cottoncandy.dev/system/copy-key?utm_source=github&utm_medium=readme)** &ensp;Copies a code, a link or a command, and says so<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-copy-key.json`
- **[Link](https://cottoncandy.dev/system/link?utm_source=github&utm_medium=readme)** &ensp;A link in a sentence or on its own, inside the app or out to another site<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-link.json`
- **[Toolbar](https://cottoncandy.dev/system/toolbar?utm_source=github&utm_medium=readme)** &ensp;A row of buttons for related actions<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-toolbar.json`
- **[Save bar](https://cottoncandy.dev/system/save-bar?utm_source=github&utm_medium=readme)** &ensp;Shows unsaved changes, with Save and Discard<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-save-bar.json`
- **[Theme switch](https://cottoncandy.dev/system/theme-switch?utm_source=github&utm_medium=readme)** &ensp;Light, dark or the device's own, as a button or a switch<br>`npx shadcn@latest add https://cottoncandy.dev/r/theme-switch.json`
- **[Keyboard key](https://cottoncandy.dev/system/keycap?utm_source=github&utm_medium=readme)** &ensp;A key's name in a hint or a menu, like ⌘ K or Esc<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-keycap.json`

### Inputs

- **[Text field](https://cottoncandy.dev/system/field?utm_source=github&utm_medium=readme)** &ensp;One line of text, like a name<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-field.json`
- **[Text area](https://cottoncandy.dev/system/textarea?utm_source=github&utm_medium=readme)** &ensp;Several lines of text that grow as you type<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-textarea.json`
- **[Number input](https://cottoncandy.dev/system/number-field?utm_source=github&utm_medium=readme)** &ensp;A figure you type or step up and down, held inside its limits<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-number-field.json`
- **[Date picker](https://cottoncandy.dev/system/date-field?utm_source=github&utm_medium=readme)** &ensp;A day, typed in plain words or picked from a calendar<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-date-field.json`
- **[Date range picker](https://cottoncandy.dev/system/date-range-field?utm_source=github&utm_medium=readme)** &ensp;A start and an end, typed in plain words or picked from a calendar<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-date-range-field.json`
- **[Time picker](https://cottoncandy.dev/system/time-field?utm_source=github&utm_medium=readme)** &ensp;A time of day, typed loosely or picked from a list<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-time-field.json`
- **[Secret input](https://cottoncandy.dev/system/secret-field?utm_source=github&utm_medium=readme)** &ensp;A password or API key, hidden until you choose to show it<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-secret-field.json`
- **[Password strength](https://cottoncandy.dev/system/password-strength?utm_source=github&utm_medium=readme)** &ensp;Shows how strong a new password is as you type<br>`npx shadcn@latest add https://cottoncandy.dev/r/password-strength.json`
- **[Code input](https://cottoncandy.dev/system/otp-field?utm_source=github&utm_medium=readme)** &ensp;A one-time sign-in code, typed or pasted<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-otp-field.json`
- **[Tag input](https://cottoncandy.dev/system/tag-field?utm_source=github&utm_medium=readme)** &ensp;Type words and keep each one as a tag<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-tag-field.json`
- **[Search field](https://cottoncandy.dev/system/search-field?utm_source=github&utm_medium=readme)** &ensp;Search a page or a list, with a shortcut key and a clear button<br>`npx shadcn@latest add https://cottoncandy.dev/r/search-field.json`
- **[Editable title](https://cottoncandy.dev/system/title-field?utm_source=github&utm_medium=readme)** &ensp;A title you rename where it stands, kept as you leave it<br>`npx shadcn@latest add https://cottoncandy.dev/r/title-field.json`
- **[File upload](https://cottoncandy.dev/system/file-pick?utm_source=github&utm_medium=readme)** &ensp;Drop a file in or choose one, with its type and size checked<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-file-pick.json`
- **[Avatar upload](https://cottoncandy.dev/system/avatar-upload?utm_source=github&utm_medium=readme)** &ensp;Pick or drop a photo, crop it and see it upload<br>`npx shadcn@latest add https://cottoncandy.dev/r/avatar-upload.json`

### Choosing

- **[Select](https://cottoncandy.dev/system/select?utm_source=github&utm_medium=readme)** &ensp;Pick one option from a short list<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-select.json`
- **[Searchable select](https://cottoncandy.dev/system/combobox?utm_source=github&utm_medium=readme)** &ensp;Find one of many by typing, then pick it from the list<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-combobox.json`
- **[Checkbox](https://cottoncandy.dev/system/checkbox?utm_source=github&utm_medium=readme)** &ensp;Turn one option on or off in a form<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-checkbox.json`
- **[Radio group](https://cottoncandy.dev/system/radio-group?utm_source=github&utm_medium=readme)** &ensp;Pick one option from a short visible list<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-radio-group.json`
- **[Radio columns](https://cottoncandy.dev/system/radio-columns?utm_source=github&utm_medium=readme)** &ensp;One choice laid out in columns, such as the free times of a week, a column a day<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-radio-columns.json`
- **[Calendar](https://cottoncandy.dev/system/calendar?utm_source=github&utm_medium=readme)** &ensp;A month to pick a day from, or a start and an end<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-calendar.json`
- **[Radio cards](https://cottoncandy.dev/system/choice-row?utm_source=github&utm_medium=readme)** &ensp;Pick one of a few options, each a card with a picture<br>`npx shadcn@latest add https://cottoncandy.dev/r/choice-row.json`
- **[Switch](https://cottoncandy.dev/system/switch?utm_source=github&utm_medium=readme)** &ensp;Turns a setting on or off straight away<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-switch.json`
- **[Segmented control](https://cottoncandy.dev/system/segmented?utm_source=github&utm_medium=readme)** &ensp;Switch between a few views of the same thing<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-segmented.json`
- **[Slider](https://cottoncandy.dev/system/slider?utm_source=github&utm_medium=readme)** &ensp;Drag to set a value, or a range with two handles<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-slider.json`
- **[2D slider](https://cottoncandy.dev/system/plane?utm_source=github&utm_medium=readme)** &ensp;Two numbers set at once by dragging one point across a field, or with the arrow keys<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-plane.json`
- **[Grip](https://cottoncandy.dev/system/grip?utm_source=github&utm_medium=readme)** &ensp;A handle that moves a figure by hand: the line between two shares, or a limit across a chart<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-grip.json`

### Getting around

- **[Tabs](https://cottoncandy.dev/system/tabs?utm_source=github&utm_medium=readme)** &ensp;Switch between sections of one page<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-tabs.json`
- **[Breadcrumb](https://cottoncandy.dev/system/breadcrumb?utm_source=github&utm_medium=readme)** &ensp;Shows where a page sits and the way back up<br>`npx shadcn@latest add https://cottoncandy.dev/r/breadcrumb.json`
- **[Table of contents](https://cottoncandy.dev/system/contents-list?utm_source=github&utm_medium=readme)** &ensp;A long page's headings, each with how long is left to read<br>`npx shadcn@latest add https://cottoncandy.dev/r/contents-list.json`
- **[Navigation item](https://cottoncandy.dev/system/nav-item?utm_source=github&utm_medium=readme)** &ensp;One link in a sidebar, with an icon and a count<br>`npx shadcn@latest add https://cottoncandy.dev/r/nav-item.json`
- **[Tab bar](https://cottoncandy.dev/system/tab-bar?utm_source=github&utm_medium=readme)** &ensp;A phone app's main sections, along the bottom<br>`npx shadcn@latest add https://cottoncandy.dev/r/tab-bar.json`
- **[User menu](https://cottoncandy.dev/system/user-menu?utm_source=github&utm_medium=readme)** &ensp;Account, theme, settings and sign out in one menu<br>`npx shadcn@latest add https://cottoncandy.dev/r/user-menu.json`
- **[Workspace switcher](https://cottoncandy.dev/system/workspace-switcher?utm_source=github&utm_medium=readme)** &ensp;Which workspace you are in, and the way to another<br>`npx shadcn@latest add https://cottoncandy.dev/r/workspace-switcher.json`

### Menus and overlays

- **[Dropdown menu](https://cottoncandy.dev/system/menu?utm_source=github&utm_medium=readme)** &ensp;A list of actions that opens from a button<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-menu.json`
- **[Right-click menu](https://cottoncandy.dev/system/context-menu?utm_source=github&utm_medium=readme)** &ensp;The actions for the thing under the pointer, on a right-click<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-context-menu.json`
- **[Dialog](https://cottoncandy.dev/system/dialog?utm_source=github&utm_medium=readme)** &ensp;Asks for one answer over the page<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-dialog.json`
- **[Drawer](https://cottoncandy.dev/system/sheet?utm_source=github&utm_medium=readme)** &ensp;A panel that slides in from the edge of the page<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-sheet.json`
- **[Popover](https://cottoncandy.dev/system/popover?utm_source=github&utm_medium=readme)** &ensp;Extra content that opens beside a control<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-popover.json`
- **[Tooltip](https://cottoncandy.dev/system/tooltip?utm_source=github&utm_medium=readme)** &ensp;A short name or shortcut beside a control<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-tooltip.json`
- **[Toast notification](https://cottoncandy.dev/system/toast?utm_source=github&utm_medium=readme)** &ensp;A short message in the corner that leaves by itself<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-toast.json`
- **[Keyboard shortcuts](https://cottoncandy.dev/system/shortcut-sheet?utm_source=github&utm_medium=readme)** &ensp;Every keyboard shortcut in one place, with a search<br>`npx shadcn@latest add https://cottoncandy.dev/r/shortcut-sheet.json`

### Tables and lists

- **[Data table](https://cottoncandy.dev/system/data-table?utm_source=github&utm_medium=readme)** &ensp;Rows you sort, pick, reorder and act on, with empty, loading and failed states<br>`npx shadcn@latest add https://cottoncandy.dev/r/data-table.json`
- **[Filter bar](https://cottoncandy.dev/system/filter-bar?utm_source=github&utm_medium=readme)** &ensp;The filters on a table, each one a click to change<br>`npx shadcn@latest add https://cottoncandy.dev/r/filter-bar.json`
- **[Table](https://cottoncandy.dev/system/table-parts?utm_source=github&utm_medium=readme)** &ensp;The header, rows and cells to build a table from<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-table-parts.json`
- **[List](https://cottoncandy.dev/system/list?utm_source=github&utm_medium=readme)** &ensp;A list you move through with the arrow keys<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-list.json`
- **[Tree view](https://cottoncandy.dev/system/tree?utm_source=github&utm_medium=readme)** &ensp;Folders and files you open, pick and move through with the keyboard<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-tree.json`
- **[List row](https://cottoncandy.dev/system/row?utm_source=github&utm_medium=readme)** &ensp;An icon, a title, a detail and an action in one row<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-row.json`
- **[Checklist](https://cottoncandy.dev/system/checklist?utm_source=github&utm_medium=readme)** &ensp;Things to do, ticked, added and put in order<br>`npx shadcn@latest add https://cottoncandy.dev/r/checklist.json`
- **[Settings row](https://cottoncandy.dev/system/settings-row?utm_source=github&utm_medium=readme)** &ensp;One setting, with its name, a line about it and its control<br>`npx shadcn@latest add https://cottoncandy.dev/r/settings-row.json`
- **[Filter rule](https://cottoncandy.dev/system/rule-row?utm_source=github&utm_medium=readme)** &ensp;One filter: a field, a condition and a value<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-rule-row.json`
- **[Column menu](https://cottoncandy.dev/system/column-tools?utm_source=github&utm_medium=readme)** &ensp;Sort, pin or hide a table column<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-column-tools.json`
- **[Column resizer](https://cottoncandy.dev/system/column-grip?utm_source=github&utm_medium=readme)** &ensp;Drag the edge of a table column to resize it<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-column-grip.json`
- **[Drag handle](https://cottoncandy.dev/system/list-grip?utm_source=github&utm_medium=readme)** &ensp;Drag rows into a new order, or move them with the keyboard<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-list-grip.json`
- **[Section header](https://cottoncandy.dev/system/section-head?utm_source=github&utm_medium=readme)** &ensp;A heading over a group of rows, with a count and a fold<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-section-head.json`
- **[Virtual rows](https://cottoncandy.dev/system/row-window?utm_source=github&utm_medium=readme)** &ensp;Draws only the rows in view, so long lists stay fast<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-row-window.json`
- **[Tab menu](https://cottoncandy.dev/system/tab-menu?utm_source=github&utm_medium=readme)** &ensp;The menu of a saved view's tab, with a new name typed in place<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-tab-menu.json`
- **[Board column header](https://cottoncandy.dev/system/column-head?utm_source=github&utm_medium=readme)** &ensp;The keys at the top of a board's column: its menu, a grip to carry it by, and one that folds it<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-column-head.json`
- **[Cell navigation](https://cottoncandy.dev/system/cells?utm_source=github&utm_medium=readme)** &ensp;Turns a table into a sheet: arrow keys, typing, copy and paste, and undo<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-cells.json`

### Charts and progress

- **[Line chart](https://cottoncandy.dev/components/mu-line-chart?utm_source=github&utm_medium=readme)** &ensp;How numbers move over time, one line for each<br>`npx shadcn@latest add https://cottoncandy.dev/r/mu-line-chart.json`
- **[Area chart](https://cottoncandy.dev/components/mu-area-chart?utm_source=github&utm_medium=readme)** &ensp;How a total is made up over time, one band for each part<br>`npx shadcn@latest add https://cottoncandy.dev/r/mu-area-chart.json`
- **[Grouped bar chart](https://cottoncandy.dev/components/mu-grouped-bars?utm_source=github&utm_medium=readme)** &ensp;Compares a few things side by side in each period<br>`npx shadcn@latest add https://cottoncandy.dev/r/mu-grouped-bars.json`
- **[Progress ring](https://cottoncandy.dev/components/mu-progress-ring?utm_source=github&utm_medium=readme)** &ensp;How much of a limit is used, as a ring with its figures<br>`npx shadcn@latest add https://cottoncandy.dev/r/mu-progress-ring.json`
- **[Insight card](https://cottoncandy.dev/system/insight-card?utm_source=github&utm_medium=readme)** &ensp;One thing to know, in a sentence, with a small chart or one big number under it<br>`npx shadcn@latest add https://cottoncandy.dev/r/insight-card.json`
- **[Segmented progress bar](https://cottoncandy.dev/system/tick-bar?utm_source=github&utm_medium=readme)** &ensp;Progress toward a target, in small ticks<br>`npx shadcn@latest add https://cottoncandy.dev/r/tick-bar.json`
- **[Progress bar](https://cottoncandy.dev/system/progress?utm_source=github&utm_medium=readme)** &ensp;Shows how far a task has come<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-progress.json`

### Money and time

- **[Money amount](https://cottoncandy.dev/system/money-amount?utm_source=github&utm_medium=readme)** &ensp;One amount in any currency, in or out, pending or left out<br>`npx shadcn@latest add https://cottoncandy.dev/r/money-amount.json`
- **[Printable document](https://cottoncandy.dev/system/paper-page?utm_source=github&utm_medium=readme)** &ensp;An invoice, statement, receipt or contract, as it prints, and written on the page<br>`npx shadcn@latest add https://cottoncandy.dev/r/paper-page.json`
- **[Timer](https://cottoncandy.dev/system/timer?utm_source=github&utm_medium=readme)** &ensp;A clock you start, pause and stop, right even after the computer has slept<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-timer.json`
- **[Time tracker](https://cottoncandy.dev/system/timer-control?utm_source=github&utm_medium=readme)** &ensp;Start, pause and stop the time on a project<br>`npx shadcn@latest add https://cottoncandy.dev/r/timer-control.json`
- **[Time entry row](https://cottoncandy.dev/system/time-entry-row?utm_source=github&utm_medium=readme)** &ensp;One stretch of logged work: what, when and how long, changed in place<br>`npx shadcn@latest add https://cottoncandy.dev/r/time-entry-row.json`
- **[Segmented timeline](https://cottoncandy.dev/system/span-bar?utm_source=github&utm_medium=readme)** &ensp;A thin line cut into named parts, each as long as its share<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-span-bar.json`

### Status and messages

- **[Banner](https://cottoncandy.dev/system/banner?utm_source=github&utm_medium=readme)** &ensp;A notice across the page that people should see first<br>`npx shadcn@latest add https://cottoncandy.dev/r/banner.json`
- **[Empty state](https://cottoncandy.dev/system/empty-view?utm_source=github&utm_medium=readme)** &ensp;What to show when there is nothing yet, with the way to start<br>`npx shadcn@latest add https://cottoncandy.dev/r/empty-view.json`
- **[Badge](https://cottoncandy.dev/system/badge?utm_source=github&utm_medium=readme)** &ensp;A small count or status on something<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-badge.json`
- **[Chip](https://cottoncandy.dev/system/chip?utm_source=github&utm_medium=readme)** &ensp;A short label for a status or tag<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-chip.json`
- **[Chip group](https://cottoncandy.dev/system/chip-row?utm_source=github&utm_medium=readme)** &ensp;A row of chosen values that wraps, folds and clears<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-chip-row.json`
- **[Status icon](https://cottoncandy.dev/system/marks?utm_source=github&utm_medium=readme)** &ensp;Done, failed, waiting, running and more, as small icons<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-marks.json`
- **[Loading skeleton](https://cottoncandy.dev/system/skeleton?utm_source=github&utm_medium=readme)** &ensp;A placeholder in the shape of what is loading<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-skeleton.json`
- **[Typing indicator](https://cottoncandy.dev/system/working-dots?utm_source=github&utm_medium=readme)** &ensp;Three dots while someone, or an agent, is typing<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-working-dots.json`
- **[QR code](https://cottoncandy.dev/system/qr-code?utm_source=github&utm_medium=readme)** &ensp;A code to scan with a phone, with your logo in the middle<br>`npx shadcn@latest add https://cottoncandy.dev/r/qr-code.json`

### People and agents

- **[Avatar](https://cottoncandy.dev/system/avatar?utm_source=github&utm_medium=readme)** &ensp;A person's or agent's picture or initial<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-avatar.json`
- **[Chat list item](https://cottoncandy.dev/system/entity-row?utm_source=github&utm_medium=readme)** &ensp;One chat in the list, with its agent and state<br>`npx shadcn@latest add https://cottoncandy.dev/r/entity-row.json`

### Layout

- **[Card](https://cottoncandy.dev/system/card?utm_source=github&utm_medium=readme)** &ensp;A box that groups one item's details and actions<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-card.json`
- **[Card header](https://cottoncandy.dev/system/card-header?utm_source=github&utm_medium=readme)** &ensp;A card's icon, title and detail in one row<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-card-header.json`
- **[Card footer](https://cottoncandy.dev/system/card-footer?utm_source=github&utm_medium=readme)** &ensp;A card's note and buttons in one row<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-card-footer.json`
- **[Link preview](https://cottoncandy.dev/system/link-card?utm_source=github&utm_medium=readme)** &ensp;A pasted link with its title and picture, in a line, a row or a card<br>`npx shadcn@latest add https://cottoncandy.dev/r/link-card.json`
- **[Inset card](https://cottoncandy.dev/system/well?utm_source=github&utm_medium=readme)** &ensp;A sunken area in a card for code, arguments or a list<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-well.json`
- **[Icon tile](https://cottoncandy.dev/system/plate?utm_source=github&utm_medium=readme)** &ensp;An icon on its own small tile, at the start of a row or a header<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-plate.json`
- **[Icon](https://cottoncandy.dev/system/icon?utm_source=github&utm_medium=readme)** &ensp;Line icons in four sizes that match the text beside them<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-icon.json`
- **[Accordion](https://cottoncandy.dev/system/disclosure?utm_source=github&utm_medium=readme)** &ensp;A section that folds shut and opens in place<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-disclosure.json`
- **[Resizable panels](https://cottoncandy.dev/system/resizable-split?utm_source=github&utm_medium=readme)** &ensp;Two panels with a divider you drag<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-resizable-split.json`
- **[Scroll area](https://cottoncandy.dev/system/scroll-area?utm_source=github&utm_medium=readme)** &ensp;A scrolling area with a slim bar that shows when you need it<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-scroll-area.json`
- **[Divider](https://cottoncandy.dev/system/separator?utm_source=github&utm_medium=readme)** &ensp;A thin line between groups<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-separator.json`
- **[Expand transition](https://cottoncandy.dev/system/grow-row?utm_source=github&utm_medium=readme)** &ensp;Content that opens and closes smoothly to its own height<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-grow-row.json`
- **[Slot switcher](https://cottoncandy.dev/system/swap-slot?utm_source=github&utm_medium=readme)** &ensp;Swaps one thing for another in the same place without moving the page<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-swap-slot.json`
- **[Skip link](https://cottoncandy.dev/system/skip-link?utm_source=github&utm_medium=readme)** &ensp;Lets keyboard users jump straight to the main content<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-skip-link.json`
- **[Live announcer](https://cottoncandy.dev/system/announcer?utm_source=github&utm_medium=readme)** &ensp;Reads changes out to people using a screen reader<br>`npx shadcn@latest add https://cottoncandy.dev/r/core-announcer.json`

### Playful

- **[Day and night switch](https://cottoncandy.dev/components/daylight-switch?utm_source=github&utm_medium=readme)** &ensp;A light and dark switch: slide the moon away and the day comes up<br>`npx shadcn@latest add https://cottoncandy.dev/r/daylight-switch.json`
- **[Animated hold to confirm](https://cottoncandy.dev/components/hold-button?utm_source=github&utm_medium=readme)** &ensp;Press and hold to confirm; let go early and nothing happens<br>`npx shadcn@latest add https://cottoncandy.dev/r/hold-button.json`
- **[Plasma slider](https://cottoncandy.dev/components/plasma-slider?utm_source=github&utm_medium=readme)** &ensp;A slider whose light warms and cools with its value<br>`npx shadcn@latest add https://cottoncandy.dev/r/plasma-slider.json`
- **[Metronome](https://cottoncandy.dev/components/metronome?utm_source=github&utm_medium=readme)** &ensp;Keeps time from 40 to 208 beats a minute, with a light on every beat<br>`npx shadcn@latest add https://cottoncandy.dev/r/metronome.json`
- **[Progress button](https://cottoncandy.dev/components/progress-button?utm_source=github&utm_medium=readme)** &ensp;A button that fills as its job gets done<br>`npx shadcn@latest add https://cottoncandy.dev/r/progress-button.json`
- **[Animated submit button](https://cottoncandy.dev/components/court-button?utm_source=github&utm_medium=readme)** &ensp;A send button that shoots a hoop while it waits<br>`npx shadcn@latest add https://cottoncandy.dev/r/court-button.json`
- **[Animated code input](https://cottoncandy.dev/components/code-input?utm_source=github&utm_medium=readme)** &ensp;A one-time code in beads that merge when it is right and shake when it is wrong<br>`npx shadcn@latest add https://cottoncandy.dev/r/code-input.json`
- **[Filter chips](https://cottoncandy.dev/components/filter-chips?utm_source=github&utm_medium=readme)** &ensp;Filters that split off as chips while the result count rolls<br>`npx shadcn@latest add https://cottoncandy.dev/r/filter-chips.json`
- **[Undo toast](https://cottoncandy.dev/components/undo-toast?utm_source=github&utm_medium=readme)** &ensp;A message that comes out of the button you pressed, with Undo<br>`npx shadcn@latest add https://cottoncandy.dev/r/undo-toast.json`
- **[File drop button](https://cottoncandy.dev/components/drop-pill?utm_source=github&utm_medium=readme)** &ensp;A small drop zone that swallows a file and shows it uploading<br>`npx shadcn@latest add https://cottoncandy.dev/r/drop-pill.json`
- **[Drag to attach](https://cottoncandy.dev/components/composer-attach?utm_source=github&utm_medium=readme)** &ensp;Drag a photo onto a message box and watch it dock<br>`npx shadcn@latest add https://cottoncandy.dev/r/composer-attach.json`
- **[Voice composer](https://cottoncandy.dev/components/voice-composer?utm_source=github&utm_medium=readme)** &ensp;A message box you can talk into; your voice draws the line<br>`npx shadcn@latest add https://cottoncandy.dev/r/voice-composer.json`
- **[Voice message recorder](https://cottoncandy.dev/components/record-button?utm_source=github&utm_medium=readme)** &ensp;Press the mic and it opens into a recorder that follows your voice<br>`npx shadcn@latest add https://cottoncandy.dev/r/record-button.json`
- **[Message reactions](https://cottoncandy.dev/components/react-bubble?utm_source=github&utm_medium=readme)** &ensp;Press and hold a message to react to it<br>`npx shadcn@latest add https://cottoncandy.dev/r/react-bubble.json`
- **[Read receipts](https://cottoncandy.dev/components/read-receipts?utm_source=github&utm_medium=readme)** &ensp;Sent, delivered, then the faces of the people who read it<br>`npx shadcn@latest add https://cottoncandy.dev/r/read-receipts.json`
- **[Swipe to reply](https://cottoncandy.dev/components/swipe-reply?utm_source=github&utm_medium=readme)** &ensp;Drag a message aside to reply to it<br>`npx shadcn@latest add https://cottoncandy.dev/r/swipe-reply.json`
- **[Split-flap counter](https://cottoncandy.dev/components/flap-counter?utm_source=github&utm_medium=readme)** &ensp;A split-flap counter for a number worth celebrating<br>`npx shadcn@latest add https://cottoncandy.dev/r/flap-counter.json`
- **[Random name picker](https://cottoncandy.dev/components/flap-picker?utm_source=github&utm_medium=readme)** &ensp;Photo flaps that spin through a team and land on someone<br>`npx shadcn@latest add https://cottoncandy.dev/r/flap-picker.json`
- **[People deck](https://cottoncandy.dev/components/people-deck?utm_source=github&utm_medium=readme)** &ensp;Portrait cards you swipe through, one at a time<br>`npx shadcn@latest add https://cottoncandy.dev/r/people-deck.json`
- **[New member counter](https://cottoncandy.dev/components/join-pile?utm_source=github&utm_medium=readme)** &ensp;New members land on a pile of instant photos<br>`npx shadcn@latest add https://cottoncandy.dev/r/join-pile.json`
- **[Nearby devices loader](https://cottoncandy.dev/components/discovery-field?utm_source=github&utm_medium=readme)** &ensp;A field of dots that gathers into the people and devices nearby<br>`npx shadcn@latest add https://cottoncandy.dev/r/discovery-field.json`
- **[Usage meter](https://cottoncandy.dev/components/segment-meter?utm_source=github&utm_medium=readme)** &ensp;Units counted out as small lamps that warm up one by one<br>`npx shadcn@latest add https://cottoncandy.dev/r/segment-meter.json`
- **[Dot grid loader](https://cottoncandy.dev/components/ripple-grid?utm_source=github&utm_medium=readme)** &ensp;A loader: a field of small marks that breathes outward<br>`npx shadcn@latest add https://cottoncandy.dev/r/ripple-grid.json`

### Illustrations

- **[No results](https://cottoncandy.dev/illustrations/empty/no-results?utm_source=github&utm_medium=readme)** &ensp;Empty rows under a magnifying glass, for a search with no match<br>`npx shadcn@latest add https://cottoncandy.dev/r/no-results-figure.json`
- **[All caught up](https://cottoncandy.dev/illustrations/wins/all-caught-up?utm_source=github&utm_medium=readme)** &ensp;Read notifications in a neat pile, for an empty inbox<br>`npx shadcn@latest add https://cottoncandy.dev/r/all-caught-up-figure.json`
- **[New chat](https://cottoncandy.dev/illustrations/agents/new-chat?utm_source=github&utm_medium=readme)** &ensp;Blank speech cards and a send key, for a first chat<br>`npx shadcn@latest add https://cottoncandy.dev/r/new-chat-figure.json`
- **[Empty cart](https://cottoncandy.dev/illustrations/shop/empty-cart?utm_source=github&utm_medium=readme)** &ensp;An open paper bag, for a basket with nothing in it<br>`npx shadcn@latest add https://cottoncandy.dev/r/empty-cart-figure.json`
- **[Drop files here](https://cottoncandy.dev/illustrations/empty/drop-files?utm_source=github&utm_medium=readme)** &ensp;A drop pad with two sheets above it, for an empty upload<br>`npx shadcn@latest add https://cottoncandy.dev/r/drop-files-figure.json`
- **[Uploading files](https://cottoncandy.dev/illustrations/working/uploading?utm_source=github&utm_medium=readme)** &ensp;A lift panel with its up button lit, for an upload under way<br>`npx shadcn@latest add https://cottoncandy.dev/r/uploading-figure.json`
- **[Upload complete](https://cottoncandy.dev/illustrations/status/upload-done?utm_source=github&utm_medium=readme)** &ensp;A cloud with a tick, for a finished upload<br>`npx shadcn@latest add https://cottoncandy.dev/r/upload-done-figure.json`
- **[Check your inbox](https://cottoncandy.dev/illustrations/account/check-email?utm_source=github&utm_medium=readme)** &ensp;An open envelope with a code inside, for a sign-in step<br>`npx shadcn@latest add https://cottoncandy.dev/r/check-email-figure.json`
- **[Set up your workspace](https://cottoncandy.dev/illustrations/account/setup-workspace?utm_source=github&utm_medium=readme)** &ensp;Three steps, the first one done, for setting up<br>`npx shadcn@latest add https://cottoncandy.dev/r/setup-workspace-figure.json`
- **[AI thinking](https://cottoncandy.dev/illustrations/working/thinking?utm_source=github&utm_medium=readme)** &ensp;A light bulb on its stand, for work in progress<br>`npx shadcn@latest add https://cottoncandy.dev/r/thinking-figure.json`
- **[No connection](https://cottoncandy.dev/illustrations/status/offline?utm_source=github&utm_medium=readme)** &ensp;An aerial with its signal gone, for no connection<br>`npx shadcn@latest add https://cottoncandy.dev/r/offline-figure.json`
- **[Page not found](https://cottoncandy.dev/illustrations/status/not-found?utm_source=github&utm_medium=readme)** &ensp;A chain with a broken link, for a missing page<br>`npx shadcn@latest add https://cottoncandy.dev/r/not-found-figure.json`

## When something doesn't work

<details>
<summary><b>shadcn asks to create a components.json</b></summary>

It does that in a project where shadcn isn't set up yet. Say yes, or set it up first and add the piece again:

```bash
npx shadcn@latest init
```

</details>

<details>
<summary><b>Unknown registry @cottoncandy</b></summary>

shadcn doesn't know our short names in this project yet. [Tell it once](#short-names), or use the piece's full address, which needs no setup.

</details>

<details>
<summary><b>Cannot find module "@/components/…", or a folder called @ appears</b></summary>

Your project doesn't know what `@` stands for. Delete that folder if you have it, then name `@` in `tsconfig.json`, and in Vite to `tsconfig.app.json` and `vite.config.ts` too:

```json
"compilerOptions": {
  "paths": { "@/*": ["./src/*"] }
}
```

```ts
resolve: { alias: { "@": path.resolve(__dirname, "./src") } }
```

Next.js without a `src` folder uses `"./*"`. Then add the piece again. A new app made with `shadcn init` has all of this already.

</details>

<details>
<summary><b>A piece has no colours, or the wrong ones</b></summary>

App pieces wear your theme when it sets `--card`, `--foreground` and `--background`. Without all three they wear our own colours. Check two things:

- Your theme's colours are whole colours, such as `oklch(…)`, `hsl(…)` or a hex. Bare numbers such as `0 0% 100%`, from older shadcn themes, can't be read. Wrap them in `hsl(…)`.
- Your page isn't changing `--mu-` names by hand.

To see a piece in our colours, put `data-mu-surface="ours"` on it or around it.

</details>

<details>
<summary><b>Dark mode doesn't switch</b></summary>

Put `class="dark"` on `<html>`. That is what shadcn's own theme switches on, and our pieces follow it. With next-themes, use `<ThemeProvider attribute="class">`. They don't follow the device by themselves, because your app may not. If your theme switches on `data-theme="dark"` instead, they follow that too.

</details>

<details>
<summary><b>Tailwind classes do nothing</b></summary>

Pieces need Tailwind CSS 4. Your main CSS file should start with `@import "tailwindcss";`, and your app should load that file. If Tailwind is told where to look with `source(…)`, make sure `components/mu` is inside that place.

</details>

<details>
<summary><b>Event handlers cannot be passed to Client Component props</b></summary>

Next.js says this when a server page hands a piece a function. Put `"use client";` at the top of the file that does it, or move that part into a small file of its own.

</details>

<details>
<summary><b>My shadcn style isn't the same as yours</b></summary>

It doesn't matter. Our pieces don't use your shadcn components, so any style, icon set or base works beside them.

</details>

<details>
<summary><b>I changed a piece. How do I update it without losing that?</b></summary>

Commit first. Then look at the difference with `--diff` and the file's name, accept the new files with `--overwrite`, and put your change back from git. To need this less often, change a piece from outside: through its props, its `labels`, `className` or [your theme](#make-it-yours).

</details>

<details>
<summary><b>Can I use it with React 18, or the Next.js Pages Router?</b></summary>

Not with React 18: pieces need React 19. The Pages Router isn't something we check. A plain button did build there in Next.js 16 when we tried, but the App Router and Vite are what we test and fix.

</details>

Still stuck? [Tell us what happened](https://github.com/stochastichimp/cottoncandy/issues/new/choose).

## Updates

Run a piece's add command again to get its newest version. Commit your work first, look at what would change with `--diff` and a file's name, then accept it with `--overwrite`:

```bash
npx shadcn@latest add https://cottoncandy.dev/r/data-table.json --diff DataTable.tsx
npx shadcn@latest add https://cottoncandy.dev/r/data-table.json --overwrite
```

The app pieces share the parts in `components/mu/system/core` and carry one version, so update them together. What changed, and when, is in the [changelog](CHANGELOG.md).

| Folder | What it holds |
| --- | --- |
| [components/mu/system](components/mu/system) | The calm pieces for app screens. `core` holds the parts they share, and `blocks` the larger ones. |
| [components/mu](components/mu) | The playful pieces, one folder each. |
| [examples](examples) | The screens and the code on this page. |
| [previews](previews) | Every picture, by day and by night. |
| [scripts](scripts) | What builds this page and its pictures. |

## Pro

Everything listed above is free, under the MIT licence. [Pro](https://cottoncandy.dev/pricing?utm_source=github&utm_medium=readme) is the rest of CottonCandy, and it is not in this repository: larger apps you can run, finished screens and step-by-step flows, more parts for working with agents, such as runs and whole conversations, and many more charts and playful pieces. It costs $59 for one person or $149 for a team of up to 10, both paid once. [See what is in it](https://cottoncandy.dev/pricing?utm_source=github&utm_medium=readme).

<p><picture>
  <source media="(min-width: 600px) and (prefers-color-scheme: dark)" srcset="previews/page/pro-desk-night.webp">
  <source media="(prefers-color-scheme: dark)" srcset="previews/page/pro-desk-night.webp">
  <source media="(max-width: 599px)" srcset="previews/page/pro-desk-day.webp">
  <img src="previews/page/pro-desk-day.webp" width="1024" alt="Marked Pro: the agent workspace, a whole app. A list of agents, a conversation in which Atlas asks before placing an order, and a panel with the steps of the run.">
</picture></p>

## Join in

- **Found a fault, or miss a piece?** [Open an issue](https://github.com/stochastichimp/cottoncandy/issues/new/choose). There is a short form for each.
- **Want to fix something?** [CONTRIBUTING.md](CONTRIBUTING.md) says how, and what happens to your change.
- **Found a security problem?** Please report it in private. [SECURITY.md](SECURITY.md) says where.

## Licence

[MIT](LICENSE). Use the pieces in your own work and your clients', free or paid. The shop, the people and the customers in the pictures are made up. If a sample shows a real company's name or logo, it belongs to that company, and it doesn't mean they use or endorse this.
