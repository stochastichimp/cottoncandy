// Writes CATALOG.md from catalog.json: every free piece with its picture, one line and its install command.
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const all = JSON.parse(readFileSync(path.join(ROOT, "catalog.json"), "utf8"));
const listed = all.filter((e) => e.group !== "Shared dependencies"), shared = all.filter((e) => e.group === "Shared dependencies");
const groups = [...new Set(listed.map((e) => e.group))];
export const slug = (s) => s.toLowerCase().replaceAll(" ", "-");
/* a link to the website says it came from here (readme.mjs has the same rule) */
const web = (url) => `${url}?utm_source=github&utm_medium=readme`;
const esc = (s) => s.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

/* a picture on the left, its words beside it; on a phone the words fall under it */
const row = (e) => `<a href="${esc(web(e.demo))}"><picture><source media="(prefers-color-scheme: dark)" srcset="${e.previewDark}"><img src="${e.preview}" width="352" height="220" align="left" hspace="20" alt="${esc(`${e.name}, drawn in use`)}"></picture></a>

### ${e.name}

${e.line}.

\`${e.install}\`

[Try it](${web(e.demo)}) &ensp; [Read the source](${e.files.find((f) => f.endsWith(".tsx")) ?? e.files[0]}) &ensp; [Props and keyboard](https://cottoncandy.dev/md/${e.id}.md)

<br clear="all">
`;
writeFileSync(path.join(ROOT, "CATALOG.md"), `# Every free piece

${listed.length} pieces, each with its picture, what it is for, and the command that adds it to your app. Pictures follow your light or dark setting. New here? Start with the [front page](README.md).

${groups.map((g) => `[${g}](#${slug(g)})`).join(" &ensp; ")}

${groups.map((g) => `## ${g}\n\n${listed.filter((e) => e.group === g).map(row).join("\n")}`).join("\n")}
## Shared parts

These arrive by themselves with the pieces that stand on them. You never add one by hand.

${shared.map((e) => `\`${e.id}\``).join(" &ensp; ")}

The same list for a script to read: [catalog.json](catalog.json).
`);
