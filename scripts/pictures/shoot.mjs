// Photographs the README's pictures: every scene, desk and phone, day and night, from the page main.tsx draws.
//   BASE=http://localhost:5471 OUT=<dir> node scripts/pictures/shoot.mjs [scene,…]
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";
import { SCENES } from "./scenes.mjs";

const ROOT = path.resolve(import.meta.dirname, "../..");
const BASE = process.env.BASE ?? "http://localhost:5471";
const OUT = process.env.OUT ?? path.join(ROOT, "previews/page");
const only = process.argv[2]?.split(",");
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
let bad = 0;
/* Pro's app isn't in this repository: its picture is the one running on the website, with its run open
   and the usage meter and the model's name left out */
async function proApp(sky) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: "reduce", colorScheme: sky === "night" ? "dark" : "light", locale: "en-GB" });
  await page.goto(`${process.env.FROM ?? "https://cottoncandy.dev"}/sys-frame-app.html?id=agent-workspace-app&sky=${sky}&look=modern&fill=1&screen=chat-screen`, { waitUntil: "networkidle" });
  for (const name of [/\bSession\b/, /^Model:/]) await page.getByRole("button", { name }).first().evaluate((key) => { key.style.visibility = "hidden"; });
  const run = page.getByRole("tab", { name: "Run" }).or(page.getByRole("button", { name: "Run", exact: true })).or(page.getByRole("radio", { name: "Run" })).first();
  if (!(await run.isVisible())) await page.getByRole("button", { name: "Side panel" }).click();
  await run.click();
  await page.mouse.move(700, 640);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: path.join(ROOT, `.shots/pro-${sky}.png`) });
  await page.close();
}
for (const [name, scene] of Object.entries(SCENES)) {
  if (only ? !only.includes(name) : scene.asked) continue;
  for (const form of Object.keys(scene.size)) for (const sky of scene.sky ? [scene.sky] : ["day", "night"]) {
    if (name === "pro") await proApp(sky);
    const page = await browser.newPage({ viewport: { width: scene.size[form], height: 900 }, deviceScaleFactor: scene.dsf ?? (form === "phone" ? 3 : 2), reducedMotion: "reduce", colorScheme: sky === "night" ? "dark" : "light", locale: "en-GB" });
    page.on("pageerror", (e) => { bad++; console.error(name, form, sky, String(e)); });
    page.on("console", (m) => m.type() === "error" && (bad++, console.error(name, form, sky, m.text())));
    await page.goto(`${BASE}/scripts/pictures/index.html?scene=${name}&form=${form}&sky=${sky}`);
    await page.waitForSelector("html[data-ready]", { state: "attached", timeout: 30_000 });
    await page.waitForTimeout(600);
    const png = path.join(OUT, `${name}-${form}-${sky}.png`);
    await page.locator("#shot").screenshot({ path: png, omitBackground: true });
    /* near lossless: a lossy file tints the night greys */
    execFileSync("cwebp", ["-quiet", "-near_lossless", "60", "-m", "6", png, "-o", png.replace(/png$/, "webp")]);
    if (!process.env.KEEP) rmSync(png);
    await page.close();
  }
}
await browser.close();
process.exit(bad ? 1 : 0);
