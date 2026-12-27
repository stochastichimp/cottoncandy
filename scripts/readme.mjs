// Writes README.md and its small drawn badges from catalog.json and the scenes in scripts/pictures/scenes.mjs.
//   node scripts/readme.mjs      build-free.mjs also runs it, after it has written catalog.json
// Stops if a piece a picture shows isn't free, or if a scene uses a file no free piece brings.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { SCENES } from "./pictures/scenes.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const BASE = "https://cottoncandy.dev";
/* a link to the website says it came from here; never on /r/, /md/ or llms.txt, which tools read */
const web = (url) => { const [page, hash] = url.split("#"); return `${page}?utm_source=github&utm_medium=readme${hash ? `#${hash}` : ""}`; };
const at = (p) => path.join(ROOT, p);
const catalog = JSON.parse(readFileSync(at("catalog.json"), "utf8"));
const by = new Map(catalog.map((e) => [e.id, e]));
const listed = catalog.filter((e) => e.group !== "Shared dependencies");

/* ── "The numbered pieces are free" is checked, never only said ── */
const owned = new Set(catalog.flatMap((e) => e.files));
const brings = new Map();
for (const e of catalog) for (const f of e.files) brings.set(f, e.id);
const resolve = (p) => ["", ".tsx", ".ts", ".css", "/index.ts"].map((x) => p + x).find((p) => existsSync(at(p)) && statSync(at(p)).isFile());
for (const [name, scene] of Object.entries(SCENES)) {
  for (const m of scene.marks) if (!by.has(m.id)) throw new Error(`STOP: ${name} marks ${m.id}, which is not in the free catalogue`);
  if (!scene.file) continue; // Pro's own picture, marked so
  const src = readFileSync(at(scene.file), "utf8");
  const uses = new Set();
  for (const [, from] of src.matchAll(/from\s+"([^"]+)"/g)) {
    if (from === "react") continue;
    const f = from.startsWith("@/") && resolve(from.slice(2));
    if (!f || !owned.has(f)) throw new Error(`STOP: ${scene.file} uses ${from}, which no free piece brings`);
    uses.add(brings.get(f));
  }
  /* and a marked piece must really be in the scene */
  for (const m of scene.marks) if (!uses.has(m.id)) throw new Error(`STOP: ${name} marks ${m.id}, but ${scene.file} doesn't use it`);
  /* one command must bring everything the scene stands on, and name nothing twice */
  if (scene.needs) {
    const comes = new Set(), walk = (id) => comes.has(id) || (comes.add(id), by.get(id).requires.forEach(walk));
    scene.needs.forEach(walk);
    for (const id of uses) if (!comes.has(id)) throw new Error(`STOP: ${scene.file} uses ${id}, which its command doesn't bring`);
  }
}

