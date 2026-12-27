"use client";
// @mu-release 1.0.0

/* ══ Tree ══════════════════════════════════════════════════
   Rows in folders, a person moves through by keys: one tab stop, ↑ ↓ to
   the row before or after, Home and End to the ends, typing a row's first
   letters jumps to it (core useRoving). → opens a closed folder, or goes
   to its first row; ← closes an open one, or goes to the folder it sits
   in (turned in right-to-left words). * opens every folder beside this
   one. Space picks; Enter, or a double press, opens (`onOpen`), or opens
   and closes a folder where nothing else does.

   With `select="many"` a box leads each row: Space or a press picks one
   more, Shift with an arrow, Home, End, Space or a press picks every row
   in view from the last pick to here, and ⌘A or Ctrl+A every row in view.

   Rows are the list's: 32 (36 with `size={36}`), 44 to a finger, each
   level in by its chevron and the gap. A folder with `loads` and no rows
   yet is busy (a turning mark under it, until its rows come); one with
   `failed` says so under it, with Try again (`onRetry`). An off row is
   at 0.45 and says why at its end. Picked is a 3% wash (6% for the one
   pick), keyboard focus the core ring. The chevron turns over a box's
   growing time. With nothing at all, it says so (ListEmpty). */

import "../tokens.css";
import "./tree.css";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactNode,
  useImperativeHandle,
  useRef,
} from "react";
import { cn } from "@/lib/utils";
import { CheckboxBox } from "../checkbox/Checkbox";
import { useValue } from "../float";
import { Icon, type IconGlyph } from "../icon/Icon";
import { ChevronRight } from "../icon/icons";
import { composing, focusBy } from "../input";
import { type SomeOf, useWords } from "../language";
import { type LIST_SIZES, ListEmpty, useRoving } from "../list/List";
import { Mark } from "../marks/Marks";

export type TreeNode = {
  id: string;
  title: string;
  /** A glyph from core icon, at 16 before the words. */
  icon?: IconGlyph;
  /** What stands at the row's end (a count, a size, a time). */
  end?: ReactNode;
  /** Its rows: a folder (an empty array is an empty folder, open with nothing under it). */
  nodes?: TreeNode[];
  /** A folder whose rows come when it opens: busy while `nodes` is missing. */
  loads?: boolean;
  /** Its rows could not come: what went wrong, said under it with Try again. */
  failed?: string;
  disabled?: boolean;
  /** Why it is off (with `disabled`): said at the row's end. */
  reason?: string;
  /** What stands in the words' place for now (a field to rename it in); the row's end gives way to it. */
  edit?: ReactNode;
};

export type TreeLabels = { loading: string; retry: string; empty: string };
export const TREE_LABELS: TreeLabels = { loading: "Loading", retry: "Try again", empty: "Nothing here" };

export type TreeProps = Omit<
  ComponentPropsWithoutRef<"div">,
  "role" | "onSelect" | "onClick" | "onDoubleClick" | "onKeyDown" | "onFocus"
> & {
  nodes: TreeNode[];
  /** The open folders' ids (controlled), or where they start. */
  openNodes?: string[];
  defaultOpenNodes?: string[];
  onOpenNodesChange?: (ids: string[]) => void;
  /** "one" (the default): one row picked; "many": a box before each row. */
  select?: "one" | "many";
  selected?: string[];
  defaultSelected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** Enter or a double press on a row. */
  onOpen?: (node: TreeNode) => void;
  /** Try again, under a folder that `failed`. */
  onRetry?: (node: TreeNode) => void;
  size?: (typeof LIST_SIZES)[number];
  /** What the tree is, for a screen reader ("Files"). */
  label?: string;
  labels?: SomeOf<TreeLabels>;
  /** A key on a row, before the tree's own; `preventDefault` and the tree leaves it (F2, Delete). */
  onRowKey?: (e: KeyboardEvent, node: TreeNode) => void;
  /** More for a row's element: data marks, a drop target's handlers. */
  rowProps?: (node: TreeNode) => object | undefined;
};

/* a row in view: its level (each row's place among those beside it is the browser's count, by level) and the row it
   sits under, by index */
type Row = { node: TreeNode; level: number; up: number; note?: "busy" | "failed" };

const folder = (n: TreeNode) => n.nodes !== undefined || !!n.loads || !!n.failed;
// a press or a key in a control a row holds (a node's `edit`, a key in its end) is the control's, never the row's
const inOwn = (t: EventTarget) => !!(t as Element).closest("input, button, a[href], [data-own]");

