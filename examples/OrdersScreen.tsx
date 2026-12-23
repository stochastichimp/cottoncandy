"use client";

/* The opening picture of the README: one app screen made only from the pieces in this repository. Copy it, swap the data
   for yours and keep what you need. The shop, its customers and its people are made up. */
import { useState } from "react";
import { TopBarBlock } from "@/components/mu/system/blocks/top-bar-block/TopBarBlock";
import { applyRule, type FilterField, type FilterGroup } from "@/components/mu/system/core/filter";
import { Icon } from "@/components/mu/system/core/icon/Icon";
import { ArrowLeft, ArrowRight, ChartColumn, MessageCircle, Package, Plus, Store, Users } from "@/components/mu/system/core/icon/icons";
import { Key } from "@/components/mu/system/core/key/Key";
import { Row, RowList } from "@/components/mu/system/core/row/Row";
import { TableStatus } from "@/components/mu/system/core/table-parts/TableParts";
import { Tab, TabList, Tabs } from "@/components/mu/system/core/tabs/Tabs";
import { DataTable, type DataTableColumn } from "@/components/mu/system/data-table/DataTable";
import { EntityRow } from "@/components/mu/system/entity-row/EntityRow";
import { FilterBar } from "@/components/mu/system/filter-bar/FilterBar";
import { MuAreaChart } from "@/components/mu/system/mu-area-chart/MuAreaChart";
import { MuProgressRing } from "@/components/mu/system/mu-progress-ring/MuProgressRing";
import { TabBar } from "@/components/mu/system/tab-bar/TabBar";
import { UserMenu } from "@/components/mu/system/user-menu/UserMenu";
import { WorkspaceSwitcher } from "@/components/mu/system/workspace-switcher/WorkspaceSwitcher";
import "./orders-screen.css";

const ORDERS = [
  { id: "2051", customer: "Harbour Prints", shop: "Leeds", came: "Today, 08:42", pence: 124000, status: "Packing" },
  { id: "2050", customer: "Levin Books", shop: "London", came: "26 Feb", pence: 8650, status: "To refund" },
  { id: "2049", customer: "Casa Ruiz", shop: "Madrid", came: "26 Feb", pence: 31200, status: "Delivered" },
  { id: "2048", customer: "Rosen Bakery", shop: "Leeds", came: "25 Feb", pence: 5420, status: "Declined" },
  { id: "2047", customer: "Iyer Studio", shop: "Mumbai", came: "25 Feb", pence: 41800, status: "Delivered" },
  { id: "2046", customer: "Webb Florists", shop: "Bristol", came: "24 Feb", pence: 9700, status: "Cancelled" },
] as const;
type Order = (typeof ORDERS)[number];

const MARK = { Packing: "running", "To refund": "asking", Delivered: "done", Declined: "failed", Cancelled: "skipped" } as const;
const pounds = (pence: number) => `£${(pence / 100).toLocaleString("en-GB", { minimumFractionDigits: 2 })}`;

const FIELDS: FilterField<Order>[] = [
  { id: "status", label: "Status", kind: "choice", options: Object.keys(MARK).map((v) => ({ value: v, label: v })) },
  { id: "amount", label: "Amount", kind: "number", read: (o) => o.pence / 100 },
  { id: "customer", label: "Customer", kind: "text" },
];

const COLUMNS: DataTableColumn<Order>[] = [
  { id: "customer", header: "Customer", cell: (o) => o.customer, sortBy: (o) => o.customer },
  { id: "order", header: "Order", cell: (o) => `#${o.id}`, sortBy: (o) => +o.id, first: "descending", quiet: true, width: "84px" },
  { id: "status", header: "Status", cell: (o) => <TableStatus mark={MARK[o.status]}>{o.status}</TableStatus>, sortBy: (o) => o.status, width: "120px" },
  { id: "came", header: "Placed", cell: (o) => o.came, quiet: true, width: "116px", phone: "hidden" },
  { id: "amount", header: "Amount", cell: (o) => pounds(o.pence), sortBy: (o) => o.pence, numeric: true, first: "descending", width: "112px", tally: "sum", tallyText: pounds },
];

const DAYS = Array.from({ length: 30 }, (_, i) => {
  const d = new Date(Date.UTC(2027, 1, 1 + i));
  return `${d.getUTCDate()} ${d.getUTCMonth() === 1 ? "Feb" : "Mar"}`;
});
const hill = (t: number, at: number, wide: number, high: number) => high * Math.exp(-((t - at) ** 2) / (2 * wide * wide));
const shop = (name: string, sold: (t: number) => number) => ({ name, values: DAYS.map((_, t) => Math.round(sold(t))) });
const SOLD = [
  shop("Leeds", (t) => 14 + hill(t, 11, 4, 16) + hill(t, 28, 5, 18)),
  shop("Madrid", (t) => 18 + hill(t, 14, 5, 14) + hill(t, 29, 6, 12)),
  shop("Bristol", (t) => 9 + hill(t, 12, 3, 12) + hill(t, 27, 5, 9)),
];
const TODAY = SOLD.reduce((n, s) => n + (s.values.at(-1) ?? 0), 0);
const PACKED = 56;

