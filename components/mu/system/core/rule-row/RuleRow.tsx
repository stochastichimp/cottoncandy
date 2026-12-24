"use client";
// @mu-release 1.0.0

/* ══ Rule row ══════════════════════════════════════════════
   One rule of a filter, edited in place: which field, which operator,
   what value, as three core controls on one line (the field and the
   operator as core selects as wide as their widest words, the value
   taking the rest), 8 apart, on the key's ladder (32 by default). Under
   600 of its own width it stacks them, one under another, full width.
   The value is drawn by its type, read from the field's kind and the
   operator (`ruleType`): words in the core field, picks in a core select
   of the field's options, yes or no in a core select. Every other type
   (a number, a range, a day, a span) takes an editor of yours from
   `editors`, keyed by its type, and with none it falls back to the core
   field, read and written as typed words ("12", "3..8", "2026-12-31",
   "7d"), so the slot is never empty; words it can't read say how to
   write them once the field is left. An operator that needs no value
   (is empty, is filled) draws no value slot. A new field kind or type
   reaches an editor through `typeOf`, with no change here. Held with a
   reason, the three stay focusable and the reason is said once, under
   the row. The rule is plain JSON (core/filter.ts); the row never
   filters. */

import "../tokens.css";
import "./rule-row.css";
import { type ComponentPropsWithoutRef, forwardRef, type ReactNode, useState } from "react";
import { cn } from "@/lib/utils";
import { parseDay } from "../dates";
import { Field } from "../field/Field";
import {
  FILTER_WORDS,
  type FilterField,
  type FilterOp,
  type FilterRange,
  type FilterRule,
  type FilterSpan,
  opsFor,
} from "../filter";
import { formatNumber, parseNumber } from "../format";
import type { Step } from "../key/Key";
import { type SomeOf, useWords } from "../language";
import { Select, SelectItem } from "../select/Select";

/** What a value is, so it finds its editor: `text`, `number`, `numbers` (a number range, `{ from, to }`), `date` (a
 *  "YYYY-MM-DD" day), `range` (`{ from, to }` days), `span` (`{ n, unit }`), `choice` (option values), `flag`
 *  (true or false), `none` (the operator needs none); or a name of yours, from `typeOf`. */
export type RuleType =
  | "text"
  | "number"
  | "numbers"
  | "date"
  | "range"
  | "span"
  | "choice"
  | "flag"
  | "none"
  | (string & {});

/** What an editor is handed: the rule's field and operator, its value and how to change it, and the row's look. */
export type RuleEditorProps = {
  field: FilterField;
  op: FilterOp;
  value: unknown;
  onValueChange: (value: unknown) => void;
  size: Step | 44;
  /** The value's name for a screen reader ("Value"). */
  label: string;
  disabled?: boolean;
  reason?: string;
  error?: ReactNode;
};
export type RuleEditor = (props: RuleEditorProps) => ReactNode;
/** Editors by value type: `{ date: (p) => <DateField … />, range: … }`. A type with none takes the core field. */
export type RuleEditors = Partial<Record<RuleType, RuleEditor>>;

export type RuleRowLabels = {
  /** The row's name, for a screen reader. */
  rule: string;
  field: string;
  op: string;
  value: string;
  /** An operator's words in its menu; left out, core/filter's. */
  ops: Partial<Record<FilterOp, string>>;
  yes: string;
  no: string;
  /** The value select's words while nothing is picked. */
  pick: string;
  /** What a typed value looks like, by type: the field's placeholder, and `{example}` in `wrong`. */
  example: Partial<Record<RuleType, string>>;
  /** Said under a typed value it can't read, once the field is left. */
  wrong: string;
};
export const RULE_ROW_LABELS: RuleRowLabels = {
  rule: "Rule",
  field: "Field",
  op: "Operator",
  value: "Value",
  ops: {},
  yes: "Yes",
  no: "No",
  pick: "Pick some",
  example: {
    text: "Words",
    number: "12",
    numbers: "3..8",
    date: "2026-12-31",
    range: "2026-12-01..2026-12-31",
    span: "7d, 2w or 1m",
  },
  wrong: "Write it as {example}",
};

/** A rule's value type, from its field's kind and its operator. */
export const ruleType = (field: FilterField, op: FilterOp): RuleType =>
  op === "empty" || op === "filled"
    ? "none"
    : field.kind === "number"
      ? op === "inRange"
        ? "numbers"
        : "number"
      : field.kind === "date"
        ? op === "inRange"
          ? "range"
          : op === "inLast" || op === "inNext"
            ? "span"
            : "date"
        : field.kind === "choices"
          ? "choice"
          : field.kind;

