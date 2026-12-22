// Builds this repo's content from the CottonCandy library for the free set (the site's free-list.json).
//   LIB=<library tree> SITE=<site dir> LIST=<free list json> node scripts/build-free.mjs [--hold id,id]
// Copies the source of every free item and what it stands on, writes catalog.json, CATALOG.md, README.md and
// package.json, then checks that no non-free item's file is in the repo. Never reads Pro source into the repo.
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const { LIB, SITE, LIST } = process.env;
if (!LIB || !SITE || !LIST) throw new Error("set LIB, SITE and LIST");
const hold = new Set((process.argv.find((a) => a.startsWith("--hold="))?.slice(7) ?? "").split(",").filter(Boolean));
const BASE = "https://cottoncandy.dev";

const flat = JSON.parse(execFileSync("node", [path.join(SITE, "scripts/lib-source.mjs"), LIB], { maxBuffer: 1 << 28 }).toString());
const by = new Map(flat.items.map((i) => [i.name, i]));
const list = JSON.parse(readFileSync(LIST, "utf8")).free;
const extras = JSON.parse(readFileSync(path.join(SITE, "scripts/free-extra.json"), "utf8")).ids;
const isFree = (id) => extras.includes(id) || list.includes(id) || list.some((f) => f.endsWith("*") && id.startsWith(f.slice(0, -1)));
const dep = (d) => d.match(/\/r\/([a-z0-9-]+)\.json$/)?.[1] ?? d.match(/^@(?:cottoncandy-pro|mu-pro)\/([a-z0-9-]+)$/)?.[1] ?? null;

/* what the repo's catalogue lists (cards), in the order of the old catalogue: the page-bearing free items */
const old = JSON.parse(readFileSync(path.join(ROOT, "catalog.json"), "utf8"));
const oldBy = new Map(old.map((e) => [e.id, e]));
const sec = JSON.parse(readFileSync(process.env.SECTIONS, "utf8"));
const pages = new Set(sec.flatMap((s) => s.groups.flatMap((g) => g.ids)));
const cards = [...by.values()].filter((i) => {
  const id = i.name;
  if (!isFree(id) || hold.has(id) || ["foundation", "rules", "helpers"].includes(id)) return false;
  if (id.startsWith("core-")) return pages.has(id);
  return (i.meta?.side !== "kit" || i.name === "voice-composer") && i.meta?.layer !== "token";
}).map((i) => i.name);

/* closure through registryDependencies; every member must be free */
const closure = new Set();
const walk = (id) => {
  if (closure.has(id)) return;
  const it = by.get(id);
  if (!it) return; // utils (shadcn built-in) and the like
  if (!isFree(id)) throw new Error(`STOP: ${id} is on the free path but not free`);
  closure.add(id);
  for (const d of it.registryDependencies ?? []) { const x = dep(d); if (x) walk(x); }
};
cards.forEach(walk);

