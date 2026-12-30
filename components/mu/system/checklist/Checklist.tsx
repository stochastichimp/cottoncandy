"use client";
// @mu-release 1.0.0

/* ══ Checklist ═════════════════════════════════════════════
   Lines a person ticks, adds to, renames, removes and puts in order, on
   the core list. Each line is one row whose press ticks it (Space; the
   whole row is the checkbox), the core grip before it (carried, Alt and
   ↑ ↓, or pressed for its move menu, each move said) and a ghost ⋯ key
   after it for the line's menu: Rename, Move to top, Move to bottom,
   then Remove after a line. A right-click, Shift+F10, the Menu key or a
   finger's long press opens the same rows. A ticked line keeps its place
   and goes quiet; a hint sits under its words.

   A tick the host refuses (false, words, a throw or a rejection) puts
   the box back and says why under the line. Rename in place (F2): Enter
   keeps, Escape puts the words back, and a line emptied and kept asks
   before it goes. Remove is at once, said aloud, with Undo in the core
   toast when the host can put it back (`onRestore`). The add line keeps
   itself open: Enter adds and empties it for the next, never while an
   input method composes. An answer that comes late touches only what it
   answers: what was typed, added or renamed since stays. A callback left
   out hides its control.

   `meter` writes "2 of 6" in the head over the core progress hairline;
   `hideChecked` folds the ticked lines under "2 done", out of the Tab
   and reading order until it opens. It draws its own empty, loading,
   failed and read-only. */

