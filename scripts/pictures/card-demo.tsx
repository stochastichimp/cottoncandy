/* ?card=<id> : a piece's own demo from the library (LIB), bare, for the pieces the website has no display for. */
import { type ComponentType, Suspense, lazy, useRef } from "react";
import { Card } from "../../components/mu/system/core/card/Card";
import { ChipRow } from "../../components/mu/system/core/chip-row/ChipRow";
import { TableGap, useRowWindow } from "../../components/mu/system/core/row-window/RowWindow";
import { ScrollArea } from "../../components/mu/system/core/scroll-area/ScrollArea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/mu/system/core/table-parts/TableParts";

/* two whose own demo is a sheet of tests: one plain use of each instead */
const TEAM = ["Priya Raman", "Noa Levin", "Mateo Ruiz", "Wei Chen", "Asha Iyer", "Callum Hart"];
const SHOPS = ["Levin Books", "Casa Ruiz", "Iyer Studio", "Webb Florists", "Harbour Prints"];
function Invited() {
  return (
    <Card className="grid w-[404px] gap-3">
      <h2 className="font-medium text-[15px]">Invited to the spring window</h2>
      <ChipRow role="group" aria-label="Invited" items={TEAM.map((n) => ({ id: n, label: n }))} onRemove={() => {}} />
    </Card>
  );
}
function Orders() {
  const box = useRef<HTMLDivElement>(null);
  const w = useRowWindow(box, { count: 5000, row: 36, over: 1 });
  return (
    <Card inset="none" className="w-[440px]">
      <ScrollArea viewRef={box} label="All orders" fade={false} className="h-[252px]">
        <Table aria-rowcount={5001}>
          <TableHead>
            <tr aria-rowindex={1}>
              <TableHeader>Order</TableHeader>
              <TableHeader>Shop</TableHeader>
              <TableHeader numeric>Boxes</TableHeader>
            </tr>
          </TableHead>
          <TableBody>
            <TableGap rows={w.before} row={36} cols={3} />
            {Array.from({ length: w.end - w.start }, (_, i) => w.start + i).map((n, i) => (
              <TableRow key={n} aria-rowindex={w.rowIndex(i)}>
                <TableCell>#{5000 - n}</TableCell>
                <TableCell>{SHOPS[n % 5]}</TableCell>
                <TableCell numeric>{1 + ((n * 7) % 23)}</TableCell>
              </TableRow>
            ))}
            <TableGap rows={w.after} row={36} cols={3} />
          </TableBody>
        </Table>
      </ScrollArea>
    </Card>
  );
}
const OWN: Record<string, ComponentType> = { "core-chip-row": Invited, "core-row-window": Orders };

// biome-ignore lint: vite's own glob, read at build time
const DEMOS = (import.meta as any).glob(["@lib/registry/mu/*/demo.tsx", "@lib/registry/mu/system/*/demo.tsx", "@lib/registry/mu/system/core/*/demo.tsx"]) as Record<string, () => Promise<{ default: ComponentType }>>;
const at = (id: string) => (id.startsWith("core-") ? `system/core/${id.slice(5)}` : id.startsWith("mu-") || id.endsWith("-figure") ? `system/${id}` : id);

export function CardDemo({ id }: { id: string }) {
  const key = Object.keys(DEMOS).find((k) => k.endsWith(`/registry/mu/${at(id)}/demo.tsx`));
  if (!key && !OWN[id]) throw new Error(`no demo for ${id}: is LIB set?`);
  const Demo = OWN[id] ?? lazy(DEMOS[key!]!);
  return (
    <div id="shot" className="pic-card">
      <Suspense>
        <Demo />
      </Suspense>
    </div>
  );
}
