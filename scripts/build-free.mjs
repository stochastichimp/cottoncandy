// Builds this repo's content from the CottonCandy library for the free set (the site's free-list.json).
//   LIB=<library tree> SITE=<site dir, built> LIST=<free list json> node scripts/build-free.mjs [--not-free=id,id]
// A piece is called what the website calls it, and is listed only if its page there exists.
// Copies the source of every free item and what it stands on, writes catalog.json, CATALOG.md, README.md (readme.mjs) and
// package.json, then checks that no non-free item's file is in the repo. Never reads Pro source into the repo.
import { FAMILIES, WORDS } from "./words.mjs";
import { execFileSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = path.resolve(import.meta.dirname, "..");
const { LIB, SITE, LIST } = process.env;
if (!LIB || !SITE || !LIST) throw new Error("set LIB, SITE and LIST");
const BASE = "https://cottoncandy.dev";

const flat = JSON.parse(execFileSync("node", [path.join(SITE, "scripts/lib-source.mjs"), LIB], { maxBuffer: 1 << 28 }).toString());
const by = new Map(flat.items.map((i) => [i.name, i]));
const list = JSON.parse(readFileSync(LIST, "utf8")).free;
const extras = JSON.parse(readFileSync(path.join(SITE, "scripts/free-extra.json"), "utf8")).ids;
/* sold, whatever a wildcard on the list says: never here, and a free piece that stands on one stops the build */
const sold = new Set([...JSON.parse(readFileSync(path.join(SITE, "scripts/sold-as-pro.json"), "utf8")).ids, ...(process.argv.find((a) => a.startsWith("--not-free="))?.slice(11) ?? "").split(",").filter(Boolean)]);
const isFree = (id) => !sold.has(id) && (extras.includes(id) || list.includes(id) || list.some((f) => f.endsWith("*") && id.startsWith(f.slice(0, -1))));
const dep = (d) => d.match(/\/r\/([a-z0-9-]+)\.json$/)?.[1] ?? d.match(/^@(?:cottoncandy-pro|mu-pro)\/([a-z0-9-]+)$/)?.[1] ?? null;

/* what the repo's catalogue lists (cards), in the order of the old catalogue: the page-bearing free items */
const old = JSON.parse(readFileSync(path.join(ROOT, "catalog.json"), "utf8"));
const oldBy = new Map(old.map((e) => [e.id, e]));
const { NAMES, UNLISTED } = await import(pathToFileURL(path.join(SITE, "src/next/names.ts")).href);
const hasPage = (url) => existsSync(path.join(SITE, "dist", url.slice(BASE.length), "index.html"));
/* an illustration's name is the title of its page there */
const nameOf = (i) => {
  const page = i.name.endsWith("-figure") && oldBy.get(i.name)?.demo;
  const titled = page && hasPage(page) && readFileSync(path.join(SITE, "dist", page.slice(BASE.length), "index.html"), "utf8").match(/<title>(.+?) · Illustrations/)?.[1];
  return NAMES[i.name] || titled || i.title;
};
const dsSlug = (id) => id.replace(/^(core|mu)-/, "");
const demoOf = (i) => {
  const o = oldBy.get(i.name); if (o?.demo) return o.demo;
  /* a system chart lives in the components jar (its /system page is not shown) */
  if (i.categories?.includes("charts")) return `${BASE}/components/${i.name}`;
  return i.meta?.side === "system" ? `${BASE}/system/${dsSlug(i.name)}` : `${BASE}/components/${i.name}`;
};
const cards = [...by.values()].filter((i) => {
  const id = i.name;
  /* the website keeps a few parts off its list: here they come with what stands on them */
  if (!isFree(id) || UNLISTED.includes(id) || ["foundation", "rules", "helpers"].includes(id)) return false;
  if (id.startsWith("core-")) return hasPage(demoOf(i));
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

/* previews: made by scripts/pictures/cards.mjs, one size for all */
const prevDir = (m) => path.join(ROOT, "previews", m);
const previewOf = (id) => (["light", "dark"].every((m) => existsSync(path.join(prevDir(m), `${id}.webp`))) ? { preview: `previews/light/${id}.webp`, previewDark: `previews/dark/${id}.webp` } : null);

const groupOf = (i) => FAMILIES.find((f) => f.ids.includes(i.name))?.name ?? "More";
const pkgVer = JSON.parse(readFileSync(path.join(LIB, "package.json"), "utf8"));
const split = (d) => d.match(/^(@?[^@]+)(?:@(.+))?$/).slice(1);
const ver = (d) => { const [n, v] = split(d); return `${n}@${v ?? pkgVer.dependencies?.[n] ?? pkgVer.devDependencies?.[n] ?? "latest"}`; };
const entry = (id, group) => {
  const i = by.get(id);
  const direct = (i.registryDependencies ?? []).map(dep).filter((x) => x && by.has(x));
  const e = { id, name: nameOf(i), group, ...(group !== "Shared dependencies" && { line: WORDS[id] ?? i.description.split(/[:.]\s/)[0] }), description: (i.description ?? "").split(/(?<=\.)\s/)[0], files: filesOf.get(id), requires: direct, packages: (i.dependencies ?? []).map(ver) };
  if (group !== "Shared dependencies") { Object.assign(e, previewOf(id) ?? {}); e.demo = demoOf(i); e.install = `npx shadcn@latest add ${BASE}/r/${id}.json`; }
  return e;
};
const order = [...FAMILIES.map((f) => f.name), "More"];
const at = (id) => FAMILIES.flatMap((f) => f.ids).indexOf(id);
const catalog = [];
for (const g of order) for (const id of cards.filter((x) => groupOf(by.get(x)) === g).sort((a, b) => at(a) - at(b))) catalog.push(entry(id, g));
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

const lost = catalog.filter((e) => e.demo && !hasPage(e.demo)).map((e) => e.demo);
if (lost.length) {
  console.error(`${process.env.TRY ? "not on the website yet" : "STOP: no such page on the website"}: ${lost.join(" ")}`);
  if (!process.env.TRY) process.exit(1);
}

const bare = cards.filter((id) => !WORDS[id] || !previewOf(id));
if (bare.length) console.warn(`write words (scripts/words.mjs) or make pictures (scripts/pictures/cards.mjs) for: ${bare.join(", ")}`);

/* CATALOG.md and README.md, from the catalogue just written */
await import("./catalog-page.mjs");
await import("./readme.mjs");

/* the no-Pro-leak check: every file under components/ and public/ belongs to a free item in the closure */
const owner = new Map();
for (const [id, fs] of filesOf) for (const f of fs) owner.set(f, id);
const walkDir = (d) => (existsSync(d) ? readdirSync(d) : []).flatMap((n) => { const p = path.join(d, n); return statSync(p).isDirectory() ? walkDir(p) : [path.relative(ROOT, p)]; });
const present = [...walkDir(path.join(ROOT, "components")), ...walkDir(path.join(ROOT, "public"))];
const stray = present.filter((f) => !owner.has(f));
const nonFree = [...new Set(present.map((f) => owner.get(f)))].filter((id) => !isFree(id));
console.log(JSON.stringify({ cards: cards.length, closure: closure.size, files: present.length, stray, nonFree, shared: catalog.filter((e) => e.group === "Shared dependencies").length }));
if (stray.length || nonFree.length) process.exit(1);