/* ── badges: ours, one quiet grey, day and night; 24 tall in 30, so rows of them stand apart on a phone ── */
/* the day the pieces were last brought up to date: build-free.mjs hands it on */
const UPDATED = process.env.UPDATED ?? new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const pk = JSON.parse(readFileSync(at("package.json"), "utf8"));
const major = (n) => (pk.dependencies[n] ?? pk.devDependencies[n]).match(/\d+/)[0];
/* `room`: each word's width in the system face at 12px, measured; textLength holds it to that on every machine */
const BADGES = [
  { id: "licence", label: "Licence", value: "MIT", href: "LICENSE", room: [44, 22] },
  { id: "react", label: "React", value: major("react"), href: "https://react.dev", room: [32.5, 14.5] },
  { id: "tailwind", label: "Tailwind CSS", value: major("tailwindcss"), href: "https://tailwindcss.com", room: [73, 8] },
  { id: "shadcn", label: "Installs with", value: "shadcn", href: "https://ui.shadcn.com/docs/cli", room: [67, 43] },
  { id: "updated", label: "Updated", value: UPDATED.replace(/([A-Z][a-z]{2})[a-z]*/, "$1"), href: "CHANGELOG.md", room: [48.7, UPDATED.startsWith("0") || UPDATED.indexOf(" ") > 1 ? 75.8 : 68] },
  { id: "pieces", label: "Free pieces", value: String(listed.length), href: "CATALOG.md", room: [65.5, 7.4 * String(listed.length).length] },
];
mkdirSync(at("previews/badges"), { recursive: true });
for (const b of BADGES) {
  const [l, v] = b.room;
  const w = Math.ceil(10 + l + 4 + v + 10);
  b.w = w;
  for (const [sky, line, quiet, ink] of [["day", "#d5d3da", "#5f5b66", "#16151a"], ["night", "#3a3740", "#a19da8", "#f4f3f6"]])
    writeFileSync(at(`previews/badges/${b.id}-${sky}.svg`), `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="30" viewBox="0 -3 ${w} 30" font-family="-apple-system,BlinkMacSystemFont,'Segoe UI','Noto Sans',Helvetica,Arial,sans-serif" font-size="12"><rect x=".5" y=".5" width="${w - 1}" height="23" rx="11.5" fill="none" stroke="${line}"/><text x="10" y="16.2" textLength="${l}" fill="${quiet}">${b.label}</text><text x="${14 + l}" y="16.2" textLength="${v}" font-weight="600" fill="${ink}">${b.value}</text></svg>\n`);
}
const badge = (b) => `<a href="${b.href}"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/badges/${b.id}-night.svg"><img src="previews/badges/${b.id}-day.svg" width="${b.w}" height="30" alt="${b.label} ${b.value}"></picture></a>`;

/* a scene's picture: the whole window on a wide screen, the phone's own layout on a phone, day and night. The wide night
   source comes first: where GitHub forces a theme, it is the one that must win */
const scenePic = (name, alt) => {
  const phone = SCENES[name].size.phone ? "phone" : "desk";
  const f = (form, sky) => `previews/page/${name}-${form === "phone" ? phone : form}-${sky}.webp`;
  return `<p><picture>
  <source media="(min-width: 600px) and (prefers-color-scheme: dark)" srcset="${f("desk", "night")}">
  <source media="(prefers-color-scheme: dark)" srcset="${f("phone", "night")}">
  <source media="(max-width: 599px)" srcset="${f("phone", "day")}">
  <img src="${f("desk", "day")}" width="1024" alt="${alt}">
</picture></p>`;
};
const ROUND = "⓪①②③④⑤⑥⑦⑧⑨";
const folder = (e) => path.dirname(e.files[0]);
const one = (id, n) => `${ROUND[n]}&nbsp;[${by.get(id).name.replaceAll(" ", "&nbsp;")}](${folder(by.get(id))})`;
const key = (name) => SCENES[name].marks.filter((m) => m.on !== "phone").map((m) => one(m.id, m.n)).join(" &ensp; ");

const link = (id) => `[${by.get(id).name}](${web(by.get(id).demo)})`;
const slug = (s) => s.toLowerCase().replaceAll(" ", "-");
const groups = [...new Set(listed.map((e) => e.group))];
const needs = (name) => SCENES[name].needs ?? SCENES[name].marks.map((m) => m.id);
const command = (name) => `npx shadcn@latest add ${needs(name).map((id) => `${BASE}/r/${id}.json`).join(" ")}`;
const set = (name) => `\`\`\`bash\n${command(name)}\n\`\`\`\n\nBrings ${SCENES[name].needs.map(link).join(", ")}. The screen is [${path.basename(SCENES[name].file)}](${SCENES[name].file}), with its [stylesheet](examples/screens.css).`;

/* how many files one command brings, with everything it stands on; `after` is what the project already has */
const filesOf = (ids, seen = new Set()) => { const walk = (id) => seen.has(id) || (seen.add(id), by.get(id).requires.forEach(walk)); ids.forEach(walk); return new Set([...seen].flatMap((id) => by.get(id).files)); };
const count = (id, after = []) => { const had = after.length ? filesOf(after) : new Set(); return [...filesOf([id])].filter((f) => !had.has(f)).length; };