const PLACES = [
  { id: "orders", label: "Orders", icon: Package },
  { id: "chats", label: "Chats", icon: MessageCircle, count: 1 },
  { id: "shops", label: "Shops", icon: Store },
  { id: "customers", label: "Customers", icon: Users },
  { id: "reports", label: "Reports", icon: ChartColumn },
];

export type OrdersScreenProps = {
  /** `phone` folds it to one column with the places at its foot. */
  form?: "desk" | "phone";
  /** The workspace's mark and the person's picture, if you have them. */
  mark?: string;
  face?: string;
};

export function OrdersScreen({ form = "desk", mark, face }: OrdersScreenProps) {
  const phone = form === "phone";
  const [rules, setRules] = useState<FilterGroup>({ match: "all", rules: [{ field: "amount", op: "over", value: 60 }] });
  const left = applyRule(ORDERS, rules, FIELDS);

  const top = phone ? (
    <TopBarBlock form="phone" phone={{ name: "Orders", line: "Tuesday 2 March" }} end={<Key size={32} intent="solid" icon={<Icon icon={Plus} size={16} />} label="New order" />} />
  ) : (
    <TopBarBlock
      windowKeys
      nav={
        <>
          <Key size={32} intent="ghost" icon={<Icon icon={ArrowLeft} size={16} />} label="Back" />
          <Key size={32} intent="ghost" icon={<Icon icon={ArrowRight} size={16} />} label="Forward" />
        </>
      }
      title="Orders"
      count={ORDERS.length}
      tabs={
        <Tabs defaultValue="all">
          <TabList aria-label="Orders">
            <Tab value="all">All</Tab>
            <Tab value="send">To send</Tab>
            <Tab value="late">Late</Tab>
          </TabList>
        </Tabs>
      }
      end={<Key size={32} intent="solid" icon={<Icon icon={Plus} size={16} />}>New order</Key>}
    />
  );

  return (
    <div className="orders-screen" data-form={form} data-mu-system="core" data-mu-surface="ours" data-mu-light="calm">
      {top}
      {!phone && (
        <aside className="orders-screen-side" data-mu-system="core" data-mu-chrome="">
          <WorkspaceSwitcher workspaces={[{ id: "cc", name: "CottonCandy", plan: "Studio", src: mark }, { id: "labs", name: "Navarro Studio", plan: "Free", tint: "mint" }]} defaultValue="cc" />
          <nav aria-label="Places">
            <RowList leadSize={16}>
              {PLACES.map((p) => (
                <Row key={p.id} render={<a href={`#${p.id}`} />} current={p.id === "orders"} lead={<Icon icon={p.icon} size={16} />} trail={p.count}>
                  {p.label}
                </Row>
              ))}
            </RowList>
          </nav>
          <div className="orders-screen-agents">
            <p>Agents</p>
            <EntityRow name="Juniper" bot="petrol" state="asking" last="Book the Leeds van?" />
            <EntityRow name="Atlas" bot="navy" state="running" doing="31 of 43 prices set" />
            <EntityRow name="Quill" bot="clay" last="Your letter is ready" />
          </div>
          <UserMenu className="orders-screen-me" side="top" me={{ name: "Lucía Navarro", email: "Owner", src: face }} onSettings={() => {}} onSignOut={() => {}} />
        </aside>
      )}
      <main className="orders-screen-page">
          <div className="orders-screen-figures">
            <MuAreaChart title="Boxes sold" meta="30 days" categories={DAYS} series={SOLD} />
            {!phone && <MuProgressRing title="Packed today" value={PACKED} max={TODAY} labels={{ used: "packed" }} rows={[{ name: "Packed", value: String(PACKED) }, { name: "Still to pack", value: String(TODAY - PACKED) }]} />}
          </div>
          <FilterBar fields={FIELDS} rules={rules} onRulesChange={setRules} end={`${left.length} of ${ORDERS.length}`} />
          <DataTable
            label="Orders"
            density="compact"
            rows={left}
            rowKey={(o) => o.id}
            rowLabel={(o) => `order ${o.id}`}
            columns={COLUMNS}
            defaultSort={{ column: "amount", direction: "descending" }}
            filtered={left.length === 0}
            actions={(o) => [{ id: "open", label: `Open #${o.id}`, onSelect: () => {} }, { id: "refund", label: "Refund", danger: true, onSelect: () => {} }]}
          />
      </main>
      {phone && <TabBar current="orders" items={PLACES.map((p) => ({ id: p.id, label: p.label, icon: <Icon icon={p.icon} size={20} />, count: p.count, countLabel: p.count ? "1 needs you" : undefined }))} />}
    </div>
  );
}
