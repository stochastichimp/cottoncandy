// Draws the README's pictures from this repo's own files. `npx vite --config scripts/pictures/vite.config.mjs`
import { existsSync, realpathSync } from "node:fs";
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
    {
      name: "library-classes", // a piece's own demo is styled with classes only the library's files name
      enforce: "pre",
      transform: (code, id) => (id.includes("pictures/host.css") && LIB !== ROOT ? `${code}\n@source "${LIB}/registry/mu";\n` : null),
    },
    tailwindcss(),
    {
      name: "faces", // the made-up people's pictures, the mark and Pro's own picture stay on the website; the repo's pieces do not need them
      configureServer: (s) => void s.middlewares.use((q, r, next) => {
        const own = /^\/[a-z-]+\/[a-z0-9-]+\.(avif|svg|webp)$/.test(q.url) && [SITE, LIB].find((d) => d && existsSync(path.join(d, "public", q.url)));
        if (own) q.url = `/@fs${path.join(own, "public")}${q.url}`;
        next();
      }),
    },
  ],
  resolve: { dedupe: ["react", "react-dom", "motion"], alias: { "@lib": LIB, "@": ROOT } },
  server: { port: +(process.env.PORT ?? 5471), strictPort: true, hmr: false, fs: { allow: [ROOT, LIB, realpathSync(path.join(ROOT, "node_modules")), ...(SITE ? [path.join(SITE, "public")] : []), path.join(LIB, "public")] } },
};