/* the packages the pieces bring, and how many pieces carry their own words */
const PACKAGES = [...new Set(catalog.flatMap((e) => e.packages.map((p) => p.replace(/(?<=.)@.*$/, ""))))].map((p) => `\`${p}\``).join(", ").replace(/, ([^,]*)$/, " and $1");
const WORDED = listed.filter((e) => e.files.some((f) => f.endsWith("/words/ja.ts"))).length;

const LOOPS = [
  ["daylight-switch", "The day and night switch: a pointer presses it, the moon rolls away and the day comes up, then night returns"],
  ["hold-button", "The hold button: a pointer holds it, light rises inside it, and it says Sent"],
  ["plasma-slider", "The plasma slider: a pointer drags it from 80 percent down and back, and its light cools and warms"],
  ["undo-toast", "The undo toast: a pointer presses Packed, an order folds away and a message drops out of the button. Undo brings the order back"],
];
const loop = ([id, alt]) => `<a href="${web(by.get(id).demo).replace("&", "&amp;")}"><picture><source media="(prefers-color-scheme: dark)" srcset="previews/loops/${id}-night.webp"><img src="previews/loops/${id}-day.webp" width="412" height="300" alt="${alt}"></picture></a>`;

const JOBS = [
  ["Run an action", ["core-key", "hold-button", "core-toolbar"]],
  ["Ask for a word, a code or a file", ["core-field", "core-otp-field", "core-file-pick"]],
  ["Ask for a number, a day or a time", ["core-number-field", "core-date-field", "core-time-field", "core-calendar"]],
  ["Offer a choice", ["core-select", "core-combobox", "core-radio-group", "core-segmented"]],
  ["Show many things at once", ["data-table", "filter-bar", "core-list"]],
  ["Show money and logged time", ["money-amount", "paper-page", "timer-control", "time-entry-row"]],
  ["Say what just happened", ["core-toast", "banner", "undo-toast"]],
  ["Ask before going on", ["core-dialog", "core-sheet", "danger-zone-block"]],
  ["Show how far along something is", ["core-progress", "mu-progress-ring", "progress-button"]],
  ["Fill an empty page", ["empty-view", "no-results-figure", "new-chat-figure"]],
  ["Move people round the app", ["sidebar-block", "top-bar-block", "tab-bar", "core-tabs"]],
  ["Show who, or which agent", ["core-avatar", "entity-row"]],
  ["Let an agent ask first", ["mu-approval-card", "approvals-block"]],
  ["Show what an agent is doing", ["tasks-block", "mu-plan-list"]],
  ["Give an agent a job", ["mu-prompt-composer", "voice-composer"]],
];

