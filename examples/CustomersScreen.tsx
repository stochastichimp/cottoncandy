"use client";

/* A list people search and sort: type to narrow it, add rules, sort by a header, tick rows and act on them together.
   Made only from the pieces in this repository. The people in it are made up. */
import { useState } from "react";
import { Breadcrumb } from "@/components/mu/system/breadcrumb/Breadcrumb";
import { TopBarBlock } from "@/components/mu/system/blocks/top-bar-block/TopBarBlock";
import { Avatar } from "@/components/mu/system/core/avatar/Avatar";
import { Chip } from "@/components/mu/system/core/chip/Chip";
import { applyRule, type FilterField, type FilterGroup } from "@/components/mu/system/core/filter";
import { Icon } from "@/components/mu/system/core/icon/Icon";
import { Download, MessageCircle, Plus } from "@/components/mu/system/core/icon/icons";
import { Key } from "@/components/mu/system/core/key/Key";
import { DataTable, type DataTableColumn } from "@/components/mu/system/data-table/DataTable";
import { FilterBar } from "@/components/mu/system/filter-bar/FilterBar";
import { SearchField } from "@/components/mu/system/search-field/SearchField";
import "./screens.css";

const PEOPLE = [
  { id: "levin", name: "Noa Levin", shop: "Levin Books", city: "London", kind: "Regular", orders: 24, spent: 2140 },
  { id: "ruiz", name: "Mateo Ruiz", shop: "Casa Ruiz", city: "Madrid", kind: "Regular", orders: 18, spent: 1872 },
  { id: "iyer", name: "Asha Iyer", shop: "Iyer Studio", city: "Mumbai", kind: "New", orders: 2, spent: 418 },
  { id: "webb", name: "Arthur Webb", shop: "Webb Florists", city: "Bristol", kind: "Regular", orders: 31, spent: 3065 },
  { id: "rosen", name: "Eli Rosen", shop: "Rosen Bakery", city: "Leeds", kind: "Quiet", orders: 5, spent: 260 },
  { id: "chen", name: "Wei Chen", shop: "Chen Ceramics", city: "Leeds", kind: "Regular", orders: 12, spent: 1394 },
  { id: "hart", name: "Callum Hart", shop: "Harbour Prints", city: "Leeds", kind: "New", orders: 1, spent: 1240 },
  { id: "raman", name: "Priya Raman", shop: "Raman Paper", city: "Mumbai", kind: "Regular", orders: 16, spent: 2210 },
] as const;
type Person = (typeof PEOPLE)[number];

const FIELDS: FilterField<Person>[] = [
  { id: "spent", label: "Spent", kind: "number", read: (p) => p.spent },
  { id: "kind", label: "Kind", kind: "choice", options: ["Regular", "New", "Quiet"].map((v) => ({ value: v, label: v })) },
  { id: "city", label: "City", kind: "text" },
];
const columns = (faces: Record<string, string>): DataTableColumn<Person>[] => [
  { id: "name", header: "Customer", cell: (p) => <span className="screen-person"><Avatar name={p.name} src={faces[p.id]} size={24} />{p.name}</span>, sortBy: (p) => p.name },
  { id: "shop", header: "Shop", cell: (p) => p.shop, sortBy: (p) => p.shop, quiet: true },
  { id: "city", header: "City", cell: (p) => p.city, sortBy: (p) => p.city, quiet: true, width: "110px", phone: "hidden" },
  { id: "kind", header: "Kind", cell: (p) => <Chip>{p.kind}</Chip>, sortBy: (p) => p.kind, width: "110px", phone: "hidden" },
  { id: "orders", header: "Orders", cell: (p) => p.orders, sortBy: (p) => p.orders, numeric: true, width: "92px", phone: "hidden" },
  { id: "spent", header: "Spent", cell: (p) => `£${p.spent.toLocaleString("en-GB")}`, sortBy: (p) => p.spent, numeric: true, first: "descending", width: "110px" },
];

export type CustomersScreenProps = {
  form?: "desk" | "phone";
  /** pictures by customer, if you have them; initials stand in for the rest */
  faces?: Record<string, string>;
};
const NO_FACES = {};

export function CustomersScreen({ form = "desk", faces = NO_FACES }: CustomersScreenProps) {
  const phone = form === "phone";
  const [words, setWords] = useState("");
  const [rules, setRules] = useState<FilterGroup>({ match: "all", rules: [{ field: "spent", op: "over", value: 400 }] });
  const left = applyRule(PEOPLE, rules, FIELDS).filter((p) => `${p.name} ${p.shop} ${p.city}`.toLowerCase().includes(words.toLowerCase()));
  return (
    <div className="screen screen-one" data-form={form} data-mu-system="core" data-mu-surface="ours" data-mu-light="calm">
      <TopBarBlock
        form={form}
        windowKeys={!phone}
        phone={{ name: "Customers", line: `${left.length} of ${PEOPLE.length}` }}
        end={<Key size={32} intent="solid" icon={<Icon icon={Plus} size={16} />} {...(phone ? { label: "Add a customer" } : { children: "Add a customer" })} />}
      >
        {!phone && <Breadcrumb parents={[{ label: "CottonCandy", href: "#home" }, { label: "Leeds shop", href: "#shop" }]} current="Customers" />}
      </TopBarBlock>
      <main className="screen-page">
        <div className="screen-tools">
          <SearchField value={words} onValueChange={setWords} placeholder="Find a customer, a shop or a city" shortcut={false} landmark={false} />
          <FilterBar fields={FIELDS} rules={rules} onRulesChange={setRules} />
        </div>
        <DataTable
          label="Customers"
          rows={left}
          rowKey={(p) => p.id}
          rowLabel={(p) => p.name}
          columns={columns(faces)}
          defaultSort={{ column: "spent", direction: "descending" }}
          selectable
          defaultSelected={phone ? [] : ["webb", "levin"]}
          bulk={() => (
            <>
              <Key size={28} intent="ghost" icon={<Icon icon={MessageCircle} size={16} />}>Write to them</Key>
              <Key size={28} intent="ghost" icon={<Icon icon={Download} size={16} />}>Export</Key>
            </>
          )}
          filtered={left.length === 0}
          empty={{ title: "Nobody matches", hint: "Try fewer words, or take a rule away." }}
        />
      </main>
    </div>
  );
}
