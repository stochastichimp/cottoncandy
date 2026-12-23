// Draws the README's pictures from this repo's own files. `npx vite --config scripts/pictures/vite.config.mjs`
import { realpathSync } from "node:fs";
import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";

const ROOT = path.resolve(import.meta.dirname, "../..");
const SITE = process.env.SITE, LIB = process.env.LIB ?? ROOT;
export default {
  root: ROOT,
  publicDir: path.join(ROOT, "public"),
  cacheDir: process.env.VITE_CACHE ?? path.join(ROOT, "node_modules/.vite"),
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "faces", // the made-up people's pictures, the mark and Pro's own picture stay on the website; the repo's pieces do not need them
      configureServer: (s) => void s.middlewares.use((q, r, next) => {
        if (SITE && /^\/(people|press|sys)\/[a-z0-9-]+\.(avif|svg|webp)$/.test(q.url)) q.url = `/@fs${path.join(SITE, "public")}${q.url}`;
        next();
      }),
    },
  ],
  resolve: { dedupe: ["react", "react-dom", "motion"], alias: { "@lib": LIB, "@": ROOT } },
  server: { port: +(process.env.PORT ?? 5471), strictPort: true, hmr: false, fs: { allow: [ROOT, LIB, realpathSync(path.join(ROOT, "node_modules")), ...(SITE ? [path.join(SITE, "public")] : [])] } },
};
