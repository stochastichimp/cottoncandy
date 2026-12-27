/* ?card=<id> : a piece's own demo from the library (LIB), bare, for the pieces the website has no display for. */
import { type ComponentType, Suspense, lazy, useLayoutEffect, useRef } from "react";
import { AgentTasksApp } from "../../components/mu/system/apps/agent-tasks-app/AgentTasksApp";
import { useSampleAgents } from "../../components/mu/system/apps/agent-tasks-app/sample-agents";
import { Card } from "../../components/mu/system/core/card/Card";
import { ChipRow } from "../../components/mu/system/core/chip-row/ChipRow";
import { TableGap, useRowWindow } from "../../components/mu/system/core/row-window/RowWindow";
import { TrendingUp } from "../../components/mu/system/core/icon/icons";
import { ScrollArea } from "../../components/mu/system/core/scroll-area/ScrollArea";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "../../components/mu/system/core/table-parts/TableParts";
import { InsightBars, InsightCard } from "../../components/mu/system/insight-card/InsightCard";

/* those whose own demo is a sheet of tests, or a page too wide to read here: one plain use of each instead */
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
const HALF = ["July", "August", "September", "October", "November", "December"];
function Profit() {
  return (
    <div data-mu-system className="w-[360px]">
      <InsightCard
        icon={TrendingUp}
        label="Profit"
        link={{ label: "Open profit", href: "#profit" }}
        visual={<InsightBars now={[7.8, 5.2, 10.4, 11.9, 9.1, 13.67]} was={[6.1, 4.4, 8.2, 9, 7.6, 10.3]} names={HALF} format={(k: number) => `£${k}k`} caption="July to December, 2025 in grey" />}
      >
        You kept <b>48p of every pound</b> in December, up from 36p.
      </InsightCard>
    </div>
  );
}
const ME = { id: "me", name: "Asha" };
/* a whole window, in the look of the page's other pictures, made smaller to be read here */
function Tasks() {
  useLayoutEffect(() => {
    document.documentElement.dataset.muLook = "modern";
    document.documentElement.dataset.muSurface = "ours";
  }, []);
  return (
    <div className="grid h-[800px] w-[1280px] overflow-hidden rounded-[14px]" style={{ zoom: 0.74 }}>
      <AgentTasksApp agents={useSampleAgents(ME)} me={ME} links={false} />
    </div>
  );
}
const OWN: Record<string, ComponentType> = { "agent-tasks-app": Tasks, "insight-card": Profit, "core-chip-row": Invited, "core-row-window": Orders };

// biome-ignore lint: vite's own glob, read at build time
const DEMOS = (import.meta as any).glob(["@lib/registry/mu/*/demo.tsx", "@lib/registry/mu/system/*/demo.tsx", "@lib/registry/mu/system/core/*/demo.tsx"]) as Record<string, () => Promise<{ default: ComponentType }>>;
const at = (id: string) => (id.startsWith("core-") ? [`system/core/${id.slice(5)}`] : [`system/${id}`, id]);
/* how a demo is set for its picture, where its first state isn't the one to show */
const SET: Record<string, object> = { "link-card": { form: "card" }, "contents-list": { at: "people" } };

export function CardDemo({ id }: { id: string }) {
  const key = Object.keys(DEMOS).find((k) => at(id).some((d) => k.endsWith(`/registry/mu/${d}/demo.tsx`)));
  if (!key && !OWN[id]) throw new Error(`no demo for ${id}: is LIB set?`);
  const Demo: ComponentType<object> = OWN[id] ?? lazy(DEMOS[key!]!);
  return (
    <div id="shot" className="pic-card">
      <Suspense>
        <Demo {...SET[id]} />
      </Suspense>
    </div>
  );
}
