<h1><picture><source media="(prefers-color-scheme: dark)" srcset="previews/brand/mark-night.svg"><img src="previews/brand/mark-day.svg" width="34" height="40" align="top" alt=""></picture> CottonCandy</h1>

**Free React components for apps that people and AI agents use together.** Add a piece with one command and its TypeScript is yours to change. MIT licensed, no account needed.

[Website](https://cottoncandy.dev) &ensp; [Components](https://cottoncandy.dev/system/components) &ensp; [Docs](https://cottoncandy.dev/docs) &ensp; [Install](#add-a-piece) &ensp; [Pro](#pro)

<a href="LICENSE"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/badges/licence-night.svg"><img src="previews/badges/licence-day.svg" width="90" height="30" alt="Licence MIT"></picture></a> <a href="https://react.dev"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/badges/react-night.svg"><img src="previews/badges/react-day.svg" width="71" height="30" alt="React 19"></picture></a> <a href="https://tailwindcss.com"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/badges/tailwind-night.svg"><img src="previews/badges/tailwind-day.svg" width="105" height="30" alt="Tailwind CSS 4"></picture></a> <a href="tsconfig.json"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/badges/typescript-night.svg"><img src="previews/badges/typescript-day.svg" width="143" height="30" alt="Written in TypeScript"></picture></a> <a href="https://ui.shadcn.com/docs/cli"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/badges/shadcn-night.svg"><img src="previews/badges/shadcn-day.svg" width="134" height="30" alt="Installs with shadcn"></picture></a> <a href="CATALOG.md"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/badges/pieces-night.svg"><img src="previews/badges/pieces-day.svg" width="112" height="30" alt="Free pieces 129"></picture></a>

<p><picture>
  <source media="(min-width: 600px) and (prefers-color-scheme: dark)" srcset="previews/page/orders-desk-night.webp">
  <source media="(prefers-color-scheme: dark)" srcset="previews/page/orders-phone-night.webp">
  <source media="(max-width: 599px)" srcset="previews/page/orders-phone-day.webp">
  <img src="previews/page/orders-desk-day.webp" width="1024" alt="An orders screen for a small shop. On the left: a workspace switcher, five places, three agents and the signed-in person. On the right: a chart of boxes sold by three shops, a ring showing 71 percent packed, a filter that keeps orders over 60 pounds, and a table of five orders with their status and amounts. Each piece carries a number that matches the key below.">
</picture></p>

**Every piece in this picture is free, and its source is in this repository.** The whole screen is yours to copy too: [OrdersScreen.tsx](examples/OrdersScreen.tsx) and its [stylesheet](examples/orders-screen.css).

①&nbsp;[Top&nbsp;bar](components/mu/system/blocks/top-bar-block) &ensp; ②&nbsp;[Area&nbsp;chart](components/mu/system/mu-area-chart) &ensp; ③&nbsp;[Progress&nbsp;ring](components/mu/system/mu-progress-ring) &ensp; ④&nbsp;[Filter&nbsp;bar](components/mu/system/filter-bar) &ensp; ⑤&nbsp;[Data&nbsp;table](components/mu/system/data-table) &ensp; ⑥&nbsp;[Workspace&nbsp;switcher](components/mu/system/workspace-switcher) &ensp; ⑦&nbsp;[Entity&nbsp;row](components/mu/system/entity-row) &ensp; ⑧&nbsp;[User&nbsp;menu](components/mu/system/user-menu) &ensp; and, on a phone, ⑨&nbsp;[Tab&nbsp;bar](components/mu/system/tab-bar)

## Add a piece

In a React app with Tailwind CSS 4 and shadcn set up:

```bash
npx shadcn@latest add https://cottoncandy.dev/r/data-table.json
```

The data table lands in `components/mu/system/data-table`, with the parts it stands on in `components/mu/system/core`. Import it from there:

```tsx
import { DataTable } from "@/components/mu/system/data-table/DataTable";
```

To add pieces by name, put this in your `components.json` once:

```json
"registries": { "@cottoncandy": "https://cottoncandy.dev/r/{name}.json" }
```

```bash
npx shadcn@latest add @cottoncandy/data-table
```
