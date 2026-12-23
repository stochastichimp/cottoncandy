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
for (const [name, scene] of Object.entries(SCENES)) {
  if (only && !only.includes(name)) continue;
  for (const form of Object.keys(scene.size)) for (const sky of scene.sky ? [scene.sky] : ["day", "night"]) {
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
