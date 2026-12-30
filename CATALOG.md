# Every free piece

156 pieces, each with its picture, what it is for, and the command that adds it to your app. Pictures follow your light or dark setting. New here? Start with the [front page](README.md).

[Apps](#apps) &ensp; [Working with agents](#working-with-agents) &ensp; [Blocks](#blocks) &ensp; [Buttons and actions](#buttons-and-actions) &ensp; [Inputs](#inputs) &ensp; [Choosing](#choosing) &ensp; [Getting around](#getting-around) &ensp; [Menus and overlays](#menus-and-overlays) &ensp; [Tables and lists](#tables-and-lists) &ensp; [Charts and progress](#charts-and-progress) &ensp; [Money and time](#money-and-time) &ensp; [Status and messages](#status-and-messages) &ensp; [People and agents](#people-and-agents) &ensp; [Layout](#layout) &ensp; [Playful](#playful) &ensp; [Illustrations](#illustrations)

## Apps

<a href="https://cottoncandy.dev/system/agent-tasks-app?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/agent-tasks-app.webp"><img src="previews/light/agent-tasks-app.webp" width="352" height="220" align="left" hspace="20" alt="Agent tasks, drawn in use"></picture></a>

### Agent tasks

One list for you and your agents: what needs your yes, what is running, and a box to give the next job.

`npx shadcn@latest add https://cottoncandy.dev/r/agent-tasks-app.json`

[Try it](https://cottoncandy.dev/system/agent-tasks-app?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/apps/agent-tasks-app/AgentTasksApp.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/agent-tasks-app.md)

<br clear="all">

## Working with agents

<a href="https://cottoncandy.dev/system/approval-card?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/mu-approval-card.webp"><img src="previews/light/mu-approval-card.webp" width="352" height="220" align="left" hspace="20" alt="Approval card, drawn in use"></picture></a>

### Approval card

An agent asks before it does something, with the facts to check and the keys to answer.

`npx shadcn@latest add https://cottoncandy.dev/r/mu-approval-card.json`

[Try it](https://cottoncandy.dev/system/approval-card?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/mu-approval-card/ApprovalCard.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/mu-approval-card.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/approvals-block?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/approvals-block.webp"><img src="previews/light/approvals-block.webp" width="352" height="220" align="left" hspace="20" alt="Approvals inbox, drawn in use"></picture></a>

### Approvals inbox

Everything that waits for your yes, answered from the list, one by one or several together.

`npx shadcn@latest add https://cottoncandy.dev/r/approvals-block.json`

[Try it](https://cottoncandy.dev/system/approvals-block?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/blocks/approvals-block/ApprovalsBlock.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/approvals-block.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/tasks-block?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/tasks-block.webp"><img src="previews/light/tasks-block.webp" width="352" height="220" align="left" hspace="20" alt="Task list, drawn in use"></picture></a>

### Task list

What each agent is working on, what waits and what is finished.

`npx shadcn@latest add https://cottoncandy.dev/r/tasks-block.json`

[Try it](https://cottoncandy.dev/system/tasks-block?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/blocks/tasks-block/TasksBlock.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/tasks-block.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/plan-list?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/mu-plan-list.webp"><img src="previews/light/mu-plan-list.webp" width="352" height="220" align="left" hspace="20" alt="Agent plan, drawn in use"></picture></a>

### Agent plan

An agent's plan as a checklist that ticks itself off, one line for each step.

`npx shadcn@latest add https://cottoncandy.dev/r/mu-plan-list.json`

[Try it](https://cottoncandy.dev/system/plan-list?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/mu-plan-list/PlanList.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/mu-plan-list.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/prompt-composer?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/mu-prompt-composer.webp"><img src="previews/light/mu-prompt-composer.webp" width="352" height="220" align="left" hspace="20" alt="Prompt composer, drawn in use"></picture></a>

### Prompt composer

A message box with files on top, actions under /, and one key that sends or stops.

`npx shadcn@latest add https://cottoncandy.dev/r/mu-prompt-composer.json`

[Try it](https://cottoncandy.dev/system/prompt-composer?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/mu-prompt-composer/PromptComposer.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/mu-prompt-composer.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/attachment-chip?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/attachment-chip.webp"><img src="previews/light/attachment-chip.webp" width="352" height="220" align="left" hspace="20" alt="Attachment chip, drawn in use"></picture></a>

### Attachment chip

A file in a message: its name, its size, and a line while it goes up.

`npx shadcn@latest add https://cottoncandy.dev/r/attachment-chip.json`

[Try it](https://cottoncandy.dev/system/attachment-chip?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/attachment-chip/AttachmentChip.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/attachment-chip.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/queue-switch?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/queue-switch.webp"><img src="previews/light/queue-switch.webp" width="352" height="220" align="left" hspace="20" alt="Message queue toggle, drawn in use"></picture></a>

### Message queue toggle

While an agent works: send your message now, or after this step.

`npx shadcn@latest add https://cottoncandy.dev/r/queue-switch.json`

[Try it](https://cottoncandy.dev/system/queue-switch?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/queue-switch/QueueSwitch.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/queue-switch.md)

<br clear="all">

## Blocks

<a href="https://cottoncandy.dev/system/settings-layout-block?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/settings-layout-block.webp"><img src="previews/light/settings-layout-block.webp" width="352" height="220" align="left" hspace="20" alt="Settings layout, drawn in use"></picture></a>

### Settings layout

A whole settings area: a list you can search, and the page beside it.

`npx shadcn@latest add https://cottoncandy.dev/r/settings-layout-block.json`

[Try it](https://cottoncandy.dev/system/settings-layout-block?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/blocks/settings-layout-block/SettingsLayoutBlock.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/settings-layout-block.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/profile-block?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/profile-block.webp"><img src="previews/light/profile-block.webp" width="352" height="220" align="left" hspace="20" alt="Profile settings, drawn in use"></picture></a>

### Profile settings

Photo, name, email, time zone and language, saved together.

`npx shadcn@latest add https://cottoncandy.dev/r/profile-block.json`

[Try it](https://cottoncandy.dev/system/profile-block?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/blocks/profile-block/ProfileBlock.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/profile-block.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/appearance-block?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/appearance-block.webp"><img src="previews/light/appearance-block.webp" width="352" height="220" align="left" hspace="20" alt="Appearance settings, drawn in use"></picture></a>

### Appearance settings

Light, motion and sound settings, each saved as it changes.

`npx shadcn@latest add https://cottoncandy.dev/r/appearance-block.json`

[Try it](https://cottoncandy.dev/system/appearance-block?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/blocks/appearance-block/AppearanceBlock.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/appearance-block.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/workspace-general-block?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/workspace-general-block.webp"><img src="previews/light/workspace-general-block.webp" width="352" height="220" align="left" hspace="20" alt="Workspace settings, drawn in use"></picture></a>

### Workspace settings

A workspace's name, address, defaults and where its data lives.

`npx shadcn@latest add https://cottoncandy.dev/r/workspace-general-block.json`

[Try it](https://cottoncandy.dev/system/workspace-general-block?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/blocks/workspace-general-block/WorkspaceGeneralBlock.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/workspace-general-block.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/danger-zone-block?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/danger-zone-block.webp"><img src="previews/light/danger-zone-block.webp" width="352" height="220" align="left" hspace="20" alt="Danger zone, drawn in use"></picture></a>

### Danger zone

Hand over a workspace or delete it, with the name typed first.

`npx shadcn@latest add https://cottoncandy.dev/r/danger-zone-block.json`

[Try it](https://cottoncandy.dev/system/danger-zone-block?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/blocks/danger-zone-block/DangerZoneBlock.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/danger-zone-block.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/top-bar-block?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/top-bar-block.webp"><img src="previews/light/top-bar-block.webp" width="352" height="220" align="left" hspace="20" alt="Top bar, drawn in use"></picture></a>

### Top bar

The bar across the top of an app.

`npx shadcn@latest add https://cottoncandy.dev/r/top-bar-block.json`

[Try it](https://cottoncandy.dev/system/top-bar-block?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/blocks/top-bar-block/TopBarBlock.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/top-bar-block.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/sidebar-block?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/sidebar-block.webp"><img src="previews/light/sidebar-block.webp" width="352" height="220" align="left" hspace="20" alt="Sidebar, drawn in use"></picture></a>

### Sidebar

Chats in a sidebar, grouped and searchable.

`npx shadcn@latest add https://cottoncandy.dev/r/sidebar-block.json`

[Try it](https://cottoncandy.dev/system/sidebar-block?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/blocks/sidebar-block/SidebarBlock.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/sidebar-block.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/nav-rail-block?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/nav-rail-block.webp"><img src="previews/light/nav-rail-block.webp" width="352" height="220" align="left" hspace="20" alt="Icon sidebar, drawn in use"></picture></a>

### Icon sidebar

A slim sidebar of icons.

`npx shadcn@latest add https://cottoncandy.dev/r/nav-rail-block.json`

[Try it](https://cottoncandy.dev/system/nav-rail-block?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/blocks/nav-rail-block/NavRailBlock.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/nav-rail-block.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/app-frame-block?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/app-frame-block.webp"><img src="previews/light/app-frame-block.webp" width="352" height="220" align="left" hspace="20" alt="App frame, drawn in use"></picture></a>

### App frame

The frame of an app: a top row, places down the side, the work on one card, and a tab bar on a phone.

`npx shadcn@latest add https://cottoncandy.dev/r/app-frame-block.json`

[Try it](https://cottoncandy.dev/system/app-frame-block?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/blocks/app-frame-block/AppFrameBlock.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/app-frame-block.md)

<br clear="all">

## Buttons and actions

<a href="https://cottoncandy.dev/system/key?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-key.webp"><img src="previews/light/core-key.webp" width="352" height="220" align="left" hspace="20" alt="Button, drawn in use"></picture></a>

### Button

A button that runs one action.

`npx shadcn@latest add https://cottoncandy.dev/r/core-key.json`

[Try it](https://cottoncandy.dev/system/key?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/key/Key.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-key.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/copy-key?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-copy-key.webp"><img src="previews/light/core-copy-key.webp" width="352" height="220" align="left" hspace="20" alt="Copy button, drawn in use"></picture></a>

### Copy button

Copies a code, a link or a command, and says so.

`npx shadcn@latest add https://cottoncandy.dev/r/core-copy-key.json`

[Try it](https://cottoncandy.dev/system/copy-key?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/copy-key/CopyKey.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-copy-key.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/link?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-link.webp"><img src="previews/light/core-link.webp" width="352" height="220" align="left" hspace="20" alt="Link, drawn in use"></picture></a>

### Link

A link in a sentence or on its own, inside the app or out to another site.

`npx shadcn@latest add https://cottoncandy.dev/r/core-link.json`

[Try it](https://cottoncandy.dev/system/link?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/link/Link.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-link.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/toolbar?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-toolbar.webp"><img src="previews/light/core-toolbar.webp" width="352" height="220" align="left" hspace="20" alt="Toolbar, drawn in use"></picture></a>

### Toolbar

A row of buttons for related actions.

`npx shadcn@latest add https://cottoncandy.dev/r/core-toolbar.json`

[Try it](https://cottoncandy.dev/system/toolbar?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/toolbar/Toolbar.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-toolbar.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/save-bar?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-save-bar.webp"><img src="previews/light/core-save-bar.webp" width="352" height="220" align="left" hspace="20" alt="Save bar, drawn in use"></picture></a>

### Save bar

Shows unsaved changes, with Save and Discard.

`npx shadcn@latest add https://cottoncandy.dev/r/core-save-bar.json`

[Try it](https://cottoncandy.dev/system/save-bar?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/save-bar/SaveBar.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-save-bar.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/theme-switch?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/theme-switch.webp"><img src="previews/light/theme-switch.webp" width="352" height="220" align="left" hspace="20" alt="Theme switch, drawn in use"></picture></a>

### Theme switch

Light, dark or the device's own, as a button or a switch.

`npx shadcn@latest add https://cottoncandy.dev/r/theme-switch.json`

[Try it](https://cottoncandy.dev/system/theme-switch?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/theme-switch/ThemeSwitch.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/theme-switch.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/keycap?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-keycap.webp"><img src="previews/light/core-keycap.webp" width="352" height="220" align="left" hspace="20" alt="Keyboard key, drawn in use"></picture></a>

### Keyboard key

A key's name in a hint or a menu, like ⌘ K or Esc.

`npx shadcn@latest add https://cottoncandy.dev/r/core-keycap.json`

[Try it](https://cottoncandy.dev/system/keycap?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/keycap/Keycap.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-keycap.md)

<br clear="all">

## Inputs

<a href="https://cottoncandy.dev/system/field?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-field.webp"><img src="previews/light/core-field.webp" width="352" height="220" align="left" hspace="20" alt="Text field, drawn in use"></picture></a>

### Text field

One line of text, like a name.

`npx shadcn@latest add https://cottoncandy.dev/r/core-field.json`

[Try it](https://cottoncandy.dev/system/field?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/field/Field.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-field.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/textarea?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-textarea.webp"><img src="previews/light/core-textarea.webp" width="352" height="220" align="left" hspace="20" alt="Text area, drawn in use"></picture></a>

### Text area

Several lines of text that grow as you type.

`npx shadcn@latest add https://cottoncandy.dev/r/core-textarea.json`

[Try it](https://cottoncandy.dev/system/textarea?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/textarea/Textarea.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-textarea.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/number-field?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-number-field.webp"><img src="previews/light/core-number-field.webp" width="352" height="220" align="left" hspace="20" alt="Number input, drawn in use"></picture></a>

### Number input

A figure you type or step up and down, held inside its limits.

`npx shadcn@latest add https://cottoncandy.dev/r/core-number-field.json`

[Try it](https://cottoncandy.dev/system/number-field?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/number-field/NumberField.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-number-field.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/date-field?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-date-field.webp"><img src="previews/light/core-date-field.webp" width="352" height="220" align="left" hspace="20" alt="Date picker, drawn in use"></picture></a>

### Date picker

A day, typed in plain words or picked from a calendar.

`npx shadcn@latest add https://cottoncandy.dev/r/core-date-field.json`

[Try it](https://cottoncandy.dev/system/date-field?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/date-field/DateField.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-date-field.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/date-range-field?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-date-range-field.webp"><img src="previews/light/core-date-range-field.webp" width="352" height="220" align="left" hspace="20" alt="Date range picker, drawn in use"></picture></a>

### Date range picker

A start and an end, typed in plain words or picked from a calendar.

`npx shadcn@latest add https://cottoncandy.dev/r/core-date-range-field.json`

[Try it](https://cottoncandy.dev/system/date-range-field?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/date-range-field/DateRangeField.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-date-range-field.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/time-field?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-time-field.webp"><img src="previews/light/core-time-field.webp" width="352" height="220" align="left" hspace="20" alt="Time picker, drawn in use"></picture></a>

### Time picker

A time of day, typed loosely or picked from a list.

`npx shadcn@latest add https://cottoncandy.dev/r/core-time-field.json`

[Try it](https://cottoncandy.dev/system/time-field?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/time-field/TimeField.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-time-field.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/secret-field?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-secret-field.webp"><img src="previews/light/core-secret-field.webp" width="352" height="220" align="left" hspace="20" alt="Secret input, drawn in use"></picture></a>

### Secret input

A password or API key, hidden until you choose to show it.

`npx shadcn@latest add https://cottoncandy.dev/r/core-secret-field.json`

[Try it](https://cottoncandy.dev/system/secret-field?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/secret-field/SecretField.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-secret-field.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/password-strength?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/password-strength.webp"><img src="previews/light/password-strength.webp" width="352" height="220" align="left" hspace="20" alt="Password strength, drawn in use"></picture></a>

### Password strength

Shows how strong a new password is as you type.

`npx shadcn@latest add https://cottoncandy.dev/r/password-strength.json`

[Try it](https://cottoncandy.dev/system/password-strength?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/password-strength/PasswordStrength.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/password-strength.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/otp-field?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-otp-field.webp"><img src="previews/light/core-otp-field.webp" width="352" height="220" align="left" hspace="20" alt="Code input, drawn in use"></picture></a>

### Code input

A one-time sign-in code, typed or pasted.

`npx shadcn@latest add https://cottoncandy.dev/r/core-otp-field.json`

[Try it](https://cottoncandy.dev/system/otp-field?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/otp-field/OtpField.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-otp-field.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/tag-field?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-tag-field.webp"><img src="previews/light/core-tag-field.webp" width="352" height="220" align="left" hspace="20" alt="Tag input, drawn in use"></picture></a>

### Tag input

Type words and keep each one as a tag.

`npx shadcn@latest add https://cottoncandy.dev/r/core-tag-field.json`

[Try it](https://cottoncandy.dev/system/tag-field?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/tag-field/TagField.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-tag-field.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/search-field?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/search-field.webp"><img src="previews/light/search-field.webp" width="352" height="220" align="left" hspace="20" alt="Search field, drawn in use"></picture></a>

### Search field

Search a page or a list, with a shortcut key and a clear button.

`npx shadcn@latest add https://cottoncandy.dev/r/search-field.json`

[Try it](https://cottoncandy.dev/system/search-field?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/search-field/SearchField.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/search-field.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/title-field?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/title-field.webp"><img src="previews/light/title-field.webp" width="352" height="220" align="left" hspace="20" alt="Editable title, drawn in use"></picture></a>

### Editable title

A title you rename where it stands, kept as you leave it.

`npx shadcn@latest add https://cottoncandy.dev/r/title-field.json`

[Try it](https://cottoncandy.dev/system/title-field?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/title-field/TitleField.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/title-field.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/file-pick?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-file-pick.webp"><img src="previews/light/core-file-pick.webp" width="352" height="220" align="left" hspace="20" alt="File upload, drawn in use"></picture></a>

### File upload

Drop a file in or choose one, with its type and size checked.

`npx shadcn@latest add https://cottoncandy.dev/r/core-file-pick.json`

[Try it](https://cottoncandy.dev/system/file-pick?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/file-pick/FilePick.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-file-pick.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/avatar-upload?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/avatar-upload.webp"><img src="previews/light/avatar-upload.webp" width="352" height="220" align="left" hspace="20" alt="Avatar upload, drawn in use"></picture></a>

### Avatar upload

Pick or drop a photo, crop it and see it upload.

`npx shadcn@latest add https://cottoncandy.dev/r/avatar-upload.json`

[Try it](https://cottoncandy.dev/system/avatar-upload?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/avatar-upload/AvatarUpload.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/avatar-upload.md)

<br clear="all">

## Choosing

<a href="https://cottoncandy.dev/system/select?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-select.webp"><img src="previews/light/core-select.webp" width="352" height="220" align="left" hspace="20" alt="Select, drawn in use"></picture></a>

### Select

Pick one option from a short list.

`npx shadcn@latest add https://cottoncandy.dev/r/core-select.json`

[Try it](https://cottoncandy.dev/system/select?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/select/Select.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-select.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/combobox?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-combobox.webp"><img src="previews/light/core-combobox.webp" width="352" height="220" align="left" hspace="20" alt="Searchable select, drawn in use"></picture></a>

### Searchable select

Find one of many by typing, then pick it from the list.

`npx shadcn@latest add https://cottoncandy.dev/r/core-combobox.json`

[Try it](https://cottoncandy.dev/system/combobox?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/combobox/Combobox.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-combobox.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/checkbox?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-checkbox.webp"><img src="previews/light/core-checkbox.webp" width="352" height="220" align="left" hspace="20" alt="Checkbox, drawn in use"></picture></a>

### Checkbox

Turn one option on or off in a form.

`npx shadcn@latest add https://cottoncandy.dev/r/core-checkbox.json`

[Try it](https://cottoncandy.dev/system/checkbox?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/checkbox/Checkbox.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-checkbox.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/radio-group?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-radio-group.webp"><img src="previews/light/core-radio-group.webp" width="352" height="220" align="left" hspace="20" alt="Radio group, drawn in use"></picture></a>

### Radio group

Pick one option from a short visible list.

`npx shadcn@latest add https://cottoncandy.dev/r/core-radio-group.json`

[Try it](https://cottoncandy.dev/system/radio-group?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/radio-group/RadioGroup.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-radio-group.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/radio-columns?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-radio-columns.webp"><img src="previews/light/core-radio-columns.webp" width="352" height="220" align="left" hspace="20" alt="Radio columns, drawn in use"></picture></a>

### Radio columns

One choice laid out in columns, such as the free times of a week, a column a day.

`npx shadcn@latest add https://cottoncandy.dev/r/core-radio-columns.json`

[Try it](https://cottoncandy.dev/system/radio-columns?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/radio-columns/RadioColumns.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-radio-columns.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/calendar?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-calendar.webp"><img src="previews/light/core-calendar.webp" width="352" height="220" align="left" hspace="20" alt="Calendar, drawn in use"></picture></a>

### Calendar

A month to pick a day from, or a start and an end.

`npx shadcn@latest add https://cottoncandy.dev/r/core-calendar.json`

[Try it](https://cottoncandy.dev/system/calendar?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/calendar/Calendar.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-calendar.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/choice-row?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/choice-row.webp"><img src="previews/light/choice-row.webp" width="352" height="220" align="left" hspace="20" alt="Radio cards, drawn in use"></picture></a>

### Radio cards

Pick one of a few options, each a card with a picture.

`npx shadcn@latest add https://cottoncandy.dev/r/choice-row.json`

[Try it](https://cottoncandy.dev/system/choice-row?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/choice-row/ChoiceRow.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/choice-row.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/switch?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-switch.webp"><img src="previews/light/core-switch.webp" width="352" height="220" align="left" hspace="20" alt="Switch, drawn in use"></picture></a>

### Switch

Turns a setting on or off straight away.

`npx shadcn@latest add https://cottoncandy.dev/r/core-switch.json`

[Try it](https://cottoncandy.dev/system/switch?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/switch/Switch.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-switch.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/segmented?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-segmented.webp"><img src="previews/light/core-segmented.webp" width="352" height="220" align="left" hspace="20" alt="Segmented control, drawn in use"></picture></a>

### Segmented control

Switch between a few views of the same thing.

`npx shadcn@latest add https://cottoncandy.dev/r/core-segmented.json`

[Try it](https://cottoncandy.dev/system/segmented?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/segmented/Segmented.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-segmented.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/slider?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-slider.webp"><img src="previews/light/core-slider.webp" width="352" height="220" align="left" hspace="20" alt="Slider, drawn in use"></picture></a>

### Slider

Drag to set a value, or a range with two handles.

`npx shadcn@latest add https://cottoncandy.dev/r/core-slider.json`

[Try it](https://cottoncandy.dev/system/slider?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/slider/Slider.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-slider.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/plane?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-plane.webp"><img src="previews/light/core-plane.webp" width="352" height="220" align="left" hspace="20" alt="2D slider, drawn in use"></picture></a>

### 2D slider

Two numbers set at once by dragging one point across a field, or with the arrow keys.

`npx shadcn@latest add https://cottoncandy.dev/r/core-plane.json`

[Try it](https://cottoncandy.dev/system/plane?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/plane/Plane.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-plane.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/grip?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-grip.webp"><img src="previews/light/core-grip.webp" width="352" height="220" align="left" hspace="20" alt="Grip, drawn in use"></picture></a>

### Grip

A handle that moves a figure by hand: the line between two shares, or a limit across a chart.

`npx shadcn@latest add https://cottoncandy.dev/r/core-grip.json`

[Try it](https://cottoncandy.dev/system/grip?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/grip/Grip.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-grip.md)

<br clear="all">

## Getting around

<a href="https://cottoncandy.dev/system/tabs?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-tabs.webp"><img src="previews/light/core-tabs.webp" width="352" height="220" align="left" hspace="20" alt="Tabs, drawn in use"></picture></a>

### Tabs

Switch between sections of one page.

`npx shadcn@latest add https://cottoncandy.dev/r/core-tabs.json`

[Try it](https://cottoncandy.dev/system/tabs?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/tabs/Tabs.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-tabs.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/breadcrumb?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/breadcrumb.webp"><img src="previews/light/breadcrumb.webp" width="352" height="220" align="left" hspace="20" alt="Breadcrumb, drawn in use"></picture></a>

### Breadcrumb

Shows where a page sits and the way back up.

`npx shadcn@latest add https://cottoncandy.dev/r/breadcrumb.json`

[Try it](https://cottoncandy.dev/system/breadcrumb?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/breadcrumb/Breadcrumb.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/breadcrumb.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/contents-list?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/contents-list.webp"><img src="previews/light/contents-list.webp" width="352" height="220" align="left" hspace="20" alt="Table of contents, drawn in use"></picture></a>

### Table of contents

A long page's headings, each with how long is left to read.

`npx shadcn@latest add https://cottoncandy.dev/r/contents-list.json`

[Try it](https://cottoncandy.dev/system/contents-list?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/contents-list/ContentsList.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/contents-list.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/nav-item?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/nav-item.webp"><img src="previews/light/nav-item.webp" width="352" height="220" align="left" hspace="20" alt="Navigation item, drawn in use"></picture></a>

### Navigation item

One link in a sidebar, with an icon and a count.

`npx shadcn@latest add https://cottoncandy.dev/r/nav-item.json`

[Try it](https://cottoncandy.dev/system/nav-item?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/nav-item/NavItem.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/nav-item.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/tab-bar?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/tab-bar.webp"><img src="previews/light/tab-bar.webp" width="352" height="220" align="left" hspace="20" alt="Tab bar, drawn in use"></picture></a>

### Tab bar

A phone app's main sections, along the bottom.

`npx shadcn@latest add https://cottoncandy.dev/r/tab-bar.json`

[Try it](https://cottoncandy.dev/system/tab-bar?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/tab-bar/TabBar.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/tab-bar.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/user-menu?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/user-menu.webp"><img src="previews/light/user-menu.webp" width="352" height="220" align="left" hspace="20" alt="User menu, drawn in use"></picture></a>

### User menu

Account, theme, settings and sign out in one menu.

`npx shadcn@latest add https://cottoncandy.dev/r/user-menu.json`

[Try it](https://cottoncandy.dev/system/user-menu?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/user-menu/UserMenu.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/user-menu.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/workspace-switcher?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/workspace-switcher.webp"><img src="previews/light/workspace-switcher.webp" width="352" height="220" align="left" hspace="20" alt="Workspace switcher, drawn in use"></picture></a>

### Workspace switcher

Which workspace you are in, and the way to another.

`npx shadcn@latest add https://cottoncandy.dev/r/workspace-switcher.json`

[Try it](https://cottoncandy.dev/system/workspace-switcher?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/workspace-switcher/WorkspaceSwitcher.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/workspace-switcher.md)

<br clear="all">

## Menus and overlays

<a href="https://cottoncandy.dev/system/menu?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-menu.webp"><img src="previews/light/core-menu.webp" width="352" height="220" align="left" hspace="20" alt="Dropdown menu, drawn in use"></picture></a>

### Dropdown menu

A list of actions that opens from a button.

`npx shadcn@latest add https://cottoncandy.dev/r/core-menu.json`

[Try it](https://cottoncandy.dev/system/menu?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/menu/Menu.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-menu.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/context-menu?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-context-menu.webp"><img src="previews/light/core-context-menu.webp" width="352" height="220" align="left" hspace="20" alt="Right-click menu, drawn in use"></picture></a>

### Right-click menu

The actions for the thing under the pointer, on a right-click.

`npx shadcn@latest add https://cottoncandy.dev/r/core-context-menu.json`

[Try it](https://cottoncandy.dev/system/context-menu?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/context-menu/ContextMenu.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-context-menu.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/dialog?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-dialog.webp"><img src="previews/light/core-dialog.webp" width="352" height="220" align="left" hspace="20" alt="Dialog, drawn in use"></picture></a>

### Dialog

Asks for one answer over the page.

`npx shadcn@latest add https://cottoncandy.dev/r/core-dialog.json`

[Try it](https://cottoncandy.dev/system/dialog?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/dialog/Dialog.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-dialog.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/sheet?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-sheet.webp"><img src="previews/light/core-sheet.webp" width="352" height="220" align="left" hspace="20" alt="Drawer, drawn in use"></picture></a>

### Drawer

A panel that slides in from the edge of the page.

`npx shadcn@latest add https://cottoncandy.dev/r/core-sheet.json`

[Try it](https://cottoncandy.dev/system/sheet?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/sheet/Sheet.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-sheet.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/popover?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-popover.webp"><img src="previews/light/core-popover.webp" width="352" height="220" align="left" hspace="20" alt="Popover, drawn in use"></picture></a>

### Popover

Extra content that opens beside a control.

`npx shadcn@latest add https://cottoncandy.dev/r/core-popover.json`

[Try it](https://cottoncandy.dev/system/popover?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/popover/Popover.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-popover.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/tooltip?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-tooltip.webp"><img src="previews/light/core-tooltip.webp" width="352" height="220" align="left" hspace="20" alt="Tooltip, drawn in use"></picture></a>

### Tooltip

A short name or shortcut beside a control.

`npx shadcn@latest add https://cottoncandy.dev/r/core-tooltip.json`

[Try it](https://cottoncandy.dev/system/tooltip?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/tooltip/Tooltip.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-tooltip.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/toast?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-toast.webp"><img src="previews/light/core-toast.webp" width="352" height="220" align="left" hspace="20" alt="Toast notification, drawn in use"></picture></a>

### Toast notification

A short message in the corner that leaves by itself.

`npx shadcn@latest add https://cottoncandy.dev/r/core-toast.json`

[Try it](https://cottoncandy.dev/system/toast?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/toast/Toast.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-toast.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/shortcut-sheet?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/shortcut-sheet.webp"><img src="previews/light/shortcut-sheet.webp" width="352" height="220" align="left" hspace="20" alt="Keyboard shortcuts, drawn in use"></picture></a>

### Keyboard shortcuts

Every keyboard shortcut in one place, with a search.

`npx shadcn@latest add https://cottoncandy.dev/r/shortcut-sheet.json`

[Try it](https://cottoncandy.dev/system/shortcut-sheet?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/shortcut-sheet/ShortcutSheet.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/shortcut-sheet.md)

<br clear="all">

## Tables and lists

<a href="https://cottoncandy.dev/system/data-table?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/data-table.webp"><img src="previews/light/data-table.webp" width="352" height="220" align="left" hspace="20" alt="Data table, drawn in use"></picture></a>

### Data table

Rows you sort, pick, reorder and act on, with empty, loading and failed states.

`npx shadcn@latest add https://cottoncandy.dev/r/data-table.json`

[Try it](https://cottoncandy.dev/system/data-table?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/data-table/DataTable.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/data-table.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/filter-bar?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/filter-bar.webp"><img src="previews/light/filter-bar.webp" width="352" height="220" align="left" hspace="20" alt="Filter bar, drawn in use"></picture></a>

### Filter bar

The filters on a table, each one a click to change.

`npx shadcn@latest add https://cottoncandy.dev/r/filter-bar.json`

[Try it](https://cottoncandy.dev/system/filter-bar?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/filter-bar/FilterBar.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/filter-bar.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/table-parts?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-table-parts.webp"><img src="previews/light/core-table-parts.webp" width="352" height="220" align="left" hspace="20" alt="Table, drawn in use"></picture></a>

### Table

The header, rows and cells to build a table from.

`npx shadcn@latest add https://cottoncandy.dev/r/core-table-parts.json`

[Try it](https://cottoncandy.dev/system/table-parts?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/table-parts/TableParts.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-table-parts.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/list?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-list.webp"><img src="previews/light/core-list.webp" width="352" height="220" align="left" hspace="20" alt="List, drawn in use"></picture></a>

### List

A list you move through with the arrow keys.

`npx shadcn@latest add https://cottoncandy.dev/r/core-list.json`

[Try it](https://cottoncandy.dev/system/list?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/list/List.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-list.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/tree?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-tree.webp"><img src="previews/light/core-tree.webp" width="352" height="220" align="left" hspace="20" alt="Tree view, drawn in use"></picture></a>

### Tree view

Folders and files you open, pick and move through with the keyboard.

`npx shadcn@latest add https://cottoncandy.dev/r/core-tree.json`

[Try it](https://cottoncandy.dev/system/tree?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/tree/Tree.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-tree.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/row?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-row.webp"><img src="previews/light/core-row.webp" width="352" height="220" align="left" hspace="20" alt="List row, drawn in use"></picture></a>

### List row

An icon, a title, a detail and an action in one row.

`npx shadcn@latest add https://cottoncandy.dev/r/core-row.json`

[Try it](https://cottoncandy.dev/system/row?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/row/Row.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-row.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/checklist?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/checklist.webp"><img src="previews/light/checklist.webp" width="352" height="220" align="left" hspace="20" alt="Checklist, drawn in use"></picture></a>

### Checklist

Things to do, ticked, added and put in order.

`npx shadcn@latest add https://cottoncandy.dev/r/checklist.json`

[Try it](https://cottoncandy.dev/system/checklist?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/checklist/Checklist.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/checklist.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/settings-row?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/settings-row.webp"><img src="previews/light/settings-row.webp" width="352" height="220" align="left" hspace="20" alt="Settings row, drawn in use"></picture></a>

### Settings row

One setting, with its name, a line about it and its control.

`npx shadcn@latest add https://cottoncandy.dev/r/settings-row.json`

[Try it](https://cottoncandy.dev/system/settings-row?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/settings-row/SettingsRow.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/settings-row.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/rule-row?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-rule-row.webp"><img src="previews/light/core-rule-row.webp" width="352" height="220" align="left" hspace="20" alt="Filter rule, drawn in use"></picture></a>

### Filter rule

One filter: a field, a condition and a value.

`npx shadcn@latest add https://cottoncandy.dev/r/core-rule-row.json`

[Try it](https://cottoncandy.dev/system/rule-row?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/rule-row/RuleRow.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-rule-row.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/column-tools?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-column-tools.webp"><img src="previews/light/core-column-tools.webp" width="352" height="220" align="left" hspace="20" alt="Column menu, drawn in use"></picture></a>

### Column menu

Sort, pin or hide a table column.

`npx shadcn@latest add https://cottoncandy.dev/r/core-column-tools.json`

[Try it](https://cottoncandy.dev/system/column-tools?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/column-tools/ColumnTools.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-column-tools.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/column-grip?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-column-grip.webp"><img src="previews/light/core-column-grip.webp" width="352" height="220" align="left" hspace="20" alt="Column resizer, drawn in use"></picture></a>

### Column resizer

Drag the edge of a table column to resize it.

`npx shadcn@latest add https://cottoncandy.dev/r/core-column-grip.json`

[Try it](https://cottoncandy.dev/system/column-grip?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/column-grip/ColumnGrip.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-column-grip.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/list-grip?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-list-grip.webp"><img src="previews/light/core-list-grip.webp" width="352" height="220" align="left" hspace="20" alt="Drag handle, drawn in use"></picture></a>

### Drag handle

Drag rows into a new order, or move them with the keyboard.

`npx shadcn@latest add https://cottoncandy.dev/r/core-list-grip.json`

[Try it](https://cottoncandy.dev/system/list-grip?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/list-grip/ListGrip.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-list-grip.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/section-head?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-section-head.webp"><img src="previews/light/core-section-head.webp" width="352" height="220" align="left" hspace="20" alt="Section header, drawn in use"></picture></a>

### Section header

A heading over a group of rows, with a count and a fold.

`npx shadcn@latest add https://cottoncandy.dev/r/core-section-head.json`

[Try it](https://cottoncandy.dev/system/section-head?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/section-head/SectionHead.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-section-head.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/row-window?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-row-window.webp"><img src="previews/light/core-row-window.webp" width="352" height="220" align="left" hspace="20" alt="Virtual rows, drawn in use"></picture></a>

### Virtual rows

Draws only the rows in view, so long lists stay fast.

`npx shadcn@latest add https://cottoncandy.dev/r/core-row-window.json`

[Try it](https://cottoncandy.dev/system/row-window?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/row-window/RowWindow.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-row-window.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/tab-menu?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-tab-menu.webp"><img src="previews/light/core-tab-menu.webp" width="352" height="220" align="left" hspace="20" alt="Tab menu, drawn in use"></picture></a>

### Tab menu

The menu of a saved view's tab, with a new name typed in place.

`npx shadcn@latest add https://cottoncandy.dev/r/core-tab-menu.json`

[Try it](https://cottoncandy.dev/system/tab-menu?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/tab-menu/TabMenu.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-tab-menu.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/column-head?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-column-head.webp"><img src="previews/light/core-column-head.webp" width="352" height="220" align="left" hspace="20" alt="Board column header, drawn in use"></picture></a>

### Board column header

The keys at the top of a board's column: its menu, a grip to carry it by, and one that folds it.

`npx shadcn@latest add https://cottoncandy.dev/r/core-column-head.json`

[Try it](https://cottoncandy.dev/system/column-head?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/column-head/ColumnHead.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-column-head.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/cells?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-cells.webp"><img src="previews/light/core-cells.webp" width="352" height="220" align="left" hspace="20" alt="Cell navigation, drawn in use"></picture></a>

### Cell navigation

Turns a table into a sheet: arrow keys, typing, copy and paste, and undo.

`npx shadcn@latest add https://cottoncandy.dev/r/core-cells.json`

[Try it](https://cottoncandy.dev/system/cells?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/cells/Cells.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-cells.md)

<br clear="all">

## Charts and progress

<a href="https://cottoncandy.dev/components/mu-line-chart?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/mu-line-chart.webp"><img src="previews/light/mu-line-chart.webp" width="352" height="220" align="left" hspace="20" alt="Line chart, drawn in use"></picture></a>

### Line chart

How numbers move over time, one line for each.

`npx shadcn@latest add https://cottoncandy.dev/r/mu-line-chart.json`

[Try it](https://cottoncandy.dev/components/mu-line-chart?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/mu-line-chart/MuLineChart.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/mu-line-chart.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/mu-area-chart?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/mu-area-chart.webp"><img src="previews/light/mu-area-chart.webp" width="352" height="220" align="left" hspace="20" alt="Area chart, drawn in use"></picture></a>

### Area chart

How a total is made up over time, one band for each part.

`npx shadcn@latest add https://cottoncandy.dev/r/mu-area-chart.json`

[Try it](https://cottoncandy.dev/components/mu-area-chart?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/mu-area-chart/MuAreaChart.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/mu-area-chart.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/mu-grouped-bars?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/mu-grouped-bars.webp"><img src="previews/light/mu-grouped-bars.webp" width="352" height="220" align="left" hspace="20" alt="Grouped bar chart, drawn in use"></picture></a>

### Grouped bar chart

Compares a few things side by side in each period.

`npx shadcn@latest add https://cottoncandy.dev/r/mu-grouped-bars.json`

[Try it](https://cottoncandy.dev/components/mu-grouped-bars?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/mu-grouped-bars/MuGroupedBars.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/mu-grouped-bars.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/mu-progress-ring?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/mu-progress-ring.webp"><img src="previews/light/mu-progress-ring.webp" width="352" height="220" align="left" hspace="20" alt="Progress ring, drawn in use"></picture></a>

### Progress ring

How much of a limit is used, as a ring with its figures.

`npx shadcn@latest add https://cottoncandy.dev/r/mu-progress-ring.json`

[Try it](https://cottoncandy.dev/components/mu-progress-ring?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/mu-progress-ring/MuProgressRing.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/mu-progress-ring.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/insight-card?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/insight-card.webp"><img src="previews/light/insight-card.webp" width="352" height="220" align="left" hspace="20" alt="Insight card, drawn in use"></picture></a>

### Insight card

One thing to know, in a sentence, with a small chart or one big number under it.

`npx shadcn@latest add https://cottoncandy.dev/r/insight-card.json`

[Try it](https://cottoncandy.dev/system/insight-card?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/insight-card/InsightCard.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/insight-card.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/tick-bar?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/tick-bar.webp"><img src="previews/light/tick-bar.webp" width="352" height="220" align="left" hspace="20" alt="Segmented progress bar, drawn in use"></picture></a>

### Segmented progress bar

Progress toward a target, in small ticks.

`npx shadcn@latest add https://cottoncandy.dev/r/tick-bar.json`

[Try it](https://cottoncandy.dev/system/tick-bar?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/tick-bar/TickBar.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/tick-bar.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/progress?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-progress.webp"><img src="previews/light/core-progress.webp" width="352" height="220" align="left" hspace="20" alt="Progress bar, drawn in use"></picture></a>

### Progress bar

Shows how far a task has come.

`npx shadcn@latest add https://cottoncandy.dev/r/core-progress.json`

[Try it](https://cottoncandy.dev/system/progress?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/progress/Progress.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-progress.md)

<br clear="all">

## Money and time

<a href="https://cottoncandy.dev/system/money-amount?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/money-amount.webp"><img src="previews/light/money-amount.webp" width="352" height="220" align="left" hspace="20" alt="Money amount, drawn in use"></picture></a>

### Money amount

One amount in any currency, in or out, pending or left out.

`npx shadcn@latest add https://cottoncandy.dev/r/money-amount.json`

[Try it](https://cottoncandy.dev/system/money-amount?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/money-amount/MoneyAmount.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/money-amount.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/paper-page?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/paper-page.webp"><img src="previews/light/paper-page.webp" width="352" height="220" align="left" hspace="20" alt="Printable document, drawn in use"></picture></a>

### Printable document

An invoice, statement, receipt or contract, as it prints, and written on the page.

`npx shadcn@latest add https://cottoncandy.dev/r/paper-page.json`

[Try it](https://cottoncandy.dev/system/paper-page?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/paper-page/PaperPage.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/paper-page.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/timer?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-timer.webp"><img src="previews/light/core-timer.webp" width="352" height="220" align="left" hspace="20" alt="Timer, drawn in use"></picture></a>

### Timer

A clock you start, pause and stop, right even after the computer has slept.

`npx shadcn@latest add https://cottoncandy.dev/r/core-timer.json`

[Try it](https://cottoncandy.dev/system/timer?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/timer/Timer.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-timer.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/timer-control?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/timer-control.webp"><img src="previews/light/timer-control.webp" width="352" height="220" align="left" hspace="20" alt="Time tracker, drawn in use"></picture></a>

### Time tracker

Start, pause and stop the time on a project.

`npx shadcn@latest add https://cottoncandy.dev/r/timer-control.json`

[Try it](https://cottoncandy.dev/system/timer-control?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/timer-control/TimerControl.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/timer-control.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/time-entry-row?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/time-entry-row.webp"><img src="previews/light/time-entry-row.webp" width="352" height="220" align="left" hspace="20" alt="Time entry row, drawn in use"></picture></a>

### Time entry row

One stretch of logged work: what, when and how long, changed in place.

`npx shadcn@latest add https://cottoncandy.dev/r/time-entry-row.json`

[Try it](https://cottoncandy.dev/system/time-entry-row?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/time-entry-row/TimeEntryRow.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/time-entry-row.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/span-bar?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-span-bar.webp"><img src="previews/light/core-span-bar.webp" width="352" height="220" align="left" hspace="20" alt="Segmented timeline, drawn in use"></picture></a>

### Segmented timeline

A thin line cut into named parts, each as long as its share.

`npx shadcn@latest add https://cottoncandy.dev/r/core-span-bar.json`

[Try it](https://cottoncandy.dev/system/span-bar?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/span-bar/SpanBar.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-span-bar.md)

<br clear="all">

## Status and messages

<a href="https://cottoncandy.dev/system/banner?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/banner.webp"><img src="previews/light/banner.webp" width="352" height="220" align="left" hspace="20" alt="Banner, drawn in use"></picture></a>

### Banner

A notice across the page that people should see first.

`npx shadcn@latest add https://cottoncandy.dev/r/banner.json`

[Try it](https://cottoncandy.dev/system/banner?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/banner/Banner.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/banner.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/empty-view?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/empty-view.webp"><img src="previews/light/empty-view.webp" width="352" height="220" align="left" hspace="20" alt="Empty state, drawn in use"></picture></a>

### Empty state

What to show when there is nothing yet, with the way to start.

`npx shadcn@latest add https://cottoncandy.dev/r/empty-view.json`

[Try it](https://cottoncandy.dev/system/empty-view?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/empty-view/EmptyView.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/empty-view.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/badge?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-badge.webp"><img src="previews/light/core-badge.webp" width="352" height="220" align="left" hspace="20" alt="Badge, drawn in use"></picture></a>

### Badge

A small count or status on something.

`npx shadcn@latest add https://cottoncandy.dev/r/core-badge.json`

[Try it](https://cottoncandy.dev/system/badge?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/badge/Badge.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-badge.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/chip?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-chip.webp"><img src="previews/light/core-chip.webp" width="352" height="220" align="left" hspace="20" alt="Chip, drawn in use"></picture></a>

### Chip

A short label for a status or tag.

`npx shadcn@latest add https://cottoncandy.dev/r/core-chip.json`

[Try it](https://cottoncandy.dev/system/chip?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/chip/Chip.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-chip.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/chip-row?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-chip-row.webp"><img src="previews/light/core-chip-row.webp" width="352" height="220" align="left" hspace="20" alt="Chip group, drawn in use"></picture></a>

### Chip group

A row of chosen values that wraps, folds and clears.

`npx shadcn@latest add https://cottoncandy.dev/r/core-chip-row.json`

[Try it](https://cottoncandy.dev/system/chip-row?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/chip-row/ChipRow.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-chip-row.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/marks?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-marks.webp"><img src="previews/light/core-marks.webp" width="352" height="220" align="left" hspace="20" alt="Status icon, drawn in use"></picture></a>

### Status icon

Done, failed, waiting, running and more, as small icons.

`npx shadcn@latest add https://cottoncandy.dev/r/core-marks.json`

[Try it](https://cottoncandy.dev/system/marks?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/marks/Marks.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-marks.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/skeleton?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-skeleton.webp"><img src="previews/light/core-skeleton.webp" width="352" height="220" align="left" hspace="20" alt="Loading skeleton, drawn in use"></picture></a>

### Loading skeleton

A placeholder in the shape of what is loading.

`npx shadcn@latest add https://cottoncandy.dev/r/core-skeleton.json`

[Try it](https://cottoncandy.dev/system/skeleton?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/skeleton/Skeleton.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-skeleton.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/working-dots?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-working-dots.webp"><img src="previews/light/core-working-dots.webp" width="352" height="220" align="left" hspace="20" alt="Typing indicator, drawn in use"></picture></a>

### Typing indicator

Three dots while someone, or an agent, is typing.

`npx shadcn@latest add https://cottoncandy.dev/r/core-working-dots.json`

[Try it](https://cottoncandy.dev/system/working-dots?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/working-dots/WorkingDots.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-working-dots.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/qr-code?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/qr-code.webp"><img src="previews/light/qr-code.webp" width="352" height="220" align="left" hspace="20" alt="QR code, drawn in use"></picture></a>

### QR code

A code to scan with a phone, with your logo in the middle.

`npx shadcn@latest add https://cottoncandy.dev/r/qr-code.json`

[Try it](https://cottoncandy.dev/system/qr-code?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/qr-code/QrCode.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/qr-code.md)

<br clear="all">

## People and agents

<a href="https://cottoncandy.dev/system/avatar?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-avatar.webp"><img src="previews/light/core-avatar.webp" width="352" height="220" align="left" hspace="20" alt="Avatar, drawn in use"></picture></a>

### Avatar

A person's or agent's picture or initial.

`npx shadcn@latest add https://cottoncandy.dev/r/core-avatar.json`

[Try it](https://cottoncandy.dev/system/avatar?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/avatar/Avatar.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-avatar.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/entity-row?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/entity-row.webp"><img src="previews/light/entity-row.webp" width="352" height="220" align="left" hspace="20" alt="Chat list item, drawn in use"></picture></a>

### Chat list item

One chat in the list, with its agent and state.

`npx shadcn@latest add https://cottoncandy.dev/r/entity-row.json`

[Try it](https://cottoncandy.dev/system/entity-row?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/entity-row/EntityRow.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/entity-row.md)

<br clear="all">

## Layout

<a href="https://cottoncandy.dev/system/card?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-card.webp"><img src="previews/light/core-card.webp" width="352" height="220" align="left" hspace="20" alt="Card, drawn in use"></picture></a>

### Card

A box that groups one item's details and actions.

`npx shadcn@latest add https://cottoncandy.dev/r/core-card.json`

[Try it](https://cottoncandy.dev/system/card?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/card/Card.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-card.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/card-header?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-card-header.webp"><img src="previews/light/core-card-header.webp" width="352" height="220" align="left" hspace="20" alt="Card header, drawn in use"></picture></a>

### Card header

A card's icon, title and detail in one row.

`npx shadcn@latest add https://cottoncandy.dev/r/core-card-header.json`

[Try it](https://cottoncandy.dev/system/card-header?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/card-header/CardHeader.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-card-header.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/card-footer?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-card-footer.webp"><img src="previews/light/core-card-footer.webp" width="352" height="220" align="left" hspace="20" alt="Card footer, drawn in use"></picture></a>

### Card footer

A card's note and buttons in one row.

`npx shadcn@latest add https://cottoncandy.dev/r/core-card-footer.json`

[Try it](https://cottoncandy.dev/system/card-footer?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/card-footer/CardFooter.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-card-footer.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/link-card?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/link-card.webp"><img src="previews/light/link-card.webp" width="352" height="220" align="left" hspace="20" alt="Link preview, drawn in use"></picture></a>

### Link preview

A pasted link with its title and picture, in a line, a row or a card.

`npx shadcn@latest add https://cottoncandy.dev/r/link-card.json`

[Try it](https://cottoncandy.dev/system/link-card?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/link-card/LinkCard.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/link-card.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/well?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-well.webp"><img src="previews/light/core-well.webp" width="352" height="220" align="left" hspace="20" alt="Inset card, drawn in use"></picture></a>

### Inset card

A sunken area in a card for code, arguments or a list.

`npx shadcn@latest add https://cottoncandy.dev/r/core-well.json`

[Try it](https://cottoncandy.dev/system/well?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/well/Well.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-well.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/plate?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-plate.webp"><img src="previews/light/core-plate.webp" width="352" height="220" align="left" hspace="20" alt="Icon tile, drawn in use"></picture></a>

### Icon tile

An icon on its own small tile, at the start of a row or a header.

`npx shadcn@latest add https://cottoncandy.dev/r/core-plate.json`

[Try it](https://cottoncandy.dev/system/plate?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/plate/Plate.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-plate.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/icon?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-icon.webp"><img src="previews/light/core-icon.webp" width="352" height="220" align="left" hspace="20" alt="Icon, drawn in use"></picture></a>

### Icon

Line icons in four sizes that match the text beside them.

`npx shadcn@latest add https://cottoncandy.dev/r/core-icon.json`

[Try it](https://cottoncandy.dev/system/icon?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/icon/Icon.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-icon.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/disclosure?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-disclosure.webp"><img src="previews/light/core-disclosure.webp" width="352" height="220" align="left" hspace="20" alt="Accordion, drawn in use"></picture></a>

### Accordion

A section that folds shut and opens in place.

`npx shadcn@latest add https://cottoncandy.dev/r/core-disclosure.json`

[Try it](https://cottoncandy.dev/system/disclosure?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/disclosure/Disclosure.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-disclosure.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/resizable-split?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-resizable-split.webp"><img src="previews/light/core-resizable-split.webp" width="352" height="220" align="left" hspace="20" alt="Resizable panels, drawn in use"></picture></a>

### Resizable panels

Two panels with a divider you drag.

`npx shadcn@latest add https://cottoncandy.dev/r/core-resizable-split.json`

[Try it](https://cottoncandy.dev/system/resizable-split?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/resizable-split/ResizableSplit.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-resizable-split.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/scroll-area?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-scroll-area.webp"><img src="previews/light/core-scroll-area.webp" width="352" height="220" align="left" hspace="20" alt="Scroll area, drawn in use"></picture></a>

### Scroll area

A scrolling area with a slim bar that shows when you need it.

`npx shadcn@latest add https://cottoncandy.dev/r/core-scroll-area.json`

[Try it](https://cottoncandy.dev/system/scroll-area?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/scroll-area/ScrollArea.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-scroll-area.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/separator?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-separator.webp"><img src="previews/light/core-separator.webp" width="352" height="220" align="left" hspace="20" alt="Divider, drawn in use"></picture></a>

### Divider

A thin line between groups.

`npx shadcn@latest add https://cottoncandy.dev/r/core-separator.json`

[Try it](https://cottoncandy.dev/system/separator?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/separator/Separator.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-separator.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/grow-row?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-grow-row.webp"><img src="previews/light/core-grow-row.webp" width="352" height="220" align="left" hspace="20" alt="Expand transition, drawn in use"></picture></a>

### Expand transition

Content that opens and closes smoothly to its own height.

`npx shadcn@latest add https://cottoncandy.dev/r/core-grow-row.json`

[Try it](https://cottoncandy.dev/system/grow-row?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/grow-row/GrowRow.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-grow-row.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/swap-slot?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-swap-slot.webp"><img src="previews/light/core-swap-slot.webp" width="352" height="220" align="left" hspace="20" alt="Slot switcher, drawn in use"></picture></a>

### Slot switcher

Swaps one thing for another in the same place without moving the page.

`npx shadcn@latest add https://cottoncandy.dev/r/core-swap-slot.json`

[Try it](https://cottoncandy.dev/system/swap-slot?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/swap-slot/SwapSlot.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-swap-slot.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/skip-link?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-skip-link.webp"><img src="previews/light/core-skip-link.webp" width="352" height="220" align="left" hspace="20" alt="Skip link, drawn in use"></picture></a>

### Skip link

Lets keyboard users jump straight to the main content.

`npx shadcn@latest add https://cottoncandy.dev/r/core-skip-link.json`

[Try it](https://cottoncandy.dev/system/skip-link?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/skip-link/SkipLink.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-skip-link.md)

<br clear="all">

<a href="https://cottoncandy.dev/system/announcer?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/core-announcer.webp"><img src="previews/light/core-announcer.webp" width="352" height="220" align="left" hspace="20" alt="Live announcer, drawn in use"></picture></a>

### Live announcer

Reads changes out to people using a screen reader.

`npx shadcn@latest add https://cottoncandy.dev/r/core-announcer.json`

[Try it](https://cottoncandy.dev/system/announcer?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/core/announcer/Announcer.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/core-announcer.md)

<br clear="all">

## Playful

<a href="https://cottoncandy.dev/components/daylight-switch?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/daylight-switch.webp"><img src="previews/light/daylight-switch.webp" width="352" height="220" align="left" hspace="20" alt="Day and night switch, drawn in use"></picture></a>

### Day and night switch

A light and dark switch: slide the moon away and the day comes up.

`npx shadcn@latest add https://cottoncandy.dev/r/daylight-switch.json`

[Try it](https://cottoncandy.dev/components/daylight-switch?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/daylight-switch/DaylightSwitch.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/daylight-switch.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/hold-button?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/hold-button.webp"><img src="previews/light/hold-button.webp" width="352" height="220" align="left" hspace="20" alt="Animated hold to confirm, drawn in use"></picture></a>

### Animated hold to confirm

Press and hold to confirm; let go early and nothing happens.

`npx shadcn@latest add https://cottoncandy.dev/r/hold-button.json`

[Try it](https://cottoncandy.dev/components/hold-button?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/hold-button/HoldButton.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/hold-button.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/plasma-slider?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/plasma-slider.webp"><img src="previews/light/plasma-slider.webp" width="352" height="220" align="left" hspace="20" alt="Plasma slider, drawn in use"></picture></a>

### Plasma slider

A slider whose light warms and cools with its value.

`npx shadcn@latest add https://cottoncandy.dev/r/plasma-slider.json`

[Try it](https://cottoncandy.dev/components/plasma-slider?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/plasma-slider/PlasmaSlider.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/plasma-slider.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/metronome?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/metronome.webp"><img src="previews/light/metronome.webp" width="352" height="220" align="left" hspace="20" alt="Metronome, drawn in use"></picture></a>

### Metronome

Keeps time from 40 to 208 beats a minute, with a light on every beat.

`npx shadcn@latest add https://cottoncandy.dev/r/metronome.json`

[Try it](https://cottoncandy.dev/components/metronome?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/metronome/Metronome.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/metronome.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/progress-button?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/progress-button.webp"><img src="previews/light/progress-button.webp" width="352" height="220" align="left" hspace="20" alt="Progress button, drawn in use"></picture></a>

### Progress button

A button that fills as its job gets done.

`npx shadcn@latest add https://cottoncandy.dev/r/progress-button.json`

[Try it](https://cottoncandy.dev/components/progress-button?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/progress-button/ProgressButton.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/progress-button.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/court-button?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/court-button.webp"><img src="previews/light/court-button.webp" width="352" height="220" align="left" hspace="20" alt="Animated submit button, drawn in use"></picture></a>

### Animated submit button

A send button that shoots a hoop while it waits.

`npx shadcn@latest add https://cottoncandy.dev/r/court-button.json`

[Try it](https://cottoncandy.dev/components/court-button?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/court-button/CourtButton.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/court-button.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/code-input?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/code-input.webp"><img src="previews/light/code-input.webp" width="352" height="220" align="left" hspace="20" alt="Animated code input, drawn in use"></picture></a>

### Animated code input

A one-time code in beads that merge when it is right and shake when it is wrong.

`npx shadcn@latest add https://cottoncandy.dev/r/code-input.json`

[Try it](https://cottoncandy.dev/components/code-input?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/code-input/CodeInput.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/code-input.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/filter-chips?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/filter-chips.webp"><img src="previews/light/filter-chips.webp" width="352" height="220" align="left" hspace="20" alt="Filter chips, drawn in use"></picture></a>

### Filter chips

Filters that split off as chips while the result count rolls.

`npx shadcn@latest add https://cottoncandy.dev/r/filter-chips.json`

[Try it](https://cottoncandy.dev/components/filter-chips?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/filter-chips/FilterChips.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/filter-chips.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/undo-toast?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/undo-toast.webp"><img src="previews/light/undo-toast.webp" width="352" height="220" align="left" hspace="20" alt="Undo toast, drawn in use"></picture></a>

### Undo toast

A message that comes out of the button you pressed, with Undo.

`npx shadcn@latest add https://cottoncandy.dev/r/undo-toast.json`

[Try it](https://cottoncandy.dev/components/undo-toast?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/undo-toast/UndoToast.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/undo-toast.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/drop-pill?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/drop-pill.webp"><img src="previews/light/drop-pill.webp" width="352" height="220" align="left" hspace="20" alt="File drop button, drawn in use"></picture></a>

### File drop button

A small drop zone that swallows a file and shows it uploading.

`npx shadcn@latest add https://cottoncandy.dev/r/drop-pill.json`

[Try it](https://cottoncandy.dev/components/drop-pill?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/drop-pill/DropPill.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/drop-pill.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/composer-attach?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/composer-attach.webp"><img src="previews/light/composer-attach.webp" width="352" height="220" align="left" hspace="20" alt="Drag to attach, drawn in use"></picture></a>

### Drag to attach

Drag a photo onto a message box and watch it dock.

`npx shadcn@latest add https://cottoncandy.dev/r/composer-attach.json`

[Try it](https://cottoncandy.dev/components/composer-attach?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/composer-attach/ComposerAttach.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/composer-attach.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/voice-composer?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/voice-composer.webp"><img src="previews/light/voice-composer.webp" width="352" height="220" align="left" hspace="20" alt="Voice composer, drawn in use"></picture></a>

### Voice composer

A message box you can talk into; your voice draws the line.

`npx shadcn@latest add https://cottoncandy.dev/r/voice-composer.json`

[Try it](https://cottoncandy.dev/components/voice-composer?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/voice-composer/VoiceComposer.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/voice-composer.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/record-button?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/record-button.webp"><img src="previews/light/record-button.webp" width="352" height="220" align="left" hspace="20" alt="Voice message recorder, drawn in use"></picture></a>

### Voice message recorder

Press the mic and it opens into a recorder that follows your voice.

`npx shadcn@latest add https://cottoncandy.dev/r/record-button.json`

[Try it](https://cottoncandy.dev/components/record-button?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/record-button/RecordButton.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/record-button.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/react-bubble?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/react-bubble.webp"><img src="previews/light/react-bubble.webp" width="352" height="220" align="left" hspace="20" alt="Message reactions, drawn in use"></picture></a>

### Message reactions

Press and hold a message to react to it.

`npx shadcn@latest add https://cottoncandy.dev/r/react-bubble.json`

[Try it](https://cottoncandy.dev/components/react-bubble?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/react-bubble/ReactBubble.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/react-bubble.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/read-receipts?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/read-receipts.webp"><img src="previews/light/read-receipts.webp" width="352" height="220" align="left" hspace="20" alt="Read receipts, drawn in use"></picture></a>

### Read receipts

Sent, delivered, then the faces of the people who read it.

`npx shadcn@latest add https://cottoncandy.dev/r/read-receipts.json`

[Try it](https://cottoncandy.dev/components/read-receipts?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/read-receipts/ReadReceipts.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/read-receipts.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/swipe-reply?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/swipe-reply.webp"><img src="previews/light/swipe-reply.webp" width="352" height="220" align="left" hspace="20" alt="Swipe to reply, drawn in use"></picture></a>

### Swipe to reply

Drag a message aside to reply to it.

`npx shadcn@latest add https://cottoncandy.dev/r/swipe-reply.json`

[Try it](https://cottoncandy.dev/components/swipe-reply?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/swipe-reply/SwipeReply.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/swipe-reply.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/flap-counter?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/flap-counter.webp"><img src="previews/light/flap-counter.webp" width="352" height="220" align="left" hspace="20" alt="Split-flap counter, drawn in use"></picture></a>

### Split-flap counter

A split-flap counter for a number worth celebrating.

`npx shadcn@latest add https://cottoncandy.dev/r/flap-counter.json`

[Try it](https://cottoncandy.dev/components/flap-counter?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/flap-counter/FlapCounter.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/flap-counter.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/flap-picker?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/flap-picker.webp"><img src="previews/light/flap-picker.webp" width="352" height="220" align="left" hspace="20" alt="Random name picker, drawn in use"></picture></a>

### Random name picker

Photo flaps that spin through a team and land on someone.

`npx shadcn@latest add https://cottoncandy.dev/r/flap-picker.json`

[Try it](https://cottoncandy.dev/components/flap-picker?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/flap-picker/FlapPicker.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/flap-picker.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/people-deck?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/people-deck.webp"><img src="previews/light/people-deck.webp" width="352" height="220" align="left" hspace="20" alt="People deck, drawn in use"></picture></a>

### People deck

Portrait cards you swipe through, one at a time.

`npx shadcn@latest add https://cottoncandy.dev/r/people-deck.json`

[Try it](https://cottoncandy.dev/components/people-deck?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/people-deck/PeopleDeck.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/people-deck.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/join-pile?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/join-pile.webp"><img src="previews/light/join-pile.webp" width="352" height="220" align="left" hspace="20" alt="New member counter, drawn in use"></picture></a>

### New member counter

New members land on a pile of instant photos.

`npx shadcn@latest add https://cottoncandy.dev/r/join-pile.json`

[Try it](https://cottoncandy.dev/components/join-pile?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/join-pile/JoinPile.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/join-pile.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/discovery-field?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/discovery-field.webp"><img src="previews/light/discovery-field.webp" width="352" height="220" align="left" hspace="20" alt="Nearby devices loader, drawn in use"></picture></a>

### Nearby devices loader

A field of dots that gathers into the people and devices nearby.

`npx shadcn@latest add https://cottoncandy.dev/r/discovery-field.json`

[Try it](https://cottoncandy.dev/components/discovery-field?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/discovery-field/DiscoveryField.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/discovery-field.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/segment-meter?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/segment-meter.webp"><img src="previews/light/segment-meter.webp" width="352" height="220" align="left" hspace="20" alt="Usage meter, drawn in use"></picture></a>

### Usage meter

Units counted out as small lamps that warm up one by one.

`npx shadcn@latest add https://cottoncandy.dev/r/segment-meter.json`

[Try it](https://cottoncandy.dev/components/segment-meter?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/segment-meter/SegmentMeter.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/segment-meter.md)

<br clear="all">

<a href="https://cottoncandy.dev/components/ripple-grid?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/ripple-grid.webp"><img src="previews/light/ripple-grid.webp" width="352" height="220" align="left" hspace="20" alt="Dot grid loader, drawn in use"></picture></a>

### Dot grid loader

A loader: a field of small marks that breathes outward.

`npx shadcn@latest add https://cottoncandy.dev/r/ripple-grid.json`

[Try it](https://cottoncandy.dev/components/ripple-grid?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/ripple-grid/RippleGrid.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/ripple-grid.md)

<br clear="all">

## Illustrations

<a href="https://cottoncandy.dev/illustrations/empty/no-results?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/no-results-figure.webp"><img src="previews/light/no-results-figure.webp" width="352" height="220" align="left" hspace="20" alt="No results, drawn in use"></picture></a>

### No results

Empty rows under a magnifying glass, for a search with no match.

`npx shadcn@latest add https://cottoncandy.dev/r/no-results-figure.json`

[Try it](https://cottoncandy.dev/illustrations/empty/no-results?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/no-results-figure/NoResultsFigure.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/no-results-figure.md)

<br clear="all">

<a href="https://cottoncandy.dev/illustrations/wins/all-caught-up?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/all-caught-up-figure.webp"><img src="previews/light/all-caught-up-figure.webp" width="352" height="220" align="left" hspace="20" alt="All caught up, drawn in use"></picture></a>

### All caught up

Read notifications in a neat pile, for an empty inbox.

`npx shadcn@latest add https://cottoncandy.dev/r/all-caught-up-figure.json`

[Try it](https://cottoncandy.dev/illustrations/wins/all-caught-up?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/all-caught-up-figure/AllCaughtUpFigure.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/all-caught-up-figure.md)

<br clear="all">

<a href="https://cottoncandy.dev/illustrations/agents/new-chat?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/new-chat-figure.webp"><img src="previews/light/new-chat-figure.webp" width="352" height="220" align="left" hspace="20" alt="New chat, drawn in use"></picture></a>

### New chat

Blank speech cards and a send key, for a first chat.

`npx shadcn@latest add https://cottoncandy.dev/r/new-chat-figure.json`

[Try it](https://cottoncandy.dev/illustrations/agents/new-chat?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/new-chat-figure/NewChatFigure.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/new-chat-figure.md)

<br clear="all">

<a href="https://cottoncandy.dev/illustrations/shop/empty-cart?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/empty-cart-figure.webp"><img src="previews/light/empty-cart-figure.webp" width="352" height="220" align="left" hspace="20" alt="Empty cart, drawn in use"></picture></a>

### Empty cart

An open paper bag, for a basket with nothing in it.

`npx shadcn@latest add https://cottoncandy.dev/r/empty-cart-figure.json`

[Try it](https://cottoncandy.dev/illustrations/shop/empty-cart?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/empty-cart-figure/EmptyCartFigure.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/empty-cart-figure.md)

<br clear="all">

<a href="https://cottoncandy.dev/illustrations/empty/drop-files?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/drop-files-figure.webp"><img src="previews/light/drop-files-figure.webp" width="352" height="220" align="left" hspace="20" alt="Drop files here, drawn in use"></picture></a>

### Drop files here

A drop pad with two sheets above it, for an empty upload.

`npx shadcn@latest add https://cottoncandy.dev/r/drop-files-figure.json`

[Try it](https://cottoncandy.dev/illustrations/empty/drop-files?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/drop-files-figure/DropFilesFigure.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/drop-files-figure.md)

<br clear="all">

<a href="https://cottoncandy.dev/illustrations/working/uploading?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/uploading-figure.webp"><img src="previews/light/uploading-figure.webp" width="352" height="220" align="left" hspace="20" alt="Uploading files, drawn in use"></picture></a>

### Uploading files

A lift panel with its up button lit, for an upload under way.

`npx shadcn@latest add https://cottoncandy.dev/r/uploading-figure.json`

[Try it](https://cottoncandy.dev/illustrations/working/uploading?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/uploading-figure/UploadingFigure.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/uploading-figure.md)

<br clear="all">

<a href="https://cottoncandy.dev/illustrations/status/upload-done?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/upload-done-figure.webp"><img src="previews/light/upload-done-figure.webp" width="352" height="220" align="left" hspace="20" alt="Upload complete, drawn in use"></picture></a>

### Upload complete

A cloud with a tick, for a finished upload.

`npx shadcn@latest add https://cottoncandy.dev/r/upload-done-figure.json`

[Try it](https://cottoncandy.dev/illustrations/status/upload-done?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/upload-done-figure/UploadDoneFigure.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/upload-done-figure.md)

<br clear="all">

<a href="https://cottoncandy.dev/illustrations/account/check-email?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/check-email-figure.webp"><img src="previews/light/check-email-figure.webp" width="352" height="220" align="left" hspace="20" alt="Check your inbox, drawn in use"></picture></a>

### Check your inbox

An open envelope with a code inside, for a sign-in step.

`npx shadcn@latest add https://cottoncandy.dev/r/check-email-figure.json`

[Try it](https://cottoncandy.dev/illustrations/account/check-email?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/check-email-figure/CheckEmailFigure.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/check-email-figure.md)

<br clear="all">

<a href="https://cottoncandy.dev/illustrations/account/setup-workspace?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/setup-workspace-figure.webp"><img src="previews/light/setup-workspace-figure.webp" width="352" height="220" align="left" hspace="20" alt="Set up your workspace, drawn in use"></picture></a>

### Set up your workspace

Three steps, the first one done, for setting up.

`npx shadcn@latest add https://cottoncandy.dev/r/setup-workspace-figure.json`

[Try it](https://cottoncandy.dev/illustrations/account/setup-workspace?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/setup-workspace-figure/SetupWorkspaceFigure.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/setup-workspace-figure.md)

<br clear="all">

<a href="https://cottoncandy.dev/illustrations/working/thinking?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/thinking-figure.webp"><img src="previews/light/thinking-figure.webp" width="352" height="220" align="left" hspace="20" alt="AI thinking, drawn in use"></picture></a>

### AI thinking

A light bulb on its stand, for work in progress.

`npx shadcn@latest add https://cottoncandy.dev/r/thinking-figure.json`

[Try it](https://cottoncandy.dev/illustrations/working/thinking?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/thinking-figure/ThinkingFigure.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/thinking-figure.md)

<br clear="all">

<a href="https://cottoncandy.dev/illustrations/status/offline?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/offline-figure.webp"><img src="previews/light/offline-figure.webp" width="352" height="220" align="left" hspace="20" alt="No connection, drawn in use"></picture></a>

### No connection

An aerial with its signal gone, for no connection.

`npx shadcn@latest add https://cottoncandy.dev/r/offline-figure.json`

[Try it](https://cottoncandy.dev/illustrations/status/offline?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/offline-figure/OfflineFigure.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/offline-figure.md)

<br clear="all">

<a href="https://cottoncandy.dev/illustrations/status/not-found?utm_source=github&amp;utm_medium=readme"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/dark/not-found-figure.webp"><img src="previews/light/not-found-figure.webp" width="352" height="220" align="left" hspace="20" alt="Page not found, drawn in use"></picture></a>

### Page not found

A chain with a broken link, for a missing page.

`npx shadcn@latest add https://cottoncandy.dev/r/not-found-figure.json`

[Try it](https://cottoncandy.dev/illustrations/status/not-found?utm_source=github&utm_medium=readme) &ensp; [Read the source](components/mu/system/not-found-figure/NotFoundFigure.tsx) &ensp; [Props and keyboard](https://cottoncandy.dev/md/not-found-figure.md)

<br clear="all">

## Shared parts

These arrive by themselves with the pieces that stand on them. You never add one by hand.

`core-action` &ensp; `core-answer` &ensp; `core-answer-card` &ensp; `core-area-menu` &ensp; `core-cell-clip` &ensp; `core-cell-plan` &ensp; `core-chart` &ensp; `core-chat-data` &ensp; `core-col-filter` &ensp; `core-col-tally` &ensp; `core-cut` &ensp; `core-data-hue` &ensp; `core-dates` &ensp; `core-day-words` &ensp; `core-figure` &ensp; `core-filter` &ensp; `core-float` &ensp; `core-fold` &ensp; `core-format` &ensp; `core-glide` &ensp; `core-held` &ensp; `core-input` &ensp; `core-join` &ensp; `core-keys` &ensp; `core-lanes` &ensp; `core-language` &ensp; `core-light` &ensp; `core-motion` &ensp; `core-move-history` &ensp; `core-orb` &ensp; `core-reorder` &ensp; `core-screen` &ensp; `core-settle` &ensp; `core-shade` &ensp; `core-states` &ensp; `core-table-lines` &ensp; `core-table-more` &ensp; `core-table-picks` &ensp; `core-table-tree` &ensp; `core-tints` &ensp; `core-tokens` &ensp; `core-unseen` &ensp; `foundation`

The same list for a script to read: [catalog.json](catalog.json).
