"use client";
// @mu-release 1.0.0

/* ══ Column filter ═════════════════════════════════════════
   Installed once, at components/mu/system/core/col-filter.tsx. A column's
   own filter, from its header: a 24 ghost key with a 14 filter glyph,
   beside the core column tools' ⋯ (their CSS places both), holding the
   "on" wash while the column's rule is whole. It opens a core popover
   under it: the core rule row with its field locked to the column (one
   for each of its rules), then Remove and Done. The rules are the column's in the group a filter bar
   edits too (core/filter's plain JSON), so the two stay one: a rule added
   here shows as the bar's chip, a chip's rule opens here. A rule changes
   as it is edited, so the rows follow at once; one left with nothing to
   pick goes as the popover closes. Nothing here filters.

   <ColumnFilter column="Agent" field={fieldOf(column, fields)} rules={group} onRulesChange={setGroup} /> */

import "./tokens.css";
import "./column-tools/column-tools.css";
import { useMemo, useState } from "react";
import {
  applyRule,
  type FilterField,
  type FilterGroup,
  type FilterOp,
  type FilterRule,
  isGroup,
  opsFor,
  ruleReady,
} from "./filter";
import { useValue } from "./float";
import { Icon } from "./icon/Icon";
import { ListFilter } from "./icon/icons";
import { Key } from "./key/Key";
import { useWords } from "./language";
import { Popover } from "./popover/Popover";
import { RuleRow, type RuleRowLabels } from "./rule-row/RuleRow";

/** What it says ({column} is the column's name). Pass your own through `labels`. */
export const COL_FILTER_LABELS = {
  filter: "Filter {column}",
  filtered: "Filter {column}, on",
  remove: "Remove",
  done: "Done",
};

export type ColFilterLabels = { [K in keyof typeof COL_FILTER_LABELS]?: string } & { rule?: Partial<RuleRowLabels> };

/** A column as its filter reads it: `filter` names its field (true: the column's own id). */
export type FilterColumn<R> = {
  id: string;
  header: string;
  numeric?: boolean;
  sortBy?: (row: R) => unknown;
  filter?: true | string;
};

/** A column's field: the one of `fields` it names, else one made from the column (its name, numbers or words, read by
 *  its sortBy). */
export function fieldOf<R>(c: FilterColumn<R>, fields?: readonly FilterField<R>[]): FilterField<R> {
  const id = c.filter === true || !c.filter ? c.id : c.filter;
  return (
    fields?.find((f) => f.id === id) ?? { id, label: c.header, kind: c.numeric ? "number" : "text", read: c.sortBy }
  );
}

const NO_FIELDS: readonly never[] = [];
const NO_RULES: FilterGroup = { match: "all", rules: [] };

/** Your fields and every filtered column's own, for applyRule; with no column filtered, your fields as they are. A
 *  column that names one of yours reads that one, listed once (a picker keys its options by id). */
export function fieldsOf<R>(columns: readonly FilterColumn<R>[], fields: readonly FilterField<R>[] = NO_FIELDS) {
  const own = columns.filter((c) => c.filter);
  return own.length ? [...new Set([...fields, ...own.map((c) => fieldOf(c, fields))])] : fields;
}

/** A table's rules (yours with onRulesChange, or its own while you hold none), the fields they read (fieldsOf) and the
 *  rows that pass them, worked out only when the rows, the rules or the fields change. */
export function useColumnRules<R>(
  rows: readonly R[],
  columns: readonly FilterColumn<R>[],
  fields?: readonly FilterField<R>[],
  rules?: FilterGroup,
  onRulesChange?: (rules: FilterGroup) => void,
) {
  const [group, setGroup] = useValue(rules, NO_RULES, onRulesChange);
  const all = useMemo(() => fieldsOf(columns, fields), [columns, fields]);
  const passing = useMemo(() => (group.rules.length ? applyRule(rows, group, all) : rows), [rows, group, all]);
  return { group, setGroup, fields: all, passing };
}

export type ColumnFilterProps = {
  /** The column's name, in the key's ("Filter Agent"). */
  column: string;
  /** The column's field: core/filter's (fieldOf gives it). */
  field: FilterField;
  /** The group a filter bar edits too; the column's rules are its top-level ones on this field. */
  rules: FilterGroup;
  onRulesChange: (rules: FilterGroup) => void;
  labels?: ColFilterLabels;
};

const keep = (e: { stopPropagation: () => void }) => e.stopPropagation();

// a rule's own key for its row: rules are plain JSON with no id, so one is kept beside each and handed on to its edit
const ids = new WeakMap<object, number>();
let next = 0;
const idOf = (r: object) => {
  if (!ids.has(r)) ids.set(r, ++next);
  return ids.get(r) as number;
};

/** A header's filter key and its popover: the column's rules, each edited with its field locked. */
export function ColumnFilter({ column, field, rules, onRulesChange, labels }: ColumnFilterProps) {
  const L = useWords("core-col-filter", COL_FILTER_LABELS, labels);
  const [open, setOpen] = useState(false);
  const all = rules.rules;
  // every top-level rule on the column's field (a filter bar may hold two: over 10 and under 100), each its own row
  const mine = (r: FilterRule | FilterGroup): r is FilterRule => !isGroup(r) && r.field === field.id;
  const own = all.filter(mine);
  const ready = (r: FilterRule) => ruleReady(r, [field]);
  const on = own.some(ready);
  // with none, one blank row, the same between draws until it is edited
  const blank = useMemo(() => ({ field: field.id, op: opsFor(field.kind)[0] as FilterOp }), [field.id, field.kind]);
  const put = (rs: readonly (FilterRule | FilterGroup)[]) => onRulesChange({ ...rules, rules: rs });
  // closing: a rule left with nothing to pick goes
  const shut = () => {
    setOpen(false);
    if (!own.every(ready)) put(all.filter((r) => !mine(r) || ready(r)));
  };
  const name = L.filter.replace("{column}", column);
  return (
    <Popover
      aria-label={name}
      side="bottom"
      align="end"
      open={open}
      onOpenChange={(o) => (o ? setOpen(true) : shut())}
      trigger={
        <Key
          size={24}
          intent="ghost"
          icon={<Icon icon={ListFilter} size={14} />}
          label={on ? L.filtered.replace("{column}", column) : name}
          data-slot="column-filter"
          data-on={on || undefined}
          onPointerDown={keep}
        />
      }
    >
      {(own.length ? own : [blank]).map((rule) => (
        <RuleRow
          key={idOf(rule)}
          fields={[field]}
          value={rule}
          onValueChange={(r) => {
            ids.set(r, idOf(rule));
            put(own.includes(rule) ? all.map((x) => (x === rule ? r : x)) : [...all, r]);
          }}
          lockField
          labels={labels?.rule}
        />
      ))}
      <div data-slot="column-filter-keys">
        {own.length > 0 && (
          <Key
            size={28}
            intent="ghost"
            onClick={() => {
              put(all.filter((r) => !mine(r)));
              setOpen(false);
            }}
          >
            {L.remove}
          </Key>
        )}
        <Key size={28} intent="solid" onClick={shut}>
          {L.done}
        </Key>
      </div>
    </Popover>
  );
}
