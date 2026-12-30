"use client";
// @mu-release 1.0.0

/* ══ Paper page ════════════════════════════════════════════
   A document as it prints: an invoice, a statement, a receipt or a contract, read or written on the page itself.

   The page is data: who it is from, its dates, two parties, a text, a
   table, its sums and its notes, each part only when it is given, so one
   layout is every document of the business. It is paper: white by day and
   by night, and the same sheet on the screen, in print and in a file's
   small picture. `variant="bare"` takes the sheet away and follows the
   theme round it, for a drawer that is itself the page.

   `edit` writes on it. Nothing turns into a form: every word that may
   change is a field that looks like the words it holds, so Tab walks the
   page in reading order and the page never shifts as one is entered. A
   field shows the finished words at rest and its plain ones (`raw`) while
   it is held; Enter or leaving it hands them to `onCommit` with their
   path and go on to the next place, and past the end of the last line is a
   new one; Escape puts them back. A field may offer things as it is
   typed in (`offers`: saved items, customers), on the core list under it,
   so the hands never leave the words; one that is picked and not typed (a
   day) opens the host's own part over the page (`panel`). The page itself
   decides nothing: what a path means, what is wrong with it (`problems`)
   and what is offered are the host's. A line is moved by the grip in the
   page's margin (`onMoveLine`): carried, by Alt and the arrows, or from
   its menu, said each time, and ⌘Z on the grip takes it back.

   A page has a scale of its own: every measure is a multiple of one unit,
   a sixteenth of the reader's text size, and `thumb` makes that unit a
   share of the box it stands in, so a small picture of a page is the page. */