// typed words for the types the core field stands in for: how a value is written, and read back (undefined: can't).
// A number is read in the page's locale (core/format), as the rest of the system reads one
const num = (t: string) => {
  const n = parseNumber(t);
  return Number.isNaN(n) ? undefined : n;
};
const written = (v: unknown) =>
  typeof v === "number" ? formatNumber(v, { useGrouping: false, maximumFractionDigits: 20 }) : `${v ?? ""}`;
// a range as core/filter holds it, { from, to }, for numbers and days alike: either end may be open, never both
const ends = <T,>(read: (x: string) => T | undefined): [(v: unknown) => string, (t: string) => unknown] => [
  (v) => (v ? `${written((v as FilterRange).from)}..${written((v as FilterRange).to)}` : ""),
  (t) => {
    const [a = "", b = "", more] = t.split("..");
    // an end left blank is open (null); one it can't read is undefined
    const from = a.trim() ? read(a) : null;
    const to = b.trim() ? read(b) : null;
    return more === undefined && t.includes("..") && (from ?? to) != null && from !== undefined && to !== undefined
      ? { from: from ?? undefined, to: to ?? undefined }
      : undefined;
  },
];
const day = (t: string) => parseDay(t) ?? undefined;
const UNITS: Record<string, FilterSpan["unit"]> = { d: "day", w: "week", m: "month" };
const TYPED: Record<string, [(v: unknown) => string, (t: string) => unknown]> = {
  number: [written, num],
  numbers: ends(num),
  date: [written, day],
  range: ends(day),
  span: [
    (v) => (v ? `${(v as FilterSpan).n}${(v as FilterSpan).unit[0]}` : ""),
    (t) => {
      // a span of none is no span
      const m = /^\s*([1-9]\d*)\s*([dwm])\s*$/i.exec(t);
      return m && { n: +(m[1] ?? 0), unit: UNITS[m[2]?.toLowerCase() ?? ""] };
    },
  ],
};
const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** The core field as a value's editor: typed words, read by the type; words it can't read keep the value unset (a
 *  rule not yet whole picks every row) and say how to write it once the field is left. */
function Typed({
  type,
  field: _field,
  op: _op,
  value,
  onValueChange,
  label,
  error,
  example,
  wrong,
  ...rest
}: RuleEditorProps & { type: RuleType; example?: string; wrong: string }) {
  const [show, read] = TYPED[type] ?? [written, (t: string) => t || undefined];
  const [text, setText] = useState(() => show(value));
  const [was, setWas] = useState(value);
  // the words it was left with: said once it is left, never while a figure is half typed
  const [left, setLeft] = useState<string>();
  // a value set from outside (another field picked, a rule loaded) puts its words back; its own echo never does
  if (!same(value, was)) {
    setWas(value);
    if (!same(value, read(text))) setText(show(value));
  }
  const bad = text.trim() && read(text) == null;
  return (
    <Field
      {...rest}
      aria-label={label}
      placeholder={example}
      value={text}
      // never undefined, so the field keeps its frame and is never remade (nor loses focus) as the words turn wrong
      // and right; an empty line takes no room (rule-row.css)
      error={error ?? (left === text && bad ? wrong.replace("{example}", example ?? "") : null)}
      onBlur={() => setLeft(text)}
      onChange={(e) => {
        setText(e.target.value);
        const v = read(e.target.value) ?? undefined;
        setWas(v);
        onValueChange(v);
      }}
    />
  );
}

export type RuleRowProps = Omit<ComponentPropsWithoutRef<"fieldset">, "defaultValue" | "onChange" | "disabled"> & {
  /** What can be filtered: core/filter's fields. */
  fields: readonly FilterField[];
  /** The rule, when you hold it (with onValueChange). */
  value?: FilterRule;
  /** The rule it starts with, then it holds its own; left out, the first field's first operator. */
  defaultValue?: FilterRule;
  /** Called with the whole rule after each change: a new field takes its kind's first operator and no value. */
  onValueChange?: (rule: FilterRule) => void;
  /** The field can't change (a column's own filter): it shows read-only. */
  lockField?: boolean;
  /** Editors of yours by value type; a type with none takes the core field. */
  editors?: RuleEditors;
  /** A rule's value type, when yours differs from `ruleType` (a "tag" editor for one choices field). */
  typeOf?: (field: FilterField, op: FilterOp) => RuleType;
  /** On the key's ladder: 24, 28, 32 (the default), 36, 40; or 44, the finger's step. */
  size?: Step | 44;
  disabled?: boolean;
  /** Why it can't be changed now (with `disabled`): the three stay focusable and say so, once, under the row. */
  reason?: string;
  /** What is wrong with the value, in words, on the value's line. */
  error?: ReactNode;
  labels?: SomeOf<RuleRowLabels>;
};