/* fresh tree */
for (const d of ["components", "public", "previews/light", "previews/dark"]) if (d !== "previews/light" && d !== "previews/dark") rmSync(path.join(ROOT, d), { recursive: true, force: true });
const keepPrev = new Set();
const target = (t) => t.replace(/^@components\//, "components/").replace(/^~\//, "");
const filesOf = new Map();
for (const id of closure) {
  const out = [];
  for (const f of by.get(id).files ?? []) {
    const src = path.join(LIB, f.path), dst = path.join(ROOT, target(f.target));
    mkdirSync(path.dirname(dst), { recursive: true });
    cpSync(src, dst);
    out.push(target(f.target));
  }
  filesOf.set(id, out);
}

/* previews: keep ours, add the site's card images where it has them */
const prevDir = (m) => path.join(ROOT, "previews", m);
const sitePrev = (id, m) => path.join(SITE, "public/sys", `${id}-${m === "light" ? "day" : "night"}.webp`); /* the site's current posters (22 Dec) */
const previewOf = (id) => {
  const ext = ["webp", "svg"].find((e) => existsSync(path.join(prevDir("light"), `${id}.${e}`)));
  if (ext) return { preview: `previews/light/${id}.${ext}`, previewDark: `previews/dark/${id}.${ext}` };
  if (existsSync(sitePrev(id, "light")) && existsSync(sitePrev(id, "dark"))) {
    for (const m of ["light", "dark"]) cpSync(sitePrev(id, m), path.join(prevDir(m), `${id}.webp`));
    return { preview: `previews/light/${id}.webp`, previewDark: `previews/dark/${id}.webp` };
  }
  return null;
};

const dsSlug = (id) => id.replace(/^(core|mu)-/, "");
const groupOf = (i) => (i.name.startsWith("core-") ? "Primitives" : i.name.endsWith("-figure") ? "Illustrations" : i.meta?.layer === "block" ? "Blocks" : "Components");
const demoOf = (i) => {
  const o = oldBy.get(i.name); if (o?.demo) return o.demo;
  /* a system chart lives in the components jar (its /system page is not shown) */
  if (i.categories?.includes("charts")) return `${BASE}/components/${i.name}`;
  return i.meta?.side === "system" ? `${BASE}/system/${dsSlug(i.name)}` : `${BASE}/components/${i.name}`;
};
const pkgVer = JSON.parse(readFileSync(path.join(LIB, "package.json"), "utf8"));
const split = (d) => d.match(/^(@?[^@]+)(?:@(.+))?$/).slice(1);
const ver = (d) => { const [n, v] = split(d); return `${n}@${v ?? pkgVer.dependencies?.[n] ?? pkgVer.devDependencies?.[n] ?? "latest"}`; };
const entry = (id, group) => {
  const i = by.get(id);
  const direct = (i.registryDependencies ?? []).map(dep).filter((x) => x && by.has(x));
  const e = { id, name: i.title, group, description: (i.description ?? "").split(/(?<=\.)\s/)[0], files: filesOf.get(id), requires: direct, packages: (i.dependencies ?? []).map(ver) };
  if (group !== "Shared dependencies") { Object.assign(e, previewOf(id) ?? {}); e.demo = demoOf(i); e.install = `npx shadcn@latest add ${BASE}/r/${id}.json`; }
  return e;
};
const order = ["Components", "Blocks", "Primitives", "Illustrations"];
const catalog = [];
for (const g of order) for (const id of cards.filter((x) => groupOf(by.get(x)) === g).sort()) catalog.push(entry(id, g));
for (const id of [...closure].filter((x) => !cards.includes(x)).sort()) catalog.push(entry(id, "Shared dependencies"));
writeFileSync(path.join(ROOT, "catalog.json"), `${JSON.stringify(catalog, null, 2)}\n`);

/* prune previews no entry uses */
const used = new Set(catalog.flatMap((e) => [e.preview, e.previewDark]).filter(Boolean));
for (const m of ["light", "dark"]) for (const f of readdirSync(prevDir(m))) if (!used.has(`previews/${m}/${f}`)) rmSync(path.join(prevDir(m), f));

/* package.json */
const pk = JSON.parse(readFileSync(path.join(ROOT, "package.json"), "utf8"));
const need = new Set(catalog.flatMap((e) => e.packages.map((p) => split(p)[0])));
for (const n of need) if (!pk.dependencies[n]) pk.dependencies[n] = pkgVer.dependencies?.[n] ?? "latest";
writeFileSync(path.join(ROOT, "package.json"), `${JSON.stringify(pk, null, 2)}\n`);

/* docs */
const oldAlt = new Map([...readFileSync(path.join(ROOT, "CATALOG.md"), "utf8").matchAll(/previews\/light\/([a-z0-9-]+)\.\w+" width="\d+" alt="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const alt = (e) => oldAlt.get(e.id) ?? e.description.replace(/"/g, "'");
const count = (g) => catalog.filter((e) => e.group === g).length;
const N = cards.length;
const cell = (e, w, pairs) => {
  const src = by.get(e.id).meta?.side === "system";
  const code = `<a href="${e.files[0]}"><strong>${e.name}</strong></a> · <a href="${e.demo}">Demo</a>`;
  const img = e.preview ? `<a href="${e.demo}"><picture><source media="(prefers-color-scheme: dark)" srcset="${e.previewDark}"><img src="${e.preview}" width="${Math.min(300, w)}" alt="${alt(e)}"></picture></a>` : `<a href="${e.demo}">${e.description}</a>`;
  return { img, code };
};
const grid = (es, cols) => {
  let o = "<table>\n";
  for (let i = 0; i < es.length; i += cols) {
    const row = es.slice(i, i + cols).map((e) => cell(e, 260));
    while (row.length < cols) row.push({ img: "", code: "" });
    o += `  <tr>\n${row.map((c) => `    <td align="center" valign="middle" width="${Math.floor(100 / cols)}%">${c.img}</td>`).join("\n")}\n  </tr>\n  <tr>\n${row.map((c) => `    <td align="center" width="${Math.floor(100 / cols)}%">${c.code}</td>`).join("\n")}\n  </tr>\n`;
  }
  return `${o}</table>\n`;
};
let md = `# CottonCandy catalog\n\n${order.map((g) => `[${g} (${count(g)})](#${g.toLowerCase()}-${count(g)})`).join(" · ")} · [Shared dependencies](#shared-dependencies-${count("Shared dependencies")})\n\nSelect a preview to open the demo on CottonCandy. Select the name to read the source. Install any entry with the shadcn CLI: \`npx shadcn@latest add ${BASE}/r/<id>.json\`. The previews follow your light or dark color preference. Entries without a preview open their demo page.\n\n[Get started](README.md#try-the-collection) · [JSON catalog](catalog.json) · [Light images](previews/light) · [Dark images](previews/dark)\n\n`;
for (const g of order) { const es = catalog.filter((e) => e.group === g); md += `## ${g} (${es.length})\n\n${grid(es, g === "Primitives" || g === "Illustrations" ? 3 : 2)}\n`; }
md += `## Shared dependencies (${count("Shared dependencies")})\n\nInstalled automatically with the entries above.\n\n${catalog.filter((e) => e.group === "Shared dependencies").map((e) => `- \`${e.id}\`: ${e.files.length} file${e.files.length > 1 ? "s" : ""}`).join("\n")}\n`;
writeFileSync(path.join(ROOT, "CATALOG.md"), md);

const feat = ["daylight-switch", "metronome", "court-button", "mu-line-chart", "top-bar-block", "no-results-figure"].filter((x) => cards.includes(x)).map((x) => catalog.find((e) => e.id === x));
const rd = `# CottonCandy

[![MIT license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE) [![React 19](https://img.shields.io/badge/React-19-61dafb.svg)](https://react.dev) [![Tailwind CSS 4](https://img.shields.io/badge/Tailwind-4-38bdf8.svg)](https://tailwindcss.com) [![${N} free items](https://img.shields.io/badge/free_items-${N}-ff69b4.svg)](CATALOG.md) [![Install with shadcn](https://img.shields.io/badge/install-shadcn%20CLI-black.svg)](${BASE}/system)

[Website](${BASE}) · [Visual catalog](CATALOG.md) · [Starter example](examples/Starter.tsx) · [Pro](${BASE}/pricing)

CottonCandy is a React 19, Tailwind CSS 4 and Base UI component system for human and AI-agent products, with TypeScript source you own. This repository holds the free part: ${count("Primitives")} primitives, ${count("Components")} components, ${count("Blocks")} starter blocks and ${count("Illustrations")} state illustrations, MIT licensed. Select an image to open its demo or a name to see the code.

${grid(feat, 3)}
**[Browse all ${N} previews →](CATALOG.md)**

[${count("Components")} components](CATALOG.md#components-${count("Components")}) · [${count("Blocks")} blocks](CATALOG.md#blocks-${count("Blocks")}) · [${count("Primitives")} primitives](CATALOG.md#primitives-${count("Primitives")}) · [${count("Illustrations")} illustrations](CATALOG.md#illustrations-${count("Illustrations")})

## Install one piece

\`\`\`bash
npx shadcn@latest add ${BASE}/r/settings-row.json
\`\`\`

Every entry installs the same way, with its shared parts. Each line below links to the piece's page on cottoncandy.dev, where it runs live.

${order.map((g) => `### ${g} (${count(g)})\n\n${catalog.filter((e) => e.group === g).map((e) => `- [${e.name}](${e.demo}): \`npx shadcn@latest add ${BASE}/r/${e.id}.json\``).join("\n")}\n`).join("\n")}
## Try the collection

Use TypeScript with the ES2023 library and browsers that support \`Array.prototype.findLast\` and \`Array.prototype.findLastIndex\`. The collection includes ${count("Shared dependencies")} shared dependencies. No account or Pro registry is required.

1. Start with a React 19 app configured for Tailwind CSS 4 and the shadcn theme variables. The alias \`@/\` should point to your source root.
2. Copy \`components/mu\` into that root's \`components\` folder. Check for an existing installation before copying. Keep your existing \`lib/utils.ts\` if it already exports the shadcn \`cn\` helper. Otherwise use the included helper.
3. Install the dependencies listed in [package.json](package.json). Copy the contents of \`public/mu\` into your app's \`public/mu\` directory for the Bot artwork. Keep the original file paths.
4. Copy [Starter.tsx](examples/Starter.tsx) into your app and render \`<Starter />\`. The components import their own CSS. Load the app's Tailwind stylesheet as usual.

## Use individual pieces

Find the entry in [catalog.json](catalog.json). Each entry lists its files, the entries it \`requires\` (follow them recursively), its npm \`packages\`, its \`demo\` page and its \`install\` line. Visual entries add \`preview\` and \`previewDark\` image paths.

## Pro

CottonCandy Pro is one payment and unlocks everything else: every full app, screen, flow and kit, the agent and AI components, app shells and the rich blocks, the other charts and the full illustration library, and everything added later. [See Pro and pricing →](${BASE}/pricing)

## Check the source

In this directory run \`npm install\` followed by \`npm run typecheck\`. This is a source collection for a host application. It does not run a website or publish an npm package.

## Rebuild from the library

\`scripts/build-free.mjs\` writes this repository from the CottonCandy library and the website's free list, and stops if any file outside the free set would be copied.

## License

The files in this repository are available under the [MIT License](LICENSE). Keep the copyright and license notice with copies or substantial portions. Third-party dependencies retain their own licenses.

This collection covers the free items listed in the [catalog](CATALOG.md). The license applies to this repository only. CottonCandy Pro items are outside this collection.
`;
writeFileSync(path.join(ROOT, "README.md"), rd);

/* the no-Pro-leak check: every file under components/ and public/ belongs to a free item in the closure */
const owner = new Map();
for (const [id, fs] of filesOf) for (const f of fs) owner.set(f, id);
const walkDir = (d) => readdirSync(d).flatMap((n) => { const p = path.join(d, n); return statSync(p).isDirectory() ? walkDir(p) : [path.relative(ROOT, p)]; });
const present = [...walkDir(path.join(ROOT, "components")), ...walkDir(path.join(ROOT, "public"))];
const stray = present.filter((f) => !owner.has(f));
const nonFree = [...new Set(present.map((f) => owner.get(f)))].filter((id) => !isFree(id));
console.log(JSON.stringify({ cards: N, closure: closure.size, files: present.length, stray, nonFree, shared: count("Shared dependencies") }));
if (stray.length || nonFree.length) process.exit(1);