import "../core/tokens.css";
import "./paper-page.css";
import {
  type ComponentProps,
  type CSSProperties,
  Fragment,
  type HTMLAttributes,
  type ReactNode,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { useAction } from "../core/action";
import { useLast, usePhone } from "../core/float";
import { useEach } from "../core/held-each";
import { Icon, type IconGlyph } from "../core/icon/Icon";
import { GripVertical, Plus, X } from "../core/icon/icons";
import { focusBy } from "../core/input";
import { Key } from "../core/key/Key";
import { fill, useWords } from "../core/language";
import { List, ListItem } from "../core/list/List";
import { LIST_GRIP_LABELS } from "../core/list-grip/ListGrip";
import { Menu, MenuItem } from "../core/menu/Menu";
import { useLatest } from "../core/motion";
import { useMoveHistory } from "../core/move-history";
import { Popover } from "../core/popover/Popover";
import { type ReorderHandle, useReorder } from "../core/reorder";
import { Textarea } from "../core/textarea/Textarea";
import { UNSEEN } from "../core/unseen";

/* ── the page, as data ── */
/** A dated fact at the page's head: "Issued", "22 Dec 2026". */
export type PaperFact = { id: string; label: string; value: string };
/** A named block of lines: who it is billed to, how to pay. */
export type PaperBlock = { id: string; label: string; lines: readonly string[] };
export type PaperColumn = {
  id: string;
  label: string;
  /** Right-aligned, tabular. */
  numeric?: boolean;
  /** Left out on a narrow page. */
  narrow?: "hidden";
};
export type PaperRow = { id: string; cells: Readonly<Record<string, string>> };
export type PaperSum = { id: string; label: string; value: string; total?: boolean };
export type PaperText = { id: string; title?: string; body: string };
/** A document: every part is drawn only when it is there. The words are the document's own, in its own language. */
export type PaperData = {
  from: { name: string; mark?: ReactNode };
  /** The sheet it prints on; left out, the printer's own. */
  size?: "a4" | "letter";
  /** What it is, where its name isn't enough: "Statement". */
  title?: string;
  facts?: readonly PaperFact[];
  parties?: readonly PaperBlock[];
  text?: readonly PaperText[];
  table?: { label: string; columns: readonly PaperColumn[]; rows: readonly PaperRow[] };
  sums?: readonly PaperSum[];
  notes?: readonly PaperBlock[];
  /** Said over the page, such as "Paid on 23 December 2026". */
  stamp?: string;
  /** Under the notes: a code to pay with, a signature. */
  foot?: ReactNode;
};

/* ── writing on it ── */
/** Where a word stands: a fact, a party, a cell of a row, a note. */
export type PaperPath = `facts.${string}` | `parties.${string}` | `rows.${string}.${string}` | `notes.${string}`;
/** One thing a field offers while it is typed in. */
export type PaperOffer = {
  id: string;
  label: string;
  /** Quieter, on the name's own line. */
  hint?: string;
  /** What closes the row: a price. */
  end?: string;
  icon?: IconGlyph;
};
/** One place that can be written. */
export type PaperField = {
  /** Its name for a reader: "Pay by", "Price, line 2". */
  label: string;
  /** The words to write, where they aren't the ones shown: `110.00` for £110.00. */
  raw?: string;
  /** Said while there is nothing in it: "What was it for?". */
  placeholder?: string;
  inputMode?: HTMLAttributes<HTMLElement>["inputMode"];
  /** Enter starts a line (an address, a note); ⌘ or Ctrl with Enter, or leaving it, takes the words. */
  lines?: boolean;
  /** What to offer for the words typed so far ("" before any), the likeliest first: Enter takes the row under the keys.
   *  Nothing, and there is no list. */
  offers?: (typed: string) => readonly PaperOffer[];
  /** Only an offer is taken: words that are none of them go back to what stood here. */
  pick?: boolean;
  /** Pressed, not typed: the host's own part (a month) opens over the page; call `close` once it has its answer. */
  panel?: (close: () => void) => ReactNode;
  /** Where a sheet or a dialog that holds the page starts, when it isn't the first thing on it. */
  first?: boolean;
};
export type PaperEdit = {
  /** What can be written, by its path; nothing for words that stay as they are. */
  field: (at: PaperPath) => PaperField | undefined;
  /** The new words for a path, once, as typed. The host reads them, and answers with new `data`. A throw or a rejected
   *  promise keeps them in the field and goes to `onActionError`. */
  onCommit: (at: PaperPath, text: string) => unknown;
  /** The words so far, a moment after the last key: for a draft that keeps itself, and sums that follow. Words it can't
   *  read yet are left alone; nothing it does here is said. When the words are refused in the end, or given up, it is
   *  handed what stood before them. */
  onType?: (at: PaperPath, text: string) => void;
  /** An offer taken, with the words typed for it. */
  onTake?: (at: PaperPath, offer: string, typed: string) => unknown;
  /** What is wrong, by path: the field turns red and says so. */
  problems?: Partial<Record<PaperPath, string>>;
  /** The host's own part in a field's place (a customer picker, a calendar), or nothing for the page's own field. */
  editor?: (at: PaperPath, field: PaperField, value: string) => ReactNode;
  onAddLine?: () => unknown;
  onRemoveLine?: (row: string) => unknown;
  /** The lines in the order a person put them, by id: a grip stands beside each while there are two or more. On a narrow
   *  page there is no margin for it: offer the moves where `onOpenLine` shows the whole line. */
  onMoveLine?: (order: readonly string[]) => unknown;
  /** On a narrow page, where a column has gone: the line's last figure opens the whole line, for the host to show. */
  onOpenLine?: (row: string) => unknown;
  /** Keys beside "Add a line": tracked hours, a saved item. */
  more?: ReactNode;
};

/** Its own words, while it is written. The document's are in `data`. A pack gives them as "paper-page". */
export const PAPER_PAGE_LABELS = {
  addLine: "Add a line",
  removeLine: "Remove {line}",
  /** A line with no words yet, in the key above. */
  line: "line {n}",
  /** The key that opens a whole line on a narrow page. */
  openLine: "Change {line}",
  /** What describes a line's grip; its other words are the core's ("core-list-grip"). */
  moveHint: "To move it, hold Alt and press the up or down arrow.",
};
export type PaperPageLabels = Partial<typeof PAPER_PAGE_LABELS>;

export type PaperPageProps = Omit<ComponentProps<"article">, "children"> & {
  data: PaperData;
  /** Its name for a reader: "Invoice CC-1047". */
  label: string;
  /** `page`, a white sheet by day and by night; `bare`, no sheet, on the theme round it. */
  variant?: "page" | "bare";
  /** A small picture of it, as wide as its box: read as one picture, never written. */
  thumb?: boolean;
  /** Writes on it. */
  edit?: PaperEdit;
  labels?: PaperPageLabels;
  onActionError?: (error: unknown) => unknown;
};

export function PaperPage({
  data,
  label,
  variant = "page",
  thumb,
  edit: written,
  labels,
  onActionError,
  className,
  ref,
  ...rest
}: PaperPageProps) {
  const words = useWords("paper-page", PAPER_PAGE_LABELS, labels);
  const edit = thumb ? undefined : written;
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement);
  const { from, title, facts, parties, text, table, sums, notes, stamp, foot } = data;
  const paper = variant === "page";
  // what the page is stands over its dates, or leads the page when it has none
  const is = title && <h2 className="mu-paper-page-title">{title}</h2>;
  const rows = table?.rows ?? [];
  // a line that was just asked for takes the hands once it is drawn; one that went gives them to the line in its place
  const ids = rows.map((r) => r.id);
  const wants = useRef<{ among: readonly string[]; at?: number }>(undefined);
  useLayoutEffect(() => {
    const want = wants.current;
    // the host may take a moment: it waits for the lines to change
    if (!want || want.among.join("\n") === ids.join("\n")) return;
    wants.current = undefined;
    const lines = root.current?.querySelectorAll("tbody > tr") ?? [];
    const i = want.at === undefined ? ids.findIndex((r) => !want.among.includes(r)) : want.at;
    focusBy(places(lines[Math.min(i, lines.length - 1)])[0]);
  });
  const add = useAction(edit?.onAddLine, { onError: onActionError });
  // each line's own, and the last order put is the one that stands
  const drop = useEach(edit?.onRemoveLine, { onError: onActionError });
  const addLine = () => {
    wants.current = { among: ids };
    void add.run();
  };
  const dropLine = (id: string) => {
    wants.current = { among: ids, at: ids.indexOf(id) };
    void drop.run(id);
  };
  /* a line put somewhere else: the grip's hand and keys, or its menu; ⌘Z puts it back by the same glide */
  const nameOf = (id: string) => {
    const i = ids.indexOf(id);
    return rows[i]?.cells[table?.columns[0]?.id ?? ""] || fill(words.line, { n: i + 1 });
  };
  const moving = useLast(useAction(edit?.onMoveLine, { onError: onActionError }), (ids) => ids.join());
  const says = useWords("core-list-grip", LIST_GRIP_LABELS);
  const linesBox = useRef<HTMLDivElement>(null);
  const playing = useRef(false);
  const moves = !!edit?.onMoveLine && ids.length > 1;
  const reorder = useReorder(linesBox, {
    axis: "y",
    order: ids,
    onReorder: (next) => {
      // the one that moved: read from the two orders, or of two that changed places, the one in hand
      const from = ids.findIndex((id, i) => id !== next[i]);
      const to = ids.findLastIndex((id, i) => id !== next[i]);
      const held = document.activeElement?.closest("tr")?.dataset.line ?? "";
      const id = held && ids.indexOf(held) !== next.indexOf(held) && to - from === 1 ? held : "";
      const key = id || ((next[to] === ids[from] ? ids[from] : ids[to]) as string);
      if (!playing.current) past.push({ key, from: ids.indexOf(key), to: next.indexOf(key) });
      void moving.run(next);
    },
    cells: (b, id) => [...b.querySelectorAll<HTMLElement>(`tr[data-line="${CSS.escape(id)}"] > td`)],
    name: nameOf,
    get moved() {
      return playing.current ? "" : says.moved;
    },
    hint: words.moveHint,
    disabled: !moves,
  });
  const past = useMoveHistory<{ key: string; from: number; to: number }>(linesBox, {
    keep: moves ? 20 : 0,
    run: (m, back) => {
      if (linesBox.current?.hasAttribute("data-reordering")) return undefined;
      const to = back ? m.from : m.to;
      if (!ids.includes(m.key) || to >= ids.length) return false;
      playing.current = true;
      reorder.move(m.key, to);
      playing.current = false;
      return fill(says.moved, { name: nameOf(m.key), at: to + 1, count: ids.length });
    },
  });
  // Enter goes on: to the next place, or from the end of the last line to a new one. An empty line at the end of the
  // list is the end of the list: it goes, and the hands go past it
  const goOn = (from: HTMLElement) => {
    const all = places(root.current);
    const line = from.closest("tr");
    const to = all[all.indexOf(from) + 1];
    if (line && !line.nextElementSibling) {
      const mine = places(line);
      const empty = (mine[0] as HTMLTextAreaElement | undefined)?.value === "";
      const id = ids.at(-1);
      if (from === mine[0] && empty && ids.length > 1 && id && edit?.onRemoveLine) {
        void drop.run(id);
        return focusBy(all[all.indexOf(from) + mine.length]);
      }
      if (from === mine.at(-1) && !empty && edit?.onAddLine) return addLine();
    }
    focusBy(to);
  };
  // one place on the page: the words, or the field that holds them
  const at = (path: PaperPath, value: string) => {
    const field = edit?.field(path);
    if (!edit || !field) return lines(value);
    const own = edit.editor?.(path, field, value);
    if (own != null) return own;
    if (field.panel) return <Opened key={path} at={path} field={field} value={value} problem={edit.problems?.[path]} />;
    return (
      <Written key={path} at={path} field={field} value={value} edit={edit} goOn={goOn} onActionError={onActionError} />
    );
  };
  const block = (kind: "parties" | "notes") => (b: PaperBlock) => (
    <div key={b.id}>
      <h3 className="mu-paper-page-cap">{b.label}</h3>
      {at(`${kind}.${b.id}`, b.lines.join("\n"))}
    </div>
  );
  // a thumbnail is a picture of the page, and an article can't be one
  const Root = (thumb ? "div" : "article") as "article";
  return (
    <Root
      data-slot="paper-page"
      aria-label={label}
      role={thumb ? "img" : undefined}
      {...rest}
      ref={root}
      data-mu-system
      // paper is white whatever the room: the day's colours, on the sheet alone (its ink and white are the sheet's own)
      data-mu-theme={paper ? "light" : undefined}
      data-variant={variant}
      data-size={data.size}
      data-thumb={thumb ? "" : undefined}
      data-edit={edit ? "" : undefined}
      data-opens={edit?.onOpenLine ? "" : undefined}
      className={cn("mu-paper-page", className)}
    >
      <div className="mu-paper-page-sheet">
        {stamp && <p className="mu-paper-page-stamp">{stamp}</p>}
        <div className="mu-paper-page-top">
          <p className="mu-paper-page-from">
            {from.mark}
            <span>{from.name}</span>
          </p>
          {facts && (
            <div className="mu-paper-page-is">
              {is}
              <dl className="mu-paper-page-facts">
                {facts.map((f) => (
                  <Fragment key={f.id}>
                    <dt>{f.label}</dt>
                    <dd>{at(`facts.${f.id}`, f.value)}</dd>
                  </Fragment>
                ))}
              </dl>
            </div>
          )}
        </div>
        {facts && edit?.problems && (
          <Problems of={facts.map((f) => `facts.${f.id}` as const)} problems={edit.problems} />
        )}
        {!facts && is}
        {parties && <div className="mu-paper-page-two">{parties.map(block("parties"))}</div>}
        {text && (
          <div className="mu-paper-page-text">
            {text.map((t) => (
              <section key={t.id}>
                {t.title && <h3>{t.title}</h3>}
                <p>{t.body}</p>
              </section>
            ))}
          </div>
        )}
        {table && (
          <div ref={linesBox}>
            <table aria-label={table.label}>
              <Columns table={table} edit={edit} />
              <thead>
                <tr>
                  {table.columns.map((c) => (
                    <th key={c.id} scope="col" data-numeric={c.numeric ? "" : undefined} data-narrow={c.narrow}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {table.rows.map((r, i) => (
                  <tr key={r.id} data-line={r.id}>
                    {table.columns.map((c, k) => {
                      const last = k === table.columns.length - 1;
                      const words0 = r.cells[table.columns[0]?.id ?? ""];
                      const line = words0 || fill(words.line, { n: i + 1 });
                      const cell = at(`rows.${r.id}.${c.id}`, r.cells[c.id] ?? "");
                      return (
                        <td key={c.id} data-numeric={c.numeric ? "" : undefined} data-narrow={c.narrow}>
                          {k === 0 && moves && (
                            <Grip
                              name={fill(says.grip, { row: line })}
                              says={says}
                              handle={reorder.handle(r.id)}
                              up={i > 0 ? () => reorder.move(r.id, i - 1) : undefined}
                              down={i < rows.length - 1 ? () => reorder.move(r.id, i + 1) : undefined}
                            />
                          )}
                          {last && edit?.onOpenLine ? <span className="mu-paper-page-wide">{cell}</span> : cell}
                          {last && edit?.onOpenLine && (
                            <Key
                              size={24}
                              intent="ghost"
                              className="mu-paper-page-open"
                              data-at={`rows.${r.id}`}
                              aria-label={`${fill(words.openLine, { line })}: ${r.cells[c.id] ?? ""}`}
                              onClick={() => edit.onOpenLine?.(r.id)}
                            >
                              {r.cells[c.id]}
                            </Key>
                          )}
                          {last && edit?.onRemoveLine && (
                            <span className="mu-paper-page-remove">
                              <Key
                                size={24}
                                intent="ghost"
                                icon={<Icon icon={X} size={12} />}
                                label={fill(words.removeLine, { line })}
                                onClick={() => dropLine(r.id)}
                              />
                            </span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
            {edit?.onAddLine && (
              <p className="mu-paper-page-more">
                <Key size={28} intent="ghost" icon={<Icon icon={Plus} size={12} />} onClick={addLine}>
                  {words.addLine}
                </Key>
                {edit.more}
              </p>
            )}
          </div>
        )}
        {sums && (
          <dl className="mu-paper-page-sums">
            {sums.map((s) => (
              <div key={s.id} data-total={s.total ? "" : undefined}>
                <dt>{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {!!notes?.length && <div className="mu-paper-page-two">{notes.map(block("notes"))}</div>}
        {foot}
      </div>
    </Root>
  );
}

/* a line's grip, in the page's margin: carried, or pressed for its two moves, so a hand that can't drag has them too */
function Grip({
  name,
  says,
  handle,
  up,
  down,
}: {
  name: string;
  says: typeof LIST_GRIP_LABELS;
  handle: ReorderHandle;
  up?: () => void;
  down?: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    <span className="mu-paper-page-grip">
      <Menu
        // a press that becomes a carry never opens it: only a press that stayed
        open={open}
        onOpenChange={(o) => !o && setOpen(false)}
        trigger={
          <Key
            size={24}
            intent="ghost"
            icon={<Icon icon={GripVertical} size={14} />}
            label={name}
            // no tip over the line above: it would ride along as the line is carried
            title=""
            {...handle}
            onClick={() => setOpen(true)}
          />
        }
      >
        <MenuItem disabled={!up} onClick={up}>
          {says.up}
        </MenuItem>
        <MenuItem disabled={!down} onClick={down}>
          {says.down}
        </MenuItem>
      </Menu>
    </span>
  );
}

/* each column as wide as its longest word, in the page's own units, and the one with the most to say takes the rest: so
   a column holds its place while what is in it is written, and every edge is a whole one */
function Columns({ table: { columns, rows }, edit }: { table: NonNullable<PaperData["table"]>; edit?: PaperEdit }) {
  const cells = (c: PaperColumn) => Math.max(0, ...rows.map((r) => longest(r.cells[c.id] ?? "")));
  // an empty one that asks has room for what it says
  const asks = (c: PaperColumn) =>
    Math.max(0, ...rows.map((r) => (r.cells[c.id] ? 0 : nameRoom(edit?.problems?.[`rows.${r.id}.${c.id}`] ?? ""))));
  const words = columns.filter((c) => !c.numeric);
  const wide = words.reduce<PaperColumn | undefined>((a, c) => (a && cells(a) >= cells(c) ? a : c), undefined);
  return (
    <colgroup>
      {columns.map((c) => (
        <col
          key={c.id}
          data-numeric={c.numeric ? "" : undefined}
          data-narrow={c.narrow}
          // 7.5 a figure at 13 and its name's own letters at 12; a written number keeps room for one more
          style={
            c === wide
              ? undefined
              : ({
                  "--mu-paper-w": Math.ceil((cells(c) + (edit ? 1 : 0)) * 7.5),
                  "--mu-paper-l": Math.max(nameRoom(c.label), asks(c) * 1.1),
                } as CSSProperties)
          }
        />
      ))}
    </colgroup>
  );
}

/** Words as they stand, a line each. */
const lines = (value: string) => (value.includes("\n") ? <span className="mu-paper-page-lines">{value}</span> : value);

/* what is wrong with the dates, in words: they have no room beside them */
const Problems = ({ of, problems }: { of: PaperPath[]; problems: NonNullable<PaperEdit["problems"]> }) => {
  const said = of.map((p) => problems[p]).filter(Boolean);
  return said.length ? <p className="mu-paper-page-problem">{said.join(" ")}</p> : null;
};

// the places that can be written or pressed on the page, in reading order, those on show only
const places = (box: Element | null | undefined) =>
  [...(box?.querySelectorAll<HTMLElement>(".mu-paper-page-field, .mu-paper-page-open") ?? [])].filter(
    (e) => e.getClientRects().length,
  );
/** Puts the hands on one place of a page that is being written (the first thing wrong, say). On a narrow page a place
 *  whose column has gone is reached through its line. */
export function focusPaper(page: Element | null | undefined, at: PaperPath) {
  const find = (path: string) =>
    [...(page?.querySelectorAll<HTMLElement>("[data-at]") ?? [])].find(
      (e) => e.dataset.at === path && e.getClientRects().length,
    );
  const to = find(at) ?? find(at.split(".").slice(0, 2).join("."));
  focusBy(to, { preventScroll: false });
  return !!to;
}

/* ── a word that can be written ── the core textarea in the page's own type: one row that grows with what is in it */
function Written({
  at,
  field,
  value,
  edit,
  goOn,
  onActionError,
}: {
  at: PaperPath;
  field: PaperField;
  value: string;
  edit: PaperEdit;
  goOn: (from: HTMLElement) => void;
  onActionError?: (error: unknown) => unknown;
}) {
  // what is being typed, until the host's answer; nothing while the field is at rest
  const [draft, draw] = useState<string>();
  // the same, for a key and the leaving it causes, which come in one breath
  const now = useRef(draft);
  const setDraft = (words: string | undefined) => {
    now.current = words;
    draw(words);
  };
  const [held, setHeld] = useState(false);
  // the list waits for a press or a key: a field that is only passed through opens nothing
  const [shut, setShut] = useState(true);
  const box = useRef<HTMLTextAreaElement>(null);
  const id = useId();
  const rest = field.raw ?? value;
  // what stood here when it was taken up, for Escape: a draft that keeps itself has moved `rest` on since
  const [from, setFrom] = useState(rest);
  // a refusal has already been said; the words wait in the field for another try
  const { run } = useAction((text: string) => edit.onCommit(at, text), { onError: onActionError });
  const taking = useAction((offer: string, typed: string) => edit.onTake?.(at, offer, typed), {
    onError: onActionError,
  });
  const problem = edit.problems?.[at];
  const last = useRef({ value, problem });
  useEffect(() => {
    const was = last.current;
    last.current = { value, problem };
    // the host answered with new words, so they are what stands here; under the hands, what is typed stays, and so do
    // refused words for as long as they are marked
    if (problem || document.activeElement === box.current || (was.value === value && !was.problem)) return;
    now.current = undefined;
    draw(undefined);
  }, [value, problem]);
  // a draft that keeps itself: the words so far, once the keys have rested
  const told = useRef(rest);
  const type = useLatest(edit.onType);
  useEffect(() => {
    if (draft === undefined || field.pick || draft === told.current) return;
    const timer = setTimeout(() => {
      if (now.current !== draft) return;
      told.current = draft;
      type.current?.(at, draft);
    }, 350);
    return () => clearTimeout(timer);
  }, [draft, at, field.pick, type]);

  // taken up, the whole word is picked, so typing replaces it: before the next key can land, or a fast hand's first
  // digits go under it. A press puts its caret down after this, so it is picked once more, unless something was typed
  const whole = useRef(false);
  useLayoutEffect(() => {
    const own = box.current;
    if (!held || !whole.current || !own) return;
    whole.current = false;
    own.select();
    const frame = requestAnimationFrame(() => document.activeElement === own && own.select());
    // any key, even one that types the words that stood there, and it is not picked again under the hands
    const stop = () => cancelAnimationFrame(frame);
    own.addEventListener("beforeinput", stop, { once: true });
    return () => {
      stop();
      own.removeEventListener("beforeinput", stop);
    };
  }, [held]);

  const typed = draft === undefined || draft === from ? "" : draft;
  const offers = held && !shut ? (field.offers?.(typed) ?? []) : [];
  const open = offers.length > 0;
  const take = async (text: string) => {
    const kept = told.current !== from;
    // kept while it was typed, it is still to be said that it is done
    if (field.pick || (text === rest && !problem && !kept)) {
      setDraft(undefined);
      return true;
    }
    told.current = text;
    const ok = await run(text);
    if (!ok) {
      // part of refused words may have been kept while they were typed: what stood before them stands again
      if (kept) type.current?.(at, from);
      told.current = from;
    }
    // done, unless something else has been typed here since
    if (ok && now.current === text) setDraft(undefined);
    return ok;
  };
  const pick = (offer: PaperOffer) => {
    setShut(true);
    setDraft(undefined);
    void taking.run(offer.id, typed);
    if (box.current) goOn(box.current);
  };
  // nothing written and something wrong: the field asks for it itself, so the line keeps its height
  const asks = !!problem && (draft ?? value) === "";
  // a date's is said under the page's head, where there is room for it
  const quiet = asks || at.startsWith("facts.");
  return (
    <>
      <Textarea
        ref={box}
        aria-label={field.label}
        aria-describedby={problem ? id : undefined}
        aria-invalid={problem ? true : undefined}
        data-at={at}
        data-first-stop={field.first ? "" : undefined}
        data-empty={(draft ?? value) === "" ? "" : undefined}
        className="mu-paper-page-field"
        rows={1}
        maxRows={field.lines ? 12 : 6}
        inputMode={field.inputMode}
        autoComplete="off"
        placeholder={asks ? problem : field.placeholder}
        value={draft ?? value}
        style={
          {
            "--mu-paper-ch": Math.max(
              1,
              longest(value || (asks ? problem : field.placeholder) || ""),
              field.raw?.length ?? 0,
            ),
          } as CSSProperties
        }
        commitOn={field.lines && !field.pick ? "mod-enter" : "enter"}
        onFocus={() => {
          setHeld(true);
          setShut(true);
          setFrom(rest);
          told.current = rest;
          if (draft === undefined && field.raw !== undefined) setDraft(field.raw);
          whole.current = !field.lines || !!field.pick;
        }}
        onClick={() => setShut(false)}
        onChange={(e) => {
          setShut(false);
          setDraft(field.lines ? e.target.value : e.target.value.replace(/\s*\n\s*/g, " "));
        }}
        onCommit={(text) => {
          // nobody picked yet: Enter asks who there is
          if (field.pick && shut && !text.trim()) return setShut(false);
          // words refused at once (no number) keep the hands; a host that takes its time doesn't
          void Promise.race([take(text), new Promise((on) => setTimeout(on, 30))]).then(
            (ok) => ok !== false && box.current && document.activeElement === box.current && goOn(box.current),
          );
        }}
        // the list goes first, by its own Escape; then the words
        onRevert={
          open || draft === undefined || draft === from
            ? undefined
            : () => {
                setDraft(from);
                if (told.current !== from) edit.onType?.(at, from);
                told.current = from;
              }
        }
        onBlur={() => {
          setHeld(false);
          if (now.current !== undefined) void take(now.current);
        }}
      />
      {problem && (
        <span id={id} className={quiet ? UNSEEN : "mu-paper-page-why"}>
          {problem}
        </span>
      )}
      <Popover
        anchor={box}
        trap={false}
        role="group"
        aria-label={field.label}
        className="mu-paper-page-offers"
        open={open}
        onOpenChange={(o) => !o && setShut(true)}
        // a press on a row keeps the hands in the field
        onMouseDown={(e) => e.preventDefault()}
      >
        <List label={field.label} field={box} tabTakes={field.pick}>
          {offers.map((o) => (
            <ListItem
              key={o.id}
              size={32}
              lead={o.icon && <Icon icon={o.icon} size={14} />}
              sub={o.hint}
              end={o.end}
              onClick={() => pick(o)}
            >
              <Lit words={o.label} typed={typed} />
            </ListItem>
          ))}
        </List>
      </Popover>
    </>
  );
}
/** A column's name at 12: 7 a letter, 12 a Chinese or Japanese one. */
const nameRoom = (label: string) => [...label].reduce((sum, c) => sum + (c > "\u2e80" ? 12 : 7), 0);
const longest = (text: string) => Math.max(...text.split("\n").map((l) => l.length));

// the letters that were typed stand out in what they found
function Lit({ words, typed }: { words: string; typed: string }) {
  const q = typed.trim().toLowerCase();
  const i = q ? words.toLowerCase().indexOf(q) : -1;
  if (i < 0) return words;
  return (
    <>
      {words.slice(0, i)}
      <b>{words.slice(i, i + q.length)}</b>
      {words.slice(i + q.length)}
    </>
  );
}

/* ── a word that is picked, not typed ── the words are a key, and the host's part opens over the page */
function Opened({ at, field, value, problem }: { at: PaperPath; field: PaperField; value: string; problem?: string }) {
  const [open, setOpen] = useState(false);
  const phone = usePhone();
  const id = useId();
  return (
    <>
      <Popover
        open={open}
        onOpenChange={setOpen}
        align="end"
        aria-label={field.label}
        className="mu-paper-page-panel"
        data-phone={phone ? "" : undefined}
        trigger={
          <Key
            size={24}
            intent="ghost"
            className="mu-paper-page-field mu-paper-page-day"
            data-at={at}
            data-invalid={problem ? "" : undefined}
            aria-label={`${field.label}: ${value || (field.placeholder ?? "")}`}
            aria-describedby={problem ? id : undefined}
          >
            {value || field.placeholder}
          </Key>
        }
      >
        {field.panel?.(() => setOpen(false))}
      </Popover>
      {problem && (
        <span id={id} className={UNSEEN}>
          {problem}
        </span>
      )}
    </>
  );
}

/** Prints one page, as drawn, and nothing round it: the sheet alone, in a document of its own. The browser's own dialog
 *  saves it as a PDF. */
export function printPaper(page: HTMLElement, title = page.getAttribute("aria-label") ?? "") {
  const frame = document.createElement("iframe");
  frame.setAttribute("aria-hidden", "true");
  frame.tabIndex = -1;
  Object.assign(frame.style, { position: "fixed", inlineSize: "0", blockSize: "0", border: "0" });
  document.body.append(frame);
  const doc = frame.contentDocument;
  const view = frame.contentWindow;
  if (!doc || !view) return frame.remove();
  doc.title = title;
  for (const sheet of document.querySelectorAll('style, link[rel="stylesheet"]'))
    doc.head.append(sheet.cloneNode(true));
  // the sheet has its own margins at the sides; over and under each page 12mm, with the sheet's own (paper-page.css,
  // data-print), so a second one starts clear of the edge a printer can't reach. White under them whatever ground the
  // app's own sheets give its page
  const page0 = doc.createElement("style");
  const size = page.querySelector<HTMLElement>("[data-size]")?.dataset.size ?? page.dataset.size;
  page0.textContent = `@page { margin: 12mm 0${size ? `; size: ${size}` : ""} } body { margin: 0 } :root:root:root, :root:root:root body { background: #fff }`;
  doc.head.append(page0);
  doc.documentElement.lang = document.documentElement.lang;
  const copy = page.cloneNode(true) as HTMLElement;
  copy.dataset.print = "";
  // one that takes the surface it stands on, as in a drawer, prints as a sheet: its own white, ink and margins
  if (copy.dataset.variant) copy.dataset.variant = "page";
  doc.body.append(copy);
  view.addEventListener("afterprint", () => frame.remove());
  // its own sheets and faces first
  const ready = [...doc.querySelectorAll("link")].map(
    (l) =>
      new Promise((ok) => (l.sheet ? ok(true) : ["load", "error"].map((e) => l.addEventListener(e, () => ok(true))))),
  );
  void Promise.all(ready)
    .then(() => doc.fonts.ready)
    .then(() => view.print());
}