const fence = (lang, code) => `\`\`\`${lang}\n${code}\n\`\`\``;
/* every answer here was tried in a new app before it was written down */
const PROBLEMS = [
  ["shadcn asks to create a components.json", `It does that in a project where shadcn isn't set up yet. Say yes, or set it up first and add the piece again:\n\n${fence("bash", "npx shadcn@latest init")}`],
  ["Unknown registry @cottoncandy", `shadcn doesn't know our short names in this project yet. [Tell it once](#short-names), or use the piece's full address, which needs no setup.`],
  ["Cannot find module \"@/components/…\", or a folder called @ appears", `Your project doesn't know what \`@\` stands for. Delete that folder if you have it, then name \`@\` in \`tsconfig.json\`, and in Vite to \`tsconfig.app.json\` and \`vite.config.ts\` too:\n\n${fence("json", `"compilerOptions": {\n  "paths": { "@/*": ["./src/*"] }\n}`)}\n\n${fence("ts", `resolve: { alias: { "@": path.resolve(__dirname, "./src") } }`)}\n\nNext.js without a \`src\` folder uses \`"./*"\`. Then add the piece again. A new app made with \`shadcn init\` has all of this already.`],
  ["A piece has no colours, or the wrong ones", `App pieces wear your theme when it sets \`--card\`, \`--foreground\` and \`--background\`. Without all three they wear our own colours. Check two things:\n\n- Your theme's colours are whole colours, such as \`oklch(…)\`, \`hsl(…)\` or a hex. Bare numbers such as \`0 0% 100%\`, from older shadcn themes, can't be read. Wrap them in \`hsl(…)\`.\n- Your page isn't changing \`--mu-\` names by hand.\n\nTo see a piece in our colours, put \`data-mu-surface="ours"\` on it or around it.`],
  ["Dark mode doesn't switch", `Put \`class="dark"\` on \`<html>\`. That is what shadcn's own theme switches on, and our pieces follow it. With next-themes, use \`<ThemeProvider attribute="class">\`. They don't follow the device by themselves, because your app may not. If your theme switches on \`data-theme="dark"\` instead, they follow that too.`],
  ["Tailwind classes do nothing", `Pieces need Tailwind CSS 4. Your main CSS file should start with \`@import "tailwindcss";\`, and your app should load that file. If Tailwind is told where to look with \`source(…)\`, make sure \`components/mu\` is inside that place.`],
  ["Event handlers cannot be passed to Client Component props", `Next.js says this when a server page hands a piece a function. Put \`"use client";\` at the top of the file that does it, or move that part into a small file of its own.`],
  ["My shadcn style isn't the same as yours", `It doesn't matter. Our pieces don't use your shadcn components, so any style, icon set or base works beside them.`],
  ["I changed a piece. How do I update it without losing that?", `Commit first. Then look at the difference with \`--diff\` and the file's name, accept the new files with \`--overwrite\`, and put your change back from git. To need this less often, change a piece from outside: through its props, its \`labels\`, \`className\` or [your theme](#make-it-yours).`],
  ["Can I use it with React 18, or the Next.js Pages Router?", `Not with React 18: pieces need React ${major("react")}. The Pages Router isn't something we check. A plain button did build there in Next.js 16 when we tried, but the App Router and Vite are what we test and fix.`],
];

const CONTENTS = ["Add a piece", "With your coding agent", "Start from what you're building", "Why use it", "Press these", "Set up", "Use one", "Make it yours", "What we hold every piece to", "Every piece", "When something doesn't work", "Updates", "Pro", "Join in"]
  .map((h) => `[${h}](#${slug(h).replaceAll("'", "")})`).join(" &ensp; ");

