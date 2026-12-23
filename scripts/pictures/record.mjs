// Films the README's loops: the real piece, worked by a drawn pointer, day and night, as a silent moving picture.
//   BASE=http://localhost:5471 OUT=<dir> node scripts/pictures/record.mjs [piece,…]
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "../..");
const BASE = process.env.BASE ?? "http://localhost:5471";
const OUT = process.env.OUT ?? path.join(ROOT, "previews/loops");
const FPS = 25, SIZE = { width: 412, height: 300 }, SOFT = 10; // the last ten frames melt into the first, so a loop never jumps
mkdirSync(OUT, { recursive: true });

/* what the hand does: each starts and ends with the piece at rest and the pointer away */
const HANDS = {
  "daylight-switch": async (h) => { await h.to(214, 160, 500); await h.press(); await h.wait(1700); await h.press(); await h.wait(1300); await h.away(); },
  "hold-button": async (h) => { await h.to(318, 160, 500); await h.down(); await h.wait(1650); await h.up(); await h.wait(1500); await h.away(); },
  "undo-toast": async (h) => { await h.on(/^packed$/i, 500); await h.press(); await h.wait(1300); await h.on(/undo/i, 550); await h.press(); await h.wait(1500); await h.away(); },
  "plasma-slider": async (h) => { await h.to(299, 158, 500); await h.down(); await h.drag(-196, 1500); await h.wait(350); await h.drag(196, 1400); await h.up(); await h.wait(400); await h.away(); },
};
const POINTER = `<svg xmlns="http://www.w3.org/2000/svg" width="22" height="26" viewBox="0 0 22 26"><path d="M3 2.5v17l4.4-4 2.9 6.6 3.4-1.5-2.9-6.5h6z" fill="#111" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
const only = process.argv[2]?.split(",");
const browser = await chromium.launch({ args: ["--use-angle=metal", "--enable-gpu"] });
for (const [name, act] of Object.entries(HANDS)) {
  if (only && !only.includes(name)) continue;
  for (const sky of ["day", "night"]) {
    const page = await browser.newPage({ viewport: SIZE, deviceScaleFactor: 2, colorScheme: sky === "night" ? "dark" : "light", locale: "en-GB" });
    await page.goto(`${BASE}/scripts/pictures/index.html?loop=${name}&sky=${sky}`);
    await page.waitForSelector("#shot > *");
    await page.evaluate((svg) => {
      const p = document.createElement("div");
      p.style.cssText = "position:fixed;left:0;top:0;z-index:99;pointer-events:none;translate:360px 320px";
      p.innerHTML = svg;
      document.body.append(p);
      addEventListener("pointermove", (e) => (p.style.translate = `${e.clientX - 3}px ${e.clientY - 2}px`), true);
    }, POINTER);
    await page.mouse.move(360, 320);
    await page.waitForTimeout(1500);
    let x = 360, y = 320;
    const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);
    const glide = async (tx, ty, ms) => { const [fx, fy, t0] = [x, y, Date.now()]; for (let k = 0; k < 1; ) { k = Math.min(1, (Date.now() - t0) / ms); x = fx + (tx - fx) * ease(k); y = fy + (ty - fy) * ease(k); await page.mouse.move(x, y); await page.waitForTimeout(8); } };
    const h = {
      to: glide,
      on: async (what, ms, at = 0.5) => { const el = what === "slider" ? page.getByRole("slider").first() : page.getByRole("button", { name: what }).first(); const b = await el.boundingBox(); await glide(b.x + b.width * at, b.y + b.height / 2, ms); },
      drag: (dx, ms) => glide(x + dx, y, ms),
      down: () => page.mouse.down(), up: () => page.mouse.up(),
      press: async () => { await page.mouse.down(); await page.waitForTimeout(90); await page.mouse.up(); },
      wait: (ms) => page.waitForTimeout(ms), away: () => glide(360, 330, 450),
    };
    const cdp = await page.context().newCDPSession(page), film = [];
    cdp.on("Page.screencastFrame", (f) => { film.push({ at: f.metadata.timestamp, png: Buffer.from(f.data, "base64") }); void cdp.send("Page.screencastFrameAck", { sessionId: f.sessionId }); });
    await cdp.send("Page.startScreencast", { format: "png", maxWidth: SIZE.width * 2, maxHeight: SIZE.height * 2, everyNthFrame: 1 });
    await page.waitForTimeout(250);
    await act(h);
    await page.waitForTimeout(450);
    await cdp.send("Page.stopScreencast");
    await page.close();
    const dir = path.join(OUT, `.${name}-${sky}`);
    rmSync(dir, { recursive: true, force: true }); mkdirSync(dir);
    const from = film[0].at, long = film.at(-1).at - from, n = Math.floor(long * FPS);
    let i = 0;
    for (let k = 0; k < n; k++) { while (film[i + 1] && film[i + 1].at - from <= k / FPS) i++; writeFileSync(path.join(dir, `${String(k).padStart(3, "0")}.png`), film[i].png); }
    /* melt the end into the start */
    for (let k = 0; k < SOFT; k++) { const f = path.join(dir, `${String(n - SOFT + k).padStart(3, "0")}.png`); execFileSync("ffmpeg", ["-v", "error", "-y", "-i", f, "-i", path.join(dir, "000.png"), "-filter_complex", `blend=all_expr='A*(1-${(k + 1) / (SOFT + 1)})+B*${(k + 1) / (SOFT + 1)}'`, `${f}.png`]); execFileSync("mv", [`${f}.png`, f]); }
    const frames = Array.from({ length: n }, (_, k) => path.join(dir, `${String(k).padStart(3, "0")}.png`));
    execFileSync("img2webp", ["-loop", "0", "-mixed", "-d", String(1000 / FPS), "-q", "72", "-m", "4", ...frames, "-o", path.join(OUT, `${name}-${sky}.webp`)], { stdio: "ignore" });
    console.log(name, sky, `${(n / FPS).toFixed(1)}s`, `${film.length} frames filmed`);
    if (!process.env.KEEP) rmSync(dir, { recursive: true });
  }
}
await browser.close();