import "../core/tokens.css";
import "./checklist.css";
import { type ComponentProps, forwardRef, useEffect, useId, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { reasonOf, settle } from "../core/action";
import { announce } from "../core/announcer/Announcer";
import { AreaMenu } from "../core/area-menu";
import { Card } from "../core/card/Card";
import { CheckboxBox } from "../core/checkbox/Checkbox";
import { AlertDialog } from "../core/dialog/Dialog";
import { Disclosure } from "../core/disclosure/Disclosure";
import { Field } from "../core/field/Field";
import { usePhone, useValue } from "../core/float";
import { plural } from "../core/format";
import { Icon } from "../core/icon/Icon";
import {
  ArrowDownToLine,
  ArrowUpToLine,
  CircleAlert,
  Ellipsis,
  Pencil,
  Plus,
  RotateCw,
  Trash2,
} from "../core/icon/icons";
import { composing, focusBy } from "../core/input";
import { Key } from "../core/key/Key";
import { fill, useWords } from "../core/language";
import { List, ListEmpty, ListItem } from "../core/list/List";
import { ListGrip, ListReorder } from "../core/list-grip/ListGrip";
import { useLocale } from "../core/locale";
import { Menu, MenuItem, MenuSeparator } from "../core/menu/Menu";
import { Progress } from "../core/progress/Progress";
import { Bone, Skeleton } from "../core/skeleton/Skeleton";
import { toast } from "../core/toast/Toast";

export const CHECKLIST_LABELS = {
  title: "Checklist",
  /** The meter, with `{n}` ticked of `{total}`. */
  of: "{n} of {total}",
  /** The fold of ticked lines, with `{count}`. */
  done: { one: "{count} done", other: "{count} done" },
  add: "Add an item",
  /** The rename field's name. */
  name: "Item",
  /** A line's ⋯ key, with `{name}`. */
  actions: "Actions for {name}",
  rename: "Rename",
  top: "Move to top",
  bottom: "Move to bottom",
  remove: "Remove",
  undo: "Undo",
  /** Said, and the toast's title, with `{name}`. */
  removed: "Removed “{name}”.",
  restored: "“{name}” is back.",
  added: "Added “{name}”.",
  /** Said when the host refuses with no words of its own, with `{name}`. */
  notTicked: "Couldn't change “{name}”. Nothing changed.",
  notRenamed: "Couldn't rename “{name}”. Nothing changed.",
  notAdded: "Couldn't add “{name}”.",
  notRemoved: "Couldn't remove “{name}”. Nothing changed.",
  notMoved: "Couldn't move “{name}”. Nothing changed.",
  /** A line emptied and kept: the question, what it says under it, and its keys. */
  clearedTitle: "Remove “{name}”?",
  clearedBody: "Its words were emptied.",
  keep: "Keep it",
  emptyTitle: "Nothing on the list yet",
  emptyHint: "Add the first item; Enter keeps the line open for the next.",
  loading: "Loading the checklist",
  loaded: "Checklist loaded",
  failedTitle: "Couldn't load the checklist.",
  retry: "Try again",
  readOnly: "Read-only",
  /** The grip's name with `{row}`, its move menu, and what is said after a move ({name}, {at}, {count}). */
  grip: "Move {row}",
  up: "Move up",
  down: "Move down",
  moved: "{name}, {at} of {count}",
};
export type ChecklistLabels = typeof CHECKLIST_LABELS;

/** One line. An off line (`disabled`) says why under its words (`reason`). */
export type ChecklistLine = {
  id: string;
  text: string;
  checked: boolean;
  hint?: string;
  disabled?: boolean;
  reason?: string;
};

export type ChecklistProps = Omit<ComponentProps<"section">, "ref" | "children" | "title" | "defaultValue"> & {
  /** The title in the head, and the list's name. */
  label?: string;
  lines?: ChecklistLine[];
  defaultLines?: ChecklistLine[];
  /** The lines after a tick, an add, a rename, a remove or a move the host let through. */
  onLinesChange?: (lines: ChecklistLine[]) => void;
  /** A tick or an untick. Return false or words, throw or reject to refuse: the box goes back and the line says why. */
  onCheck?: (id: string, checked: boolean) => unknown;
  /** The add line's words, on Enter. Return the new line's id (or nothing); refuse as above. */
  onAdd?: (text: string) => unknown;
  /** A line's new words. Refuse as above: the field stays open and says why. */
  onRename?: (id: string, text: string) => unknown;
  /** A line removed, at once. Refuse as above. */
  onRemove?: (id: string) => unknown;
  /** Undo in the toast after a remove: put the line back where it was. Left out, the toast has no Undo. */
  onRestore?: (line: ChecklistLine, index: number) => unknown;
  /** The ids in their new order, after a carry, Alt and an arrow, or a move in a menu. */
  onReorder?: (ids: string[]) => unknown;
  /** "2 of 6" in the head over a hairline. */
  meter?: boolean;
  /** Ticked lines fold under "2 done". */
  hideChecked?: boolean;
  loading?: boolean;
  failed?: boolean;
  /** Try again, when `failed`. */
  onReload?: () => void;
  /** Lines show their ticks; nothing is ticked, added, renamed, moved or removed. */
  readOnly?: boolean;
  /** A refusal from any callback, after the part has said it. */
  onActionError?: (error: unknown) => void;
  labels?: Partial<ChecklistLabels>;
  className?: string;
};

const BONES = [70, 55, 80, 45];
/** The lines that stand now in an older order: one added since keeps its place, one removed since stays gone. */
const inOrder = (now: ChecklistLine[], ids: string[]) => {
  const old = ids.flatMap((id) => now.find((l) => l.id === id) ?? []);
  return now.map((l) => (ids.includes(l.id) ? (old.shift() ?? l) : l));
};

export const Checklist = forwardRef<HTMLElement, ChecklistProps>(function Checklist(
  {
    label,
    lines: given,
    defaultLines,
    onLinesChange,
    onCheck,
    onAdd,
    onRename,
    onRemove,
    onRestore,
    onReorder,
    meter = true,
    hideChecked,
    loading,
    failed,
    onReload,
    readOnly,
    onActionError,
    labels,
    className,
    ...rest
  },
  ref,
) {
  const L = useWords("checklist", CHECKLIST_LABELS, labels);
  const at = useLocale();
  const root = useRef<HTMLElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLElement);
  const [lines, setLines] = useValue(given, defaultLines ?? [], onLinesChange);
  const latest = useRef(lines);
  latest.current = lines;
  const phone = usePhone();
  const uid = useId();
  const made = useRef(0);
  const may = !readOnly;
  const title = label ?? L.title;

  // a tick waiting on the host, and the line a refusal speaks under
  const [pend, setPend] = useState<Record<string, boolean>>({});
  const [why, setWhy] = useState<Record<string, string>>({});
  const [naming, setNaming] = useState<{ id: string; why?: string; busy?: boolean } | null>(null);
  const [cleared, setCleared] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [addWhy, setAddWhy] = useState("");
  const [menuAt, setMenuAt] = useState("");
  const field = useRef<HTMLInputElement>(null);

  const say = (words: string) => announce(root.current, words);
  const lineOf = (id: string) => latest.current.find((l) => l.id === id);
  const nameOf = (id: string) => lineOf(id)?.text ?? "";
  const refusal = (error: unknown, words: string, id: string) => {
    onActionError?.(error);
    return (typeof error === "string" && error) || reasonOf(error) || fill(words, { name: nameOf(id) });
  };
  // an answer of false refuses as a throw does, and so do words (`said`), save for an add's answer, its new id
  const run = (fn: () => unknown, done: (v: unknown) => void, refused: (e: unknown) => void, said = true) =>
    settle(fn, (v) => (v === false || (said && typeof v === "string" && v) ? refused(v) : done(v)), refused);
  const row = (id: string) => root.current?.querySelector<HTMLElement>(`[data-item="${CSS.escape(id)}"][data-rove]`);
  const back = (id: string) => requestAnimationFrame(() => focusBy(row(id)));

  /* ── tick ── */
  const tick = (l: ChecklistLine) => {
    if (!may || l.disabled || pend[l.id] !== undefined) return;
    const to = !l.checked;
    setWhy(({ [l.id]: _, ...rest }) => rest);
    setPend((p) => ({ ...p, [l.id]: to }));
    const end = () => setPend(({ [l.id]: _, ...rest }) => rest);
    run(
      () => onCheck?.(l.id, to),
      () => {
        end();
        setLines(latest.current.map((x) => (x.id === l.id ? { ...x, checked: to } : x)));
      },
      (error) => {
        end();
        setWhy((w) => ({ ...w, [l.id]: refusal(error, L.notTicked, l.id) }));
      },
    );
  };

  /* ── rename ── */
  useEffect(() => {
    if (!naming?.id || naming.why || naming.busy) return;
    focusBy(field.current);
    field.current?.select();
  }, [naming]);
  const keep = (id: string, typed: string) => {
    const text = typed.trim();
    if (!text) return setCleared(id);
    if (text === nameOf(id) || !onRename) {
      setNaming(null);
      return back(id);
    }
    const own = field.current;
    setNaming({ id, busy: true });
    run(
      () => onRename(id, text),
      () => {
        const here = field.current;
        setNaming((n) => (n?.id === id ? null : n));
        setLines(latest.current.map((x) => (x.id === id ? { ...x, text } : x)));
        // another line's field is open by now: the focus stays in it
        if (!here || here === own) back(id);
      },
      (error) => {
        const said = refusal(error, L.notRenamed, id);
        setNaming((n) => (!n || n.id === id ? { id, why: said } : n));
        // its field has gone for another line's: it says so under its words
        if (field.current && field.current !== own) setWhy((w) => ({ ...w, [id]: said }));
      },
    );
  };

  /* ── remove, at once, with Undo when the host can put it back ── */
  const remove = (id: string) => {
    const was = latest.current;
    const i = was.findIndex((x) => x.id === id);
    const l = was[i];
    if (!l || !onRemove) return;
    const next = was[i + 1]?.id ?? was[i - 1]?.id;
    setCleared(null);
    setNaming(null);
    run(
      () => onRemove(id),
      () => {
        setLines(latest.current.filter((x) => x.id !== id));
        say(fill(L.removed, { name: l.text }));
        if (next) back(next);
        else focusBy(field.current);
        toast.add({
          title: fill(L.removed, { name: l.text }),
          action: onRestore && {
            label: L.undo,
            undo: true,
            onClick: () =>
              run(
                () => onRestore(l, i),
                () => {
                  const now = latest.current.filter((x) => x.id !== id);
                  setLines([...now.slice(0, i), l, ...now.slice(i)]);
                  say(fill(L.restored, { name: l.text }));
                },
                (error) => say(refusal(error, L.notRemoved, id)),
              ),
          },
        });
      },
      (error) => say(refusal(error, L.notRemoved, id)),
    );
  };

  /* ── add, and the line stays open ── */
  const adding = useRef(new Set<string>());
  const draftNow = useRef(draft);
  draftNow.current = draft;
  const add = (typed: string) => {
    const text = typed.trim();
    // the same words are on their way: a second Enter adds no second line
    if (!text || !onAdd || adding.current.has(text)) return;
    setAddWhy("");
    adding.current.add(text);
    run(
      () => onAdd(text),
      (id) => {
        adding.current.delete(text);
        const line = { id: typeof id === "string" && id ? id : `${uid}${++made.current}`, text, checked: false };
        setLines([...latest.current, line]);
        // taken: the field empties for the next, unless that is in it by now
        setDraft((now) => (now.trim() === text ? "" : now));
        say(fill(L.added, { name: text }));
      },
      (error) => {
        adding.current.delete(text);
        onActionError?.(error);
        const said = (typeof error === "string" && error) || reasonOf(error);
        const named = fill(L.notAdded, { name: text });
        // other words are in the field by now: the line says which ones it means
        setAddWhy(!said ? named : draftNow.current.trim() === text ? said : `${named} ${said}`);
      },
      false,
    );
  };

  /* ── order ── */
  const done = lines.filter((l) => l.checked);
  const open = hideChecked ? lines.filter((l) => !l.checked) : lines;
  const moves = useRef({ n: 0, out: 0, had: 0, order: [] as string[] });
  const reorder = (part: ChecklistLine[], ids: string[]) => {
    if (!onReorder) return;
    const was = latest.current.map((l) => l.id);
    const moved = ids.map((id) => part.find((l) => l.id === id) as ChecklistLine);
    const all = hideChecked ? (part === done ? [...open, ...moved] : [...moved, ...done]) : moved;
    setLines(all);
    // a refusal goes back to the last order the host has, and only the newest move does: an older one is in it already
    const m = moves.current;
    if (!m.out++) m.order = was;
    const turn = ++m.n;
    run(
      () => onReorder(all.map((l) => l.id)),
      () => {
        m.out--;
        if (turn > m.had) Object.assign(m, { had: turn, order: all.map((l) => l.id) });
      },
      (error) => {
        m.out--;
        if (turn === m.n) setLines(inOrder(latest.current, m.order));
        say(refusal(error, L.notMoved, ids[0] ?? ""));
      },
    );
  };
  const moveTo = (id: string, end: "top" | "bottom") => {
    const part = hideChecked && lineOf(id)?.checked ? done : open;
    const rest = part.filter((l) => l.id !== id).map((l) => l.id);
    reorder(part, end === "top" ? [id, ...rest] : [...rest, id]);
    say(fill(L.moved, { name: nameOf(id), at: end === "top" ? 1 : part.length, count: part.length }));
    back(id);
  };

  /* ── a line's menu: its ⋯ key, a right-click, Shift+F10, a long press ── */
  const rows = (l: ChecklistLine) => {
    const part = hideChecked && l.checked ? done : open;
    const i = part.indexOf(l);
    const top = [
      onRename && (
        <MenuItem key="rename" icon={<Icon icon={Pencil} />} shortcut="F2" onClick={() => setNaming({ id: l.id })}>
          {L.rename}
        </MenuItem>
      ),
      onReorder && (
        <MenuItem key="top" icon={<Icon icon={ArrowUpToLine} />} disabled={i <= 0} onClick={() => moveTo(l.id, "top")}>
          {L.top}
        </MenuItem>
      ),
      onReorder && (
        <MenuItem
          key="bottom"
          icon={<Icon icon={ArrowDownToLine} />}
          disabled={i >= part.length - 1}
          onClick={() => moveTo(l.id, "bottom")}
        >
          {L.bottom}
        </MenuItem>
      ),
    ].filter(Boolean);
    if (!top.length && !onRemove) return null;
    return (
      <>
        {top}
        {onRemove && top.length > 0 && <MenuSeparator />}
        {onRemove && (
          <MenuItem danger icon={<Icon icon={Trash2} />} shortcut="⌫" onClick={() => remove(l.id)}>
            {L.remove}
          </MenuItem>
        )}
      </>
    );
  };
  const menuFor = (target: Element) => {
    const l = lineOf(target.closest<HTMLElement>("[data-item]")?.dataset.item ?? "");
    return l && !naming ? rows(l) : null;
  };
  const onRowKey = (e: KeyboardEvent, el: HTMLElement) => {
    const l = lineOf(el.dataset.item ?? "");
    if (!l || composing(e) || e.altKey || e.ctrlKey || e.metaKey) return;
    // Enter never ticks: Space does, as a box's key
    if (e.key === "Enter") return e.preventDefault();
    // an off line can't be ticked, but it can be renamed, moved and removed
    if (!may) return;
    if (e.key === "F2" && onRename) setNaming({ id: l.id });
    else if ((e.key === "Delete" || e.key === "Backspace") && onRemove) remove(l.id);
    else return;
    e.preventDefault();
  };

  const line = (l: ChecklistLine) => {
    const on = pend[l.id] ?? l.checked;
    const editing = naming?.id === l.id;
    const said = why[l.id];
    const hid = `${uid}${l.id}h`;
    const note = l.disabled ? l.reason : l.hint;
    const menu = may && rows(l);
    const name = fill(L.actions, { name: l.text });
    const after =
      editing || menu || said ? (
        <>
          {editing && (
            <span className="mu-checklist-rename">
              <Field
                ref={field}
                size={phone ? 44 : 32}
                aria-label={L.name}
                defaultValue={l.text}
                readOnly={naming?.busy}
                error={naming?.why}
                aria-invalid={naming?.why ? true : undefined}
                onCommit={(v) => keep(l.id, v)}
                onRevert={() => {
                  setNaming(null);
                  back(l.id);
                }}
              />
            </span>
          )}
          {menu && !editing && (
            <span className="mu-checklist-more">
              <Menu
                align="end"
                aria-label={name}
                onOpenChange={(o) => setMenuAt(o ? l.id : "")}
                trigger={
                  // a pointer's way to the line's menu: the row keeps the one stop, and Shift+F10 opens the same rows
                  <Key
                    size={phone ? 32 : 24}
                    intent="ghost"
                    icon={<Icon icon={Ellipsis} size={14} />}
                    label={name}
                    tabIndex={-1}
                    aria-hidden
                    aria-haspopup={false}
                  />
                }
              >
                {menu}
              </Menu>
            </span>
          )}
          {said && (
            <p className="mu-checklist-why" role="alert">
              <Icon icon={CircleAlert} size={12} />
              {said}
            </p>
          )}
        </>
      ) : undefined;
    return (
      <ListItem
        key={l.id}
        data-item={l.id}
        hidden={editing}
        className="mu-checklist-line"
        role="checkbox"
        aria-checked={on}
        aria-readonly={readOnly || undefined}
        aria-label={l.text}
        aria-describedby={note ? hid : undefined}
        disabled={l.disabled}
        data-checked={on || undefined}
        data-menu={menuAt === l.id || undefined}
        lead={<CheckboxBox checked={on} size={phone ? 20 : 16} />}
        sub={note && <span id={hid}>{note}</span>}
        grip={may && onReorder ? <ListGrip value={l.id} /> : undefined}
        after={after}
        onClick={() => tick(l)}
      >
        {l.text}
      </ListItem>
    );
  };
  const list = (part: ChecklistLine[], name: string) => (
    <List label={name} className="mu-checklist-list" onRowKey={onRowKey} typeahead={false}>
      <ListReorder
        order={part.map((l) => l.id)}
        onReorder={(ids) => reorder(part, ids)}
        name={nameOf}
        disabled={!may || !onReorder}
        labels={{ grip: L.grip, up: L.up, down: L.down, top: L.top, bottom: L.bottom, moved: L.moved }}
      >
        {part.map(line)}
      </ListReorder>
    </List>
  );

  const figure = fill(L.of, { n: done.length, total: lines.length });
  const folded = plural(done.length, L.done, at);
  const body = failed ? (
    <div className="mu-checklist-failed" role="alert">
      <span>
        <Icon icon={CircleAlert} />
        {L.failedTitle}
      </span>
      {onReload && (
        <Key size={32} intent="raised" icon={<Icon icon={RotateCw} />} onClick={onReload}>
          {L.retry}
        </Key>
      )}
    </div>
  ) : (
    <>
      {lines.length === 0 ? (
        <ListEmpty title={L.emptyTitle} hint={may && onAdd ? L.emptyHint : undefined} />
      ) : (
        open.length > 0 && list(open, title)
      )}
      {hideChecked && done.length > 0 && (
        <Disclosure variant="quiet" className="mu-checklist-done" title={folded}>
          {list(done, folded)}
        </Disclosure>
      )}
      {may && onAdd && (
        <div className="mu-checklist-add">
          <Field
            size={phone ? 44 : 32}
            start={<Icon icon={Plus} />}
            placeholder={L.add}
            aria-label={L.add}
            value={draft}
            error={addWhy || undefined}
            aria-invalid={addWhy ? true : undefined}
            onChange={(e) => {
              setDraft(e.currentTarget.value);
              setAddWhy("");
            }}
            onCommit={add}
          />
        </div>
      )}
    </>
  );
  const shown = meter && !loading && !failed && lines.length > 0;
  const head = (
    <span id={`${uid}t`} className="mu-checklist-title">
      {title}
    </span>
  );
  const note = readOnly && <span className="mu-checklist-note">{L.readOnly}</span>;
  return (
    <section
      {...rest}
      ref={root}
      aria-labelledby={`${uid}t`}
      data-slot="checklist"
      data-mu-system
      data-readonly={readOnly || undefined}
      className={cn("mu-checklist", className)}
    >
      <Card className="mu-checklist-card">
        {shown ? (
          // the meter's own head is the card's: the title names the bar, "2 of 6" is its figure
          <Progress
            className="mu-checklist-meter"
            value={done.length}
            max={lines.length}
            label={head}
            figure={
              <>
                {note}
                <span className="mu-checklist-figure">{figure}</span>
              </>
            }
            valueText={figure}
          />
        ) : (
          <div className="mu-checklist-top">
            {head}
            {note}
          </div>
        )}
        <Skeleton
          ready={!loading}
          label={title}
          labels={{ loading: L.loading, loaded: L.loaded }}
          shape={
            <div className="mu-checklist-bones">
              {BONES.map((w) => (
                <span key={w} className="mu-checklist-bone">
                  <Bone kind="circle" width={16} height={16} />
                  <Bone width={`${w}%`} />
                </span>
              ))}
            </div>
          }
        >
          {may ? <AreaMenu rows=".mu-checklist-line[data-rove]" menu={menuFor} trigger={<div>{body}</div>} /> : body}
        </Skeleton>
        <AlertDialog
          open={!!cleared}
          onOpenChange={(o) => {
            // kept: the line keeps its old words
            if (o || !cleared) return;
            setCleared(null);
            setNaming(null);
            back(cleared);
          }}
          title={fill(L.clearedTitle, { name: nameOf(cleared ?? "") })}
          description={L.clearedBody}
          labels={{ cancel: L.keep }}
          verb={{ label: L.remove, onClick: () => cleared && remove(cleared) }}
        />
      </Card>
    </section>
  );
});