const top = `<h1><picture><source media="(prefers-color-scheme: dark)" srcset="previews/brand/logo-night.svg"><img src="previews/brand/logo-day.svg" width="220" height="48" alt="CottonCandy"></picture></h1>

**Free React components for apps that people and AI agents use together.** Add a piece with one command and its TypeScript is yours to change. MIT licensed, no account needed.

[Website](${web(BASE)}) &ensp; [Components](${web(`${BASE}/system/components`)}) &ensp; [Docs](${web(`${BASE}/docs`)}) &ensp; [Install](#add-a-piece) &ensp; [Pro](#pro)

${BADGES.map(badge).join(" ")}

${fence("bash", `npx shadcn@latest add ${BASE}/r/data-table.json`)}

That puts in the table at number 5: rows you sort, tick and act on, and a list on a phone. It needs a React app with Tailwind CSS 4 and shadcn set up. No app yet? [Start here](#set-up).

${scenePic("orders", "An orders screen for a small shop. On the left: a workspace switcher, five places, three agents with robot faces and the signed-in person. On the right: a chart of boxes sold by three shops, a ring showing 71 percent packed, a filter that keeps orders over 60 pounds, and a table of five orders with their status and amounts. Each piece carries a number that matches the key below.")}

**The numbered pieces are free, and their source is in this repository.** The whole screen is yours to copy too: [OrdersScreen.tsx](examples/OrdersScreen.tsx) and its [stylesheet](examples/orders-screen.css).

${key("orders")} &ensp; and, on a phone, ${one("tab-bar", 9)}

<details>
<summary>Add everything in this picture</summary>

${fence("bash", command("orders"))}

</details>

**Building something like this later?** Star the page and it stays in your list of stars. It also helps other people who build with agents find a free set.

${CONTENTS}

## Add a piece

In a React app with Tailwind CSS 4 and shadcn set up ([start here](#set-up) if yours isn't yet):

\`\`\`bash
npx shadcn@latest add ${BASE}/r/sidebar-block.json
\`\`\`

Then paste this into a page, such as \`app/page.tsx\`, and you have a chat to look at:

\`\`\`tsx
${readFileSync(at("examples/FirstChat.tsx"), "utf8").trimEnd()}
\`\`\`

The sidebar lands in \`components/mu/system/blocks/sidebar-block\`, with the parts it stands on in \`components/mu/system/core\`. The first piece brings the parts they all share, so this one is ${count("sidebar-block")} files. After that a piece adds only what is new: the data table is ${count("data-table", ["sidebar-block"])} more. Every piece below comes the same way. Only its name changes.

For a whole chat screen, with a page beside the sidebar and a box to type or speak in, copy [AgentChats.tsx](examples/AgentChats.tsx) and its [stylesheet](examples/agent-chats.css). Your own agent answers in \`onSend\`.

<details>
<summary>Add everything it uses</summary>

${fence("bash", command("agents"))}

</details>

## With your coding agent

Cursor, VS Code, Codex and other coding agents can look through the pieces and add them for you, using shadcn's own MCP server. Two lines, once per project:

\`\`\`bash
npx shadcn@latest registry add @cottoncandy=${BASE}/r/{name}.json
npx shadcn@latest mcp init --client cursor    # or vscode, codex
\`\`\`

For Codex the second line prints what to paste into its settings. The others are set up at once; restart your agent so it sees them. Then ask in plain words:

> Show me what @cottoncandy has for an app with agents. Add the sidebar, and list our own agents and their chats in it.

- **Rules.** [cottoncandy.dev/md/rules.md](${BASE}/md/rules.md) tells an agent how to use and restyle the pieces without breaking them. Add the address to your project's \`AGENTS.md\`.
- **An index.** [cottoncandy.dev/llms.txt](${BASE}/llms.txt) lists every piece in one short file, each with a link to its own page.

## Start from what you're building

A small app that runs as it is, and four screens people build in almost every app. Each picture here is made only of free pieces. One command brings the pieces; the screen that puts them together is in [examples](examples), yours to copy.

### A task app for you and your agents

One list, whoever does the job. An agent stops and asks, you say yes or answer, and it goes on. It works at once, with four sample agents.

\`\`\`bash
npx shadcn@latest add ${BASE}/r/agent-tasks-app.json
\`\`\`

\`\`\`tsx
${readFileSync(at("examples/FirstTasks.tsx"), "utf8").trimEnd()}
\`\`\`

Your own agents come in through \`agents\`, in the shape \`sample-agents.ts\` shows. Three links at its side go to pages of Pro; \`links={false}\` takes them out. [Try it](${web(by.get("agent-tasks-app").demo)}), or take its parts one at a time: ${["app-frame-block", "tasks-block", "approvals-block", "mu-approval-card", "mu-prompt-composer"].map(link).join(", ")}.

### A dashboard

The screen at the top of this page: two charts, a filter and a table, beside the places and agents of the app. It is [OrdersScreen.tsx](examples/OrdersScreen.tsx), with its [stylesheet](examples/orders-screen.css).

### A settings area

People find a setting by its name, change it in place, and see that it saved.

${scenePic("settings", "A settings window. A sidebar switches between your own settings and the workspace's, with a search field and six pages. The Profile page shows a photo, a name, an email, a time zone changed to Madrid and a language, with a bar that says 1 unsaved change, Discard and Save.")}

${set("settings")}

### A list people search and sort

Type to narrow it, add a filter, sort by any column, tick rows and act on them together. On a phone the rows become a list.

${scenePic("customers", "A customers window with a search field, a filter that keeps people who spent over 400 pounds, and a table of seven customers with their shops, cities and totals. Two are ticked, and the bar above the table offers Write to them and Export.")}

${set("customers")}

### Signing in and first days

The code from the email, a password that says how strong it is, and a short list for day one.

${scenePic("first-days", "Three cards. Check your email: a drawing of an open envelope over a six-digit code, half typed. About you: a photo, a password marked strong with three rules met, and a Save and go on button. Your first day: a checklist with two of eight ticked.")}

${set("first-days")}

Need the next step, with whole conversations, runs you can follow and finished screens? Those, and larger apps, are in [Pro](#pro).

## Why use it

- **The awkward moments are built in.** The data table already has its empty, no match, loading and failed states. A button already knows how to look busy, done or refused.
- **It wears your theme.** Pieces read the colours and corners your shadcn theme already has, by day and by night.
- **It is ready for agents.** There are approvals, plans and task lists, and faces that show their state, for software that works beside people, not only for people.
- **There is nothing of ours to depend on.** The code sits in your repository. The only packages it adds are ${PACKAGES}, and only where a piece needs one.

### Which piece for which job

| When you need to… | Use |
| --- | --- |
${JOBS.map(([job, ids]) => `| ${job} | ${ids.map(link).join(", ")} |`).join("\n")}

## Press these

A few pieces are made to be enjoyed. Each of these is the real one, filmed while a hand uses it.

<p>
${LOOPS.map(loop).join("\n")}
</p>

They respect a person's reduced motion setting, and any sound is off until you turn it on.

## Set up

**You need** React ${major("react")}, Tailwind CSS ${major("tailwindcss")}, and [shadcn](https://ui.shadcn.com/docs/installation) in your project. We check every piece on Vite and the Next.js App Router. Other React apps should work if their bundler accepts CSS imports.

### Next.js

\`\`\`bash
npx shadcn@latest init -t next -d -n my-app
cd my-app
npx shadcn@latest add ${BASE}/r/core-key.json
npm run dev
\`\`\`

Already have an app? Run \`npx shadcn@latest init\` inside it, then add pieces. They mark themselves \`"use client"\`, so a server page can import them. A page that hands a piece a function, such as \`onClick\`, needs \`"use client"\` at its own top.

### Vite

\`\`\`bash
npx shadcn@latest init -t vite -d -n my-app
cd my-app
npx shadcn@latest add ${BASE}/r/core-key.json
npm run dev
\`\`\`

Pieces land under \`src/components/mu\` here. The import stays the same, since \`@\` points at \`src\`.

### Short names

Tell shadcn where our pieces live, once per project:

\`\`\`bash
npx shadcn@latest registry add @cottoncandy=${BASE}/r/{name}.json
\`\`\`

From then on, a name is enough:

\`\`\`bash
npx shadcn@latest add @cottoncandy/data-table
\`\`\`

### Copy and paste

No command line? Copy the piece's folder from [components/mu](components/mu) into your own \`components/mu\`. Its \`requires\` and \`packages\` in [catalog.json](catalog.json) list the parts and npm packages to bring with it.

## Use one

This card is whole and it runs. It uses four pieces:

\`\`\`bash
${command("theme")}
\`\`\`

\`\`\`tsx
${readFileSync(at("examples/RefundCard.tsx"), "utf8").trimEnd()}
\`\`\`

Give it something to do:

\`\`\`tsx
<RefundCard onRefund={async ({ part, note }) => { await api.refund("2050", part, note); }} />
\`\`\`

Every piece has a page with its props, its keys and what a screen reader hears. Swap the name in the address: [cottoncandy.dev/md/data-table.md](${BASE}/md/data-table.md).

## Make it yours

Here is that card in shadcn's own theme, then with one colour and the corners changed.

${scenePic("theme", "The same refund card twice. The first has a black button and small corners. In the second the button is deep green and every corner is rounder.")}

\`\`\`css
:root {
  --primary: oklch(0.45 0.09 165);
  --radius: 1.25rem;
}
.dark {
  --primary: oklch(0.8 0.13 165);
}
\`\`\`

There is no second theme to learn. The app pieces read the names your shadcn theme already uses:

| To change | Set in your CSS |
| --- | --- |
| The main button | \`--primary\` and \`--primary-foreground\` |
| Every corner | \`--radius\` |
| Pages, cards and menus | \`--background\`, \`--card\` and \`--popover\` |
| Words | \`--foreground\` and \`--muted-foreground\` |
| Lines and the focus ring | \`--border\` and \`--ring\` |
| Failed, done and needs you | \`--destructive\`, \`--success\` and \`--warning\` |

| To switch | Put on \`<html>\`, or on any part of a page |
| --- | --- |
| Our own colours in place of yours | \`data-mu-surface="ours"\` |
| The look in the pictures above | \`data-mu-look="modern"\` |
| Your \`--chart-1\` to \`--chart-5\` in the charts | \`data-mu-charts="host"\` |
| Tighter rows | \`data-mu-density="compact"\` |

**Dark mode.** Put \`class="dark"\` on \`<html>\`, as next-themes does, and every piece follows. The [theme switch](${web(by.get("theme-switch").demo)}) is a ready control for it.

**Motion.** Pieces go still for anyone whose device asks for less motion. If your app has a setting of its own, put \`data-mu-motion="reduce"\` on \`<html>\` and the app pieces follow that too.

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
| **Languages** | ${WORDED} pieces carry their own words in Japanese and Simplified Chinese as well as English.<br>*For the others you pass your own words.* |

## Every piece

${listed.length} pieces, last updated ${UPDATED}. Select a name to try it. Prefer pictures? They are all in the [catalogue](CATALOG.md).

${groups.map((g) => `[${g}](#${slug(g)})`).join(" &ensp; ")}

${groups.map((g) => `### ${g}\n\n${listed.filter((e) => e.group === g).map((e) => `- **[${e.name}](${web(e.demo)})** &ensp;${e.line}<br>\`${e.install}\``).join("\n")}`).join("\n\n")}

## When something doesn't work

${PROBLEMS.map(([q, a]) => `<details>\n<summary><b>${q}</b></summary>\n\n${a}\n\n</details>`).join("\n\n")}

Still stuck? [Tell us what happened](https://github.com/stochastichimp/cottoncandy/issues/new/choose).

## Updates

Run a piece's add command again to get its newest version. Commit your work first, look at what would change with \`--diff\` and a file's name, then accept it with \`--overwrite\`:

\`\`\`bash
npx shadcn@latest add ${BASE}/r/data-table.json --diff DataTable.tsx
npx shadcn@latest add ${BASE}/r/data-table.json --overwrite
\`\`\`

The app pieces share the parts in \`components/mu/system/core\` and carry one version, so update them together. What changed, and when, is in the [changelog](CHANGELOG.md).

| Folder | What it holds |
| --- | --- |
| [components/mu/system](components/mu/system) | The calm pieces for app screens. \`core\` holds the parts they share, and \`blocks\` the larger ones. |
| [components/mu](components/mu) | The playful pieces, one folder each. |
| [examples](examples) | The screens and the code on this page. |
| [previews](previews) | Every picture, by day and by night. |
| [scripts](scripts) | What builds this page and its pictures. |

## Pro

Everything listed above is free, under the MIT licence. [Pro](${web(`${BASE}/pricing`)}) is the rest of CottonCandy, and it is not in this repository: larger apps you can run, finished screens and step-by-step flows, more parts for working with agents, such as runs and whole conversations, and many more charts and playful pieces. It costs $59 for one person or $149 for a team of up to 10, both paid once. [See what is in it](${web(`${BASE}/pricing`)}).

${scenePic("pro", "Marked Pro: the agent workspace, a whole app. A list of agents, a conversation in which Atlas asks before placing an order, and a panel with the steps of the run.")}

## Join in

- **Found a fault, or miss a piece?** [Open an issue](https://github.com/stochastichimp/cottoncandy/issues/new/choose). There is a short form for each.
- **Want to fix something?** [CONTRIBUTING.md](CONTRIBUTING.md) says how, and what happens to your change.
- **Found a security problem?** Please report it in private. [SECURITY.md](SECURITY.md) says where.

## Licence

[MIT](LICENSE). Use the pieces in your own work and your clients', free or paid. The shop, the people and the customers in the pictures are made up. If a sample shows a real company's name or logo, it belongs to that company, and it doesn't mean they use or endorse this.
`;

writeFileSync(at("README.md"), top);
