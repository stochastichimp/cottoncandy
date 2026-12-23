// Writes README.md and its small drawn badges from catalog.json and the scenes in scripts/pictures/scenes.mjs.
//   node scripts/readme.mjs      build-free.mjs also runs it, after it has written catalog.json
// Stops if a piece a picture shows isn't free, or if a scene uses a file no free piece brings.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { SCENES } from "./pictures/scenes.mjs";

const ROOT = path.resolve(import.meta.dirname, "..");
const BASE = "https://cottoncandy.dev";
const at = (p) => path.join(ROOT, p);
const catalog = JSON.parse(readFileSync(at("catalog.json"), "utf8"));
const by = new Map(catalog.map((e) => [e.id, e]));
const listed = catalog.filter((e) => e.group !== "Shared dependencies");

/* ── "Every piece in this picture is free" is checked, never only said ── */
const owned = new Set(catalog.flatMap((e) => e.files));
const brings = new Map();
for (const e of catalog) for (const f of e.files) brings.set(f, e.id);
const resolve = (p) => ["", ".tsx", ".ts", ".css", "/index.ts"].map((x) => p + x).find((p) => existsSync(at(p)) && statSync(at(p)).isFile());
for (const [name, scene] of Object.entries(SCENES)) {
  for (const m of scene.marks) if (!by.has(m.id)) throw new Error(`STOP: ${name} marks ${m.id}, which is not in the free catalogue`);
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
}

/* ── badges: ours, one quiet grey, day and night; 24 tall in 30, so rows of them stand apart on a phone ── */
const pk = JSON.parse(readFileSync(at("package.json"), "utf8"));
const major = (n) => (pk.dependencies[n] ?? pk.devDependencies[n]).match(/\d+/)[0];
/* `room`: each word's width in the system face at 12px, measured; textLength holds it to that on every machine */
const BADGES = [
  { id: "licence", label: "Licence", value: "MIT", href: "LICENSE", room: [44, 22] },
  { id: "react", label: "React", value: major("react"), href: "https://react.dev", room: [32.5, 14.5] },
  { id: "tailwind", label: "Tailwind CSS", value: major("tailwindcss"), href: "https://tailwindcss.com", room: [73, 8] },
  { id: "typescript", label: "Written in", value: "TypeScript", href: "tsconfig.json", room: [54.5, 64.5] },
  { id: "shadcn", label: "Installs with", value: "shadcn", href: "https://ui.shadcn.com/docs/cli", room: [67, 43] },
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
  const f = (form, sky) => `previews/page/${name}-${form}-${sky}.webp`;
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

const top = `<h1><picture><source media="(prefers-color-scheme: dark)" srcset="previews/brand/mark-night.svg"><img src="previews/brand/mark-day.svg" width="34" height="40" align="top" alt=""></picture> CottonCandy</h1>

**Free React components for apps that people and AI agents use together.** Add a piece with one command and its TypeScript is yours to change. MIT licensed, no account needed.

[Website](${BASE}) &ensp; [Components](${BASE}/system/components) &ensp; [Docs](${BASE}/docs) &ensp; [Install](#add-a-piece) &ensp; [Pro](#pro)

${BADGES.map(badge).join(" ")}

${scenePic("orders", "An orders screen for a small shop. On the left: a workspace switcher, five places, three agents and the signed-in person. On the right: a chart of boxes sold by three shops, a ring showing 71 percent packed, a filter that keeps orders over 60 pounds, and a table of five orders with their status and amounts. Each piece carries a number that matches the key below.")}

**Every piece in this picture is free, and its source is in this repository.** The whole screen is yours to copy too: [OrdersScreen.tsx](examples/OrdersScreen.tsx) and its [stylesheet](examples/orders-screen.css).

${key("orders")} &ensp; and, on a phone, ${one("tab-bar", 9)}

## Add a piece

In a React app with Tailwind CSS 4 and shadcn set up:

\`\`\`bash
npx shadcn@latest add ${BASE}/r/data-table.json
\`\`\`

The data table lands in \`components/mu/system/data-table\`, with the parts it stands on in \`components/mu/system/core\`. Import it from there:

\`\`\`tsx
import { DataTable } from "@/components/mu/system/data-table/DataTable";
\`\`\`

To add pieces by name, put this in your \`components.json\` once:

\`\`\`json
"registries": { "@cottoncandy": "${BASE}/r/{name}.json" }
\`\`\`

\`\`\`bash
npx shadcn@latest add @cottoncandy/data-table
\`\`\`
`;

writeFileSync(at("README.md"), top);