/* the rows in view, in order: each open folder's rows (or its one note) after it */
function flat(nodes: TreeNode[], open: Set<string>, level = 1, up = -1, out: Row[] = []) {
  for (const node of nodes) {
    const at = out.push({ node, level, up }) - 1;
    if (!folder(node) || !open.has(node.id)) continue;
    const note = node.failed ? "failed" : node.nodes ? undefined : "busy";
    if (note) out.push({ node, level: level + 1, up: at, note });
    else flat(node.nodes ?? [], open, level + 1, at, out);
  }
  return out;
}

export const Tree = forwardRef<HTMLDivElement, TreeProps>(function Tree(
  {
    nodes,
    openNodes,
    defaultOpenNodes,
    onOpenNodesChange,
    select,
    selected,
    defaultSelected,
    onSelectedChange,
    onOpen,
    onRetry,
    size = 32,
    label,
    labels,
    onRowKey,
    rowProps,
    className,
    ...rest
  },
  ref,
) {
  const el = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => el.current as HTMLDivElement);
  const words = useWords("core-tree", TREE_LABELS, labels);
  const many = select === "many";
  // each held by the host, or by the tree when it isn't
  const [open, setOpen] = useValue(openNodes, defaultOpenNodes ?? [], onOpenNodesChange);
  const [picked, setPicked] = useValue(selected, defaultSelected ?? [], onSelectedChange);
  // the last pick a range runs from; a Shift with the keys, until the focus lands
  const anchor = useRef("");
  const wide = useRef(false);
  const rows = flat(nodes, new Set(open));
  // the rows a pick may take: in view, never a note, never off
  const live = rows.filter((r) => !r.note && !r.node.disabled).map((r) => r.node.id);
  const isOpen = (n: TreeNode) => open.includes(n.id);

  const rowOf = (x: EventTarget | null) => rows[Number((x as Element).closest<HTMLElement>("[data-at]")?.dataset.at)];
  const toggle = (n: TreeNode, to = !isOpen(n)) => {
    if (!n.disabled && folder(n) && to !== isOpen(n)) setOpen(to ? [...open, n.id] : open.filter((id) => id !== n.id));
  };
  const range = (to: string) => {
    const b = live.indexOf(to);
    const a = live.indexOf(anchor.current);
    if (b >= 0) setPicked(live.slice(Math.min(a < 0 ? b : a, b), Math.max(a, b) + 1));
  };
  const pick = (n: TreeNode, shift?: boolean) => {
    if (n.disabled) return;
    if (!many) return setPicked([n.id]);
    if (shift) return range(n.id);
    anchor.current = n.id;
    setPicked(picked.includes(n.id) ? picked.filter((id) => id !== n.id) : [...picked, n.id]);
  };
  // to the folder a row sits in; Try again goes there first, as the note it stood on gives way to the busy one
  const up = (r: Row) => focusBy(el.current?.children[r.up] as HTMLElement);
  const retry = (r: Row) => {
    up(r);
    onRetry?.(r.node);
  };
  const act = (n: TreeNode) => (n.disabled ? undefined : onOpen ? onOpen(n) : folder(n) ? toggle(n) : pick(n));

  useRoving(el, {
    typeahead: true,
    onKey: (e, item) => {
      if (composing(e)) return;
      const r = rowOf(item);
      if (!r) return;
      const n = r.node;
      if (!r.note) onRowKey?.(e, n);
      if (e.defaultPrevented) return;
      const rtl = getComputedStyle(item).direction === "rtl";
      const k = e.key === "ArrowRight" ? (rtl ? "out" : "in") : e.key === "ArrowLeft" ? (rtl ? "in" : "out") : e.key;
      // Shift with ↑ ↓ Home End: the move is the list's; where the focus lands, the range runs to (below)
      wide.current = many && e.shiftKey && e.key.length > 1;
      if (wide.current && !anchor.current) anchor.current = n.id;
      if (r.note && k !== "out") {
        if (k !== "Enter" && k !== " ") return;
        retry(r);
      } else if (k === "in" && folder(n)) {
        const next = item.nextElementSibling as HTMLElement | null;
        if (!isOpen(n)) toggle(n, true);
        else if (next && rowOf(next)?.up === rows.indexOf(r)) focusBy(next);
      } else if (k === "out") {
        if (!r.note && isOpen(n) && !n.disabled) toggle(n, false);
        else up(r);
      } else if (k === "*")
        setOpen([
          ...open,
          ...rows
            .filter((x) => !x.note && x.up === r.up && folder(x.node) && !x.node.disabled && !isOpen(x.node))
            .map((x) => x.node.id),
        ]);
      else if (k === " ") pick(n, e.shiftKey);
      else if (k === "Enter") act(n);
      else return;
      e.preventDefault();
    },
  });

  const own = {
    "data-slot": "tree",
    ...rest,
    ref: el,
    "data-mu-system": "core",
    "data-size": size,
    className: cn("mu-tree", className),
  };
  if (!nodes.length)
    return (
      <div {...own}>
        <ListEmpty title={words.empty} />
      </div>
    );
  return (
    <div
      aria-label={label}
      {...own}
      role="tree"
      aria-multiselectable={many || undefined}
      onFocus={(e) => {
        const r = rowOf(e.target);
        if (wide.current && r && !r.note) range(r.node.id);
      }}
      onKeyDown={(e) => {
        if (composing(e)) return;
        wide.current = false;
        // ⌘A or Ctrl+A: every row in view (the list's keys never see a held ⌘); in a row's own control it is the control's
        if (many && !inOwn(e.target) && (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "a") {
          e.preventDefault();
          setPicked(live);
        }
      }}
      onClick={(e) => {
        const r = rowOf(e.target);
        if (!r) return;
        // a Shift press picks a range, never the words between
        if (e.shiftKey) getSelection()?.removeAllRanges();
        if (r.note) {
          if (r.note === "failed") retry(r);
        } else if ((e.target as Element).closest(".mu-tree-twisty")) toggle(r.node);
        else if (!inOwn(e.target)) pick(r.node, e.shiftKey);
      }}
      onDoubleClick={(e) => {
        const r = rowOf(e.target);
        if (r && !r.note && !(e.target as Element).closest(".mu-tree-twisty") && !inOwn(e.target)) act(r.node);
      }}
    >
      {rows.map((r, at) => {
        const n = r.node;
        const head = !r.note && folder(n);
        const failed = r.note === "failed";
        // a busy folder's note takes no focus (its folder says it, aria-busy) but a reader can read it
        const hide = r.note && !failed;
        // an off row says why at its end, in its end's place
        const edit = !r.note && n.edit;
        const end = r.note ? failed && words.retry : edit ? null : (n.disabled && n.reason) || n.end;
        return (
          <div
            {...(r.note ? null : rowProps?.(n))}
            key={`${n.id}${r.note ?? ""}`}
            data-at={at}
            data-id={n.id}
            data-note={r.note}
            className="mu-tree-row"
            style={
              {
                // each level in by its chevron and the gap (16 to a finger), and never past the words' own 15em
                "--mu-tree-at": `min(${r.level - 1} * var(--mu-tree-in, calc(var(--mu-icon-md) + var(--mu-tree-gap))), 100% - 15em)`,
                // the room the row has for its end: none under 17em, where the words take it (a note's key and an off
                // row's reason stay)
                "--mu-tree-room": r.note || n.disabled ? undefined : "(100cqi - 17em) * 99",
              } as CSSProperties
            }
            role="treeitem"
            tabIndex={hide ? undefined : -1}
            data-rove={hide ? undefined : ""}
            aria-level={r.level}
            aria-expanded={head ? isOpen(n) : undefined}
            aria-selected={r.note ? undefined : picked.includes(n.id) || (many ? false : undefined)}
            aria-disabled={n.disabled || undefined}
            aria-busy={rows[at + 1]?.note === "busy" || undefined}
          >
            <span className={cn("mu-tree-twisty", head && "mu-hit")} aria-hidden="true">
              {head && <Icon icon={ChevronRight} size={14} />}
            </span>
            {r.note ? (
              <Mark mark={failed ? "failed" : "running"} size={14} />
            ) : (
              many && <CheckboxBox checked={picked.includes(n.id)} />
            )}
            {!r.note && n.icon && <Icon icon={n.icon} size={16} />}
            {edit || (
              <span className="mu-tree-words" data-words="">
                {r.note === "busy" ? words.loading : r.note ? n.failed : n.title}
              </span>
            )}
            {end != null && end !== false && <span className="mu-tree-end">{end}</span>}
          </div>
        );
      })}
    </div>
  );
});