/** One rule's field, operator and value, on one line (stacked under 600 of its own width). */
export const RuleRow = forwardRef<HTMLFieldSetElement, RuleRowProps>(function RuleRow(
  {
    fields,
    value,
    defaultValue,
    onValueChange,
    lockField,
    editors,
    typeOf = ruleType,
    size = 32,
    disabled,
    reason,
    error,
    labels,
    className,
    ...rest
  },
  ref,
) {
  const L = useWords("core-rule-row", RULE_ROW_LABELS, labels);
  const start = fields[0];
  const [own, setOwn] = useState<FilterRule | undefined>(
    () => defaultValue ?? (start && { field: start.id, op: opsFor(start.kind)[0] as FilterOp }),
  );
  const rule = value ?? own;
  const field = fields.find((f) => f.id === rule?.field) ?? start;
  if (!rule || !field) return null;
  const set = (next: FilterRule) => {
    setOwn(next);
    onValueChange?.(next);
  };
  const ops = opsFor(field.kind);
  const op = ops.includes(rule.op) ? rule.op : (ops[0] as FilterOp);
  const type = typeOf(field, op);
  const held = { size, disabled, reason };
  const opWords = (o: FilterOp) => L.ops[o] ?? FILTER_WORDS[o];
  // a select's name carries its words too, so a cut one (a narrow row) still says them all
  const said = (name: string, words: unknown) => (words ? `${name}, ${words}` : name);
  const options = Object.fromEntries((field.options ?? []).map((o) => [o.value, o.label]));
  const picks = Array.isArray(rule.value) ? rule.value.map(String) : [];
  const shared: RuleEditorProps = {
    ...held,
    field,
    op,
    value: rule.value,
    label: L.value,
    error,
    onValueChange: (v) => set({ field: field.id, op, value: v }),
  };
  const mine = editors?.[type];
  const shown =
    type === "none" ? null : mine ? (
      mine(shared)
    ) : type === "choice" ? (
      <Select
        {...held}
        multiple
        aria-label={said(L.value, picks.map((v) => options[v] ?? v).join(", "))}
        error={error}
        items={options}
        placeholder={L.pick}
        value={picks}
        onValueChange={(v) => shared.onValueChange(v)}
      >
        {field.options?.map((o) => (
          <SelectItem key={o.value} value={o.value}>
            {o.label}
          </SelectItem>
        ))}
      </Select>
    ) : type === "flag" ? (
      <Select
        {...held}
        aria-label={L.value}
        error={error}
        items={{ true: L.yes, false: L.no }}
        placeholder={L.pick}
        value={typeof rule.value === "boolean" ? String(rule.value) : null}
        onValueChange={(v) => shared.onValueChange(v == null ? undefined : v === "true")}
      >
        <SelectItem value="true">{L.yes}</SelectItem>
        <SelectItem value="false">{L.no}</SelectItem>
      </Select>
    ) : (
      // a type with no editor of yours: the core field, as typed words (keyed so a new field or type starts afresh)
      <Typed key={`${field.id}:${type}`} {...shared} type={type} example={L.example[type]} wrong={L.wrong} />
    );
  return (
    <fieldset
      data-slot="rule-row"
      aria-label={L.rule}
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-held={disabled && reason ? "" : undefined}
      className={cn("mu-rule-row", className)}
    >
      <div className="mu-rule-row-line">
        <Select
          {...held}
          fit="items"
          readOnly={lockField}
          aria-label={said(L.field, field.label)}
          items={Object.fromEntries(fields.map((f) => [f.id, f.label]))}
          value={field.id}
          onValueChange={(id) => {
            const f = fields.find((x) => x.id === id);
            if (f && f.id !== field.id) set({ field: f.id, op: opsFor(f.kind)[0] as FilterOp });
          }}
        >
          {fields.map((f) => (
            <SelectItem key={f.id} value={f.id}>
              {f.label}
            </SelectItem>
          ))}
        </Select>
        <Select
          {...held}
          fit="items"
          aria-label={said(L.op, opWords(op))}
          // every kind's words, so the operator is as wide in every row of one list and the values line up
          items={Object.fromEntries(fields.flatMap((f) => opsFor(f.kind)).map((o) => [o, opWords(o)]))}
          value={op}
          onValueChange={(o) => {
            const next = o as FilterOp;
            // the value stays while its type does (has → is keeps the words); otherwise it starts again
            set({ field: field.id, op: next, value: typeOf(field, next) === type ? rule.value : undefined });
          }}
        >
          {ops.map((o) => (
            <SelectItem key={o} value={o}>
              {opWords(o)}
            </SelectItem>
          ))}
        </Select>
        {shown != null && <div className="mu-rule-row-value">{shown}</div>}
      </div>
      {disabled && reason && (
        // each control says it to a reader; the eye reads it once, from the row's start edge
        <p className="mu-rule-row-why" aria-hidden="true">
          {reason}
        </p>
      )}
    </fieldset>
  );
});
