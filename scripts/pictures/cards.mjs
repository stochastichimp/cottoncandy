// Makes every piece's catalogue picture: previews/<light|dark>/<id>.webp, all one size. A piece the website displays is
// photographed from there, at rest; any other is its own demo from the library.
//   LIB=<library> BASE=http://localhost:5471 node scripts/pictures/cards.mjs [id,…]      OUT=<dir> to look first      FROM=<address> another copy of the website
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "../..");
const BASE = process.env.BASE ?? "http://localhost:5471", SITE = process.env.FROM ?? "https://cottoncandy.dev";
const OUT = process.env.OUT ?? path.join(ROOT, "previews");
const W = 560, H = 350, PAD = 28;
mkdirSync(OUT, { recursive: true });
for (const d of ["light", "dark"]) mkdirSync(path.join(OUT, d), { recursive: true });
const only = process.argv[2]?.split(",");
const ids = JSON.parse(readFileSync(path.join(ROOT, "catalog.json"), "utf8")).filter((e) => e.group !== "Shared dependencies").map((e) => e.id).filter((id) => !only || only.includes(id));

/* a few show themselves only once used */
const USE = {
  "code-input": async (p) => { await p.locator("input").first().click(); await p.keyboard.type("4821", { delay: 60 }); },
  "undo-toast": async (p) => { await p.getByRole("button", { name: /archive/i }).click(); await p.mouse.move(2, 2); },
  /* the usage meter stays out of the picture */
  "nav-rail-block": async (p) => { await p.getByRole("button", { name: /Session \d+% left/ }).first().evaluate((meter) => { meter.style.visibility = "hidden"; }); },
  "core-skip-link": async (p) => { await p.keyboard.press("Tab"); },
};
/* drawn here (card-demo.tsx), because the website shows it across a whole page */
const HERE = new Set(["insight-card", "agent-tasks-app"]);
/* taller than the window: the whole sheet is photographed, then made to fit */
const TALL = { "paper-page": 1240 };
const browser = await chromium.launch();
const failed = [];
for (const sky of ["day", "night"]) {
  const ctx = await browser.newContext({ viewport: { width: 1024, height: 620 }, deviceScaleFactor: 2, reducedMotion: "reduce", colorScheme: sky === "night" ? "dark" : "light", locale: "en-GB" });
  const page = await ctx.newPage(), tile = await ctx.newPage();
  await tile.setViewportSize({ width: W, height: H });
  for (const id of ids) {
    try {
      await page.setViewportSize({ width: 1024, height: TALL[id] ?? 620 });
      const res = id.startsWith("mu-") || HERE.has(id) ? null : await page.goto(`${SITE}/sys-frame.html?scene=${id}&part=scene&sky=${sky}&look=modern&n=0`, { waitUntil: "networkidle" });
      let drawn = false;
      if (res) drawn = await page.waitForFunction(() => document.body.innerText.trim().length > 0 || document.querySelector("main *, #root * svg, #root canvas"), null, { timeout: 4000 }).then(() => true, () => false);
      if (!drawn) {
        await page.goto(`${BASE}/scripts/pictures/index.html?card=${id}&sky=${sky}`);
        await page.waitForSelector("#shot > *", { timeout: 15_000 });
      }
      await page.waitForTimeout(1100);
      await USE[id]?.(page);
      if (USE[id]) await page.waitForTimeout(700);
      const png = (await page.screenshot({ omitBackground: true })).toString("base64");
      /* cut to what is drawn, then stand it in the tile: its own size, or smaller to fit */
      await tile.setContent(`<style>html,body{margin:0}#t{width:${W}px;height:${H}px;display:grid;place-items:center;background:${sky === "night" ? "#17171a" : "#f4f4f6"};border-radius:12px;overflow:hidden}</style><div id="t"><canvas></canvas></div>`);
      await tile.evaluate(async ([src, W, H, PAD]) => {
        const im = new Image(); im.src = src; await im.decode();
        const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
        const g = c.getContext("2d"); g.drawImage(im, 0, 0);
        const d = g.getImageData(0, 0, c.width, c.height).data;
        let [l, t, r, b] = [c.width, c.height, 0, 0];
        for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (d[(y * c.width + x) * 4 + 3] > 12) { l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y); b = Math.max(b, y); }
        const w = (r - l + 2) / 2, h = (b - t + 2) / 2, s = Math.min(1, (W - PAD * 2) / w, (H - PAD * 2) / h);
        /* the whole shot is drawn, set so what is seen stands in the middle: a soft shadow then ends by itself */
        const o = document.querySelector("canvas"); o.width = W * 2; o.height = H * 2; o.style.width = `${W}px`;
        const q = o.getContext("2d"); q.imageSmoothingQuality = "high"; q.drawImage(c, W - ((l + r + 2) / 2) * s, H - ((t + b + 2) / 2) * s, c.width * s, c.height * s);
      }, [`data:image/png;base64,${png}`, W, H, PAD]);
      const file = path.join(OUT, sky === "night" ? "dark" : "light", `${id}.png`);
      await tile.locator("#t").screenshot({ path: file, omitBackground: true });
      execFileSync("cwebp", ["-quiet", "-q", "84", "-m", "6", "-resize", "840", "0", file, "-o", file.replace(/png$/, "webp")]);
      rmSync(file);
    } catch (e) { failed.push(`${id} ${sky}: ${String(e).split("\n")[0]}`); }
  }
  await ctx.close();
}
await browser.close();
console.log(ids.length, "pieces", failed.length ? `FAILED\n${failed.join("\n")}` : "all drawn");
process.exit(failed.length ? 1 : 0);
