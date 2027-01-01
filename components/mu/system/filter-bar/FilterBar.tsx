"use client";
// @mu-release 1.0.0

/* ══ Filter bar ══════════════════════════════════════════════
   The rules over a table or a list, in one row: a chip per rule (its
   field quiet, then its words, then a ×), Add rule and Clear. The chip's
   words are core/filter's own, so the bar says what the rows say. A
   chip opens its rule as a core rule row: on a desk in a core popover by
   the chip, with Remove and Done under it; on a phone in a core sheet
   from the bottom, the same two keys at the thumb. A rule changes as it
   is edited, so the rows follow at once; Done only closes.

   Add rule adds the first field's rule and opens it, its field free to
   change; a rule still not whole when it closes goes again. A group
   inside the group (from the filter builder) is one chip of its words,
   removed whole and edited in the builder. With "any" at the top, the
   row starts with the words that say so.

   The value is core/filter's group, the one a data table's `rules`
   takes, a typed query and a rule builder edit: `rules` and
   `onRulesChange`, held by you or by itself. It never filters.

   Keys are the parts' own: Tab through each chip's words and its ×, then
   Add rule and Clear; Enter or Space opens a rule, Esc closes it, focus
   back on its chip. A removed rule hands focus to the chip that takes its
   place, or to Add rule after the last. What changed is said once, with how many
   rules are whole: "Rule removed, 2 rules". */

