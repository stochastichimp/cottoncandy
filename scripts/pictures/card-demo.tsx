/* ?card=<id> : a piece's own demo from the library (LIB), bare, for the pieces the website has no display for. */
import { type ComponentType, Suspense, lazy } from "react";

// biome-ignore lint: vite's own glob, read at build time
const DEMOS = (import.meta as any).glob(["@lib/registry/mu/*/demo.tsx", "@lib/registry/mu/system/*/demo.tsx", "@lib/registry/mu/system/core/*/demo.tsx"]) as Record<string, () => Promise<{ default: ComponentType }>>;
const at = (id: string) => (id.startsWith("core-") ? `system/core/${id.slice(5)}` : id.startsWith("mu-") || id.endsWith("-figure") ? `system/${id}` : id);

export function CardDemo({ id }: { id: string }) {
  const key = Object.keys(DEMOS).find((k) => k.endsWith(`/registry/mu/${at(id)}/demo.tsx`));
  if (!key) throw new Error(`no demo for ${id}: is LIB set?`);
  const Demo = lazy(DEMOS[key]!);
  return (
    <div id="shot" className="pic-card">
      <Suspense>
        <Demo />
      </Suspense>
    </div>
  );
}