import "../core/tokens.css";
import "./filter-bar.css";
import { type ComponentProps, forwardRef, type ReactNode, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { announce } from "../core/announcer/Announcer";
import { Chip } from "../core/chip/Chip";
import {
  FILTER_WORDS,
  type FilterField,
  type FilterGroup,
  type FilterOp,
  type FilterWords,
  isGroup,
  opsFor,
  opWithValue,
  ruleCount,
  ruleReady,
  rulesToWords,
} from "../core/filter";
import { usePhone, useValue } from "../core/float";
import { type Plural, plural } from "../core/format";
import { Icon } from "../core/icon/Icon";
import { Plus } from "../core/icon/icons";
import { focusBy } from "../core/input";
import { Key, type Step } from "../core/key/Key";
import { type SomeOf, useWords } from "../core/language";
import { useLocale } from "../core/locale";
import { Popover } from "../core/popover/Popover";
import { type RuleEditors, RuleRow, type RuleRowLabels, type RuleType } from "../core/rule-row/RuleRow";
import { Sheet } from "../core/sheet/Sheet";

export type FilterBarLabels = {
  /** The bar's name, for a screen reader. */
  bar: string;
  add: string;
  clear: string;
  remove: string;
  done: string;
  /** Before the chips when any one rule will do. */
  any: string;
  /** A group inside the group, before its words. */
  group: string;
  added: string;
  removed: string;
  cleared: string;
  /** How many rules are whole, said after each change. */
  count: Plural;
  /** The rule row's words. */
  rule: SomeOf<RuleRowLabels>;
  /** core/filter's words for the chips ("is over"); the `words` prop wins over them. */
  words: FilterWords;
};
export const FILTER_BAR_LABELS: FilterBarLabels = {
  bar: "Filters",
  add: "Add rule",
  clear: "Clear",
  remove: "Remove",
  done: "Done",
  any: "Any of",
  group: "Group",
  added: "Rule added",
  removed: "Rule removed",
  cleared: "Rules cleared",
  count: { one: "{count} rule", other: "{count} rules" },
  rule: {},
  words: FILTER_WORDS,
};

export type FilterBarProps = Omit<ComponentProps<"div">, "ref" | "children" | "defaultValue" | "onChange"> & {
  /** What can be filtered: core/filter's fields, the data table's own (any row type: the bar never reads a row). */
  fields: readonly FilterField<never>[];
  /** The rules, when you hold them (with onRulesChange): the group a data table's `rules` takes. */
  rules?: FilterGroup;
  /** The rules it starts with, then it holds its own; left out, none. */
  defaultRules?: FilterGroup;
  /** Called with the whole group after each change. */
  onRulesChange?: (rules: FilterGroup) => void;
  /** Editors of yours by value type, for the rule row (a date field's day picker). */
  editors?: RuleEditors;
  /** Its keys' height: 28, or 32 beside a field or keys of 32. */
  size?: Exclude<Exclude<Exclude<Step, 24>, 36>, 40>;
  /** A rule's value type, when yours differs from the rule row's. */
  typeOf?: (field: FilterField, op: FilterOp) => RuleType;
  /** Your own words for the chips ("is over"), key by key; left out, the language pack's, then core/filter's. */
  words?: FilterWords;
  /** Yours, at the row's end: a count ("12 of 40"), a saved view's key. */
  end?: ReactNode;
  disabled?: boolean;
  /** Why the rules can't be changed now (with `disabled`): each chip still opens, to read its rule. */
  reason?: string;
  labels?: SomeOf<FilterBarLabels>;
};

const NONE: FilterGroup = { match: "all", rules: [] };
const glyph = <Icon icon={Plus} size={14} />;

/** The rules as a row of chips, each opening its rule; Add rule and Clear after them. */
export const FilterBar = forwardRef<HTMLDivElement, FilterBarProps>(function FilterBar(
  {
    fields: given,
    rules,
    defaultRules = NONE,
    onRulesChange,
    size = 28,
    editors,
    typeOf,
    words,
    end,
    disabled,
    reason,
    labels,
    className,
    ...rest
  },
  ref,
) {
  const L = useWords("filter-bar", FILTER_BAR_LABELS, labels);
  const locale = useLocale();
  // the fields' row reader is the table's business: nothing here reads a row
  const fields = given as readonly FilterField[];
  const [group, setGroup] = useValue(rules, defaultRules, onRulesChange);
  const phone = usePhone();
  const list = useRef<HTMLUListElement>(null);
  const anchor = useRef<HTMLElement>(null);
  // the rule open (its place in the group), the last one opened (shown while its layer leaves), one just added
  const [open, setOpen] = useState<number | null>(null);
  const [last, setLast] = useState(0);
  const [fresh, setFresh] = useState<number | null>(null);
  // where focus goes once a removed chip has left: its place, the part pressed (the × or the words)
  const land = useRef<[number, number] | null>(null);
  useEffect(() => {
    const to = land.current;
    if (!to || !list.current) return;
    land.current = null;
    const items = list.current.children;
    const li = items[Math.min(to[0], items.length - 1)];
    const parts = li?.querySelectorAll<HTMLElement>("button");
    focusBy(parts?.[to[1]] ?? parts?.[0]);
  });
  const held = !!disabled;
  const W = { ...FILTER_WORDS, ...L.words, ...words };
  const all = group.rules;
  const say = (next: FilterGroup, what?: string) => {
    const n = plural(ruleCount(next, fields), L.count, locale);
    announce(list.current, what ? `${what}, ${n}` : n, { group: "mu-filter-bar" });
  };
  const put = (next: FilterGroup, what?: string) => {
    if (what || ruleCount(next, fields) !== ruleCount(group, fields)) say(next, what);
    setGroup(next);
  };
  const drop = (i: number, part = 0) => {
    land.current = [i, part];
    if (fresh === i) setFresh(null);
    put({ ...group, rules: all.filter((_, at) => at !== i) }, L.removed);
  };
  const show = (i: number | null) => {
    if (i === null && open !== null && fresh === open) {
      const r = all[open];
      setFresh(null);
      // a rule added and left with nothing to pick goes again
      if (r && !isGroup(r) && !ruleReady(r, fields)) drop(open);
    }
    if (i !== null) setLast(i);
    setOpen(i);
  };
  const add = () => {
    const f = fields[0];
    if (!f) return;
    const at = all.length;
    put({ ...group, rules: [...all, { field: f.id, op: opsFor(f.kind)[0] as FilterOp }] }, L.added);
    setFresh(at);
    setLast(at);
    setOpen(at);
  };
  const at = open ?? last;
  const rule = all[at];
  const one = rule && !isGroup(rule) ? rule : null;
  const field = one && fields.find((f) => f.id === one.field);
  const row = one && (
    <RuleRow
      fields={fields}
      value={one}
      onValueChange={(r) => put({ ...group, rules: all.map((x, i) => (i === at ? r : x)) })}
      lockField={fresh !== at}
      editors={editors}
      typeOf={typeOf}
      size={phone ? 44 : 32}
      disabled={disabled}
      reason={reason}
      labels={L.rule}
    />
  );
  const keys = (size: Step) => (
    <>
      {!held && (
        <Key
          size={size}
          intent="ghost"
          onClick={() => {
            drop(at);
            setOpen(null);
          }}
        >
          {L.remove}
        </Key>
      )}
      <Key size={size} intent="solid" onClick={() => show(null)}>
        {L.done}
      </Key>
    </>
  );
  const name = fresh === at ? L.add : (field?.label ?? L.add);
  return (
    <div
      {...rest}
      ref={ref}
      data-mu-system
      data-slot="filter-bar"
      data-size={size}
      className={cn("mu-filter-bar", className)}
    >
      {group.match === "any" && all.length > 1 && <span className="mu-filter-bar-any">{L.any}</span>}
      <ul ref={list} aria-label={L.bar} className="mu-filter-bar-list">
        {all.map((r, i) => {
          const inner = isGroup(r);
          const f = inner ? null : fields.find((x) => x.id === r.field);
          const label = inner ? L.group : (f?.label ?? r.field);
          const told = inner
            ? rulesToWords(r, fields, W, locale)
            : rulesToWords({ match: "all", rules: [r] }, fields, W, locale);
          // the rule's words after its field's name; a rule not yet whole says its operator and waits
          const value =
            (told.startsWith(`${label} `) ? told.slice(label.length + 1) : told) ||
            (inner ? "…" : opWithValue(W[r.op], "…"));
          return (
            // rules carry no ids: a chip is its place in the group
            <li key={String(i)} className="mu-filter-bar-item">
              <Chip
                ref={i === at ? anchor : undefined}
                label={label}
                value={value}
                onRemove={held ? undefined : () => drop(i, 1)}
                onOpen={inner ? undefined : () => show(i)}
              />
            </li>
          );
        })}
        <li className="mu-filter-bar-item">
          <Key size={size} intent="ghost" icon={glyph} disabled={disabled} reason={reason} onClick={add}>
            {L.add}
          </Key>
        </li>
        {all.length > 0 && (
          <li className="mu-filter-bar-item">
            <Key
              size={size}
              intent="ghost"
              disabled={disabled}
              reason={reason}
              onClick={() => {
                land.current = [0, 0];
                setOpen(null);
                put(NONE, L.cleared);
              }}
            >
              {L.clear}
            </Key>
          </li>
        )}
      </ul>
      {end != null && <div className="mu-filter-bar-end">{end}</div>}
      {phone ? (
        <Sheet
          side="bottom"
          title={name}
          open={open !== null && !!row}
          onOpenChange={(o) => !o && show(null)}
          footer={keys(40)}
        >
          {row}
        </Sheet>
      ) : (
        <Popover
          anchor={anchor}
          aria-label={name}
          side="bottom"
          align="start"
          open={open !== null && !!row}
          onOpenChange={(o) => !o && show(null)}
        >
          {row}
          <div className="mu-filter-bar-keys">{keys(28)}</div>
        </Popover>
      )}
    </div>
  );
});
