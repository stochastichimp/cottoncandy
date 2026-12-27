"use client";
// @mu-release 1.0.0
/* ══ cottoncandy core: the card of a chart that answers ════
   Installed once, at components/mu/system/core/answer-card/. What every
   chart that answers one question shares round its picture: the card with
   its small name and its pill, the shape while it loads, the act of the
   one change it offers and that change's Undo, the reading over a picture
   made of cells, and the table only a screen reader reads.

   From 600 wide the answer takes the next heading step, so it holds its
   own beside a bigger picture. It holds no words of its own. The page that
   explains it is README.md. */

import "../tokens.css";
import "./answer-card.css";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type PointerEvent,
  type ReactNode,
  type Ref,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { Announcer } from "../announcer/Announcer";
import { Act, type ActProps, Answer, AnswerBones } from "../answer";
import { StatusBadge } from "../badge/Badge";
import { Card } from "../card/Card";
import { CardHeader } from "../card-header/CardHeader";
import { type Anchor, Reading, useIso, useReading, useWidth } from "../chart";
import { Mark, type MarkName } from "../marks/Marks";
import { Bone, Skeleton } from "../skeleton/Skeleton";
import { UNSEEN } from "../unseen";

/** The one change a chart offers: the host's words, and whether it has been made. */
export type AnswerFix = {
  /** What it does ("Run Research once a day"), or, once done, what was done. */
  title: string;
  /** What follows from it ("To last until the refill"). */
  detail?: string;
  /** The key's words ("Change"). */
  action: string;
  /** It has been made: the key is Undo. */
  done?: boolean;
};

/** The act of a chart that offers one change: its key makes it, then takes it back. */
export function FixAct({
  fix,
  onFix,
  onUndo,
  undo,
  plain,
  refused,
  root,
}: Pick<ActProps, "refused" | "root"> & {
  fix: AnswerFix;
  onFix?: () => unknown;
  onUndo?: () => unknown;
  /** Undo, in the page's language. */
  undo: string;
  /** Its key is no more than a second try, so it isn't the solid one. */
  plain?: boolean;
}) {
  const { title, detail, action, done } = fix;
  const onAct = done ? onUndo : onFix;
  return (
    <Act
      k={done ? "done" : title}
      title={title}
      hint={detail}
      action={onAct && { words: done ? undo : action, solid: !done && !plain, onAct }}
      refused={refused}
      root={root}
    />
  );
}

/** The act's shape while its card loads. */
export function ActBones() {
  return (
    <div className="mu-answer-act">
      <div className="mu-answer-turn">
        <Bone kind="line-sm" width="min(11rem, 80%)" />
        <Bone kind="line-sm" width="min(8rem, 60%)" />
      </div>
      <Bone kind="key" width={88} height={36} className="mu-answer-key" />
    </div>
  );
}

/** Where it stands, in a word and a mark: `ask` needs a person or runs low, `fail` is broken. */
export type AnswerPill = { mark: MarkName; words: string; tone?: "ok" | "ask" | "fail" | "calm" };

export type AnswerCardProps = Omit<ComponentPropsWithoutRef<"div">, "title"> & {
  /** The card's small name, and where it stands. */
  title: string;
  pill: AnswerPill;
  /** Said to a screen reader when it changes. */
  said: string;
  ready: boolean;
  /** The picture's shape while it loads; the answer's and the act's are drawn here. */
  shape: ReactNode;
  /** The answer, the picture and the act; none while it loads. */
  children: ReactNode;
};

/** The card of a chart that answers. The item's root round it is the figure, and the container it reads. */
export const AnswerCard = forwardRef<HTMLDivElement, AnswerCardProps>(function AnswerCard(
  { title, pill, said, ready, shape, className, children, ...rest },
  ref,
) {
  return (
    <Card {...rest} ref={ref} data-mu-system="core" className={cn("mu-answer-card", className)}>
      <CardHeader
        className="mu-chart-head"
        level={3}
        status={title}
        meta={
          <StatusBadge
            size={24}
            icon={<Mark mark={pill.mark} size={12} data-tone={pill.tone} className="mu-answer-card-mark" />}
          >
            {pill.words}
          </StatusBadge>
        }
      />
      <Announcer words={ready ? said : ""} />
      <Skeleton
        ready={ready}
        label={title}
        shape={
          <>
            <AnswerBones />
            <div aria-hidden="true">{shape}</div>
            <ActBones />
          </>
        }
      >
        {ready && children}
      </Skeleton>
    </Card>
  );
});

/** What a chart that can answer is told to say: the answer, its line, where it stands, and the one change it offers. */
export type ChartAnswer = {
  /** The answer in a sentence ("Answers got worse on 5 December"), and the one line under it. */
  title: string;
  line?: string;
  pill: AnswerPill;
  /** The one change, under the picture: `onFix` makes it, `onUndo` takes it back once it is `done`. */
  act?: AnswerFix & { onFix?: () => unknown; onUndo?: () => unknown };
};

/** The card round a chart that is told its answer: the picture stands between the answer and its act. */
export function Answered({
  title,
  answer: { title: says, line = "", pill, act },
  undo,
  refused,
  root,
  children,
}: Pick<ActProps, "refused" | "root"> & { title: string; answer: ChartAnswer; undo: string; children: ReactNode }) {
  return (
    <AnswerCard title={title} pill={pill} said={`${says}. ${line}`} ready shape={null}>
      <Answer title={says} line={line} />
      <div className="mu-answer-card-picture">{children}</div>
      {act && <FixAct fix={act} onFix={act.onFix} onUndo={act.onUndo} undo={undo} refused={refused} root={root} />}
    </AnswerCard>
  );
}

/** The figures as a table that only a screen reader reads: its first cell names each row. */
export function Figures({ caption, head, rows }: { caption: string; head: string[]; rows: (readonly string[])[] }) {
  return (
    <div className={UNSEEN}>
      <table>
        <caption>{caption}</caption>
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([name, ...cells], i) => (
            <tr key={`${String(i)}${name}`}>
              <th scope="row">{name}</th>
              {cells.map((c, j) => (
                <td key={head[j + 1]}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** From a part to its pill, the chart base's own, and the room a picture leaves over itself, px. */
const GAP = 6;
const ROOM = 6;

/** What a picture is read through: one tab stop over the whole of it, which says the part it is on (`read`, in `say`'s
    words). `hit` is the base's `useReading`; it stands last in the picture (a `mu-chart-plot`), which it covers. */
export function ReadHit({
  hit,
  label,
  read,
  say,
  ref,
  children,
}: {
  hit: ReturnType<typeof useReading>;
  label: string;
  read: number | null;
  say?: string;
  ref?: Ref<HTMLDivElement>;
  children?: ReactNode;
}) {
  return (
    <div
      ref={ref}
      className="mu-chart-hit"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuenow={read ?? 0}
      aria-valuetext={say ?? label}
      {...hit}
    >
      {children}
    </div>
  );
}

/** The reading over a picture made of cells (its pieces, bars or squares, each `data-cell` with its number): the one
    under the pointer or the arrow keys says its words in the base's pill. One tab stop; it stands last in the
    picture (a `mu-chart-plot`), which it covers. */
export function ReadCells({
  count,
  cols = 1,
  label,
  words,
}: {
  count: number;
  /** Cells in a row: up and down go a row, left and right a cell. */
  cols?: number;
  /** The picture's name. */
  label: string;
  words: (cell: number) => string;
}) {
  const [on, setOn] = useState<number | null>(null);
  const read = on !== null && on < count ? on : null;
  // it covers the picture, so its own box is the picture's
  const own = useRef<HTMLDivElement>(null);
  const w = useWidth(own);
  const [box, setBox] = useState<{ left: number; top: number; width: number; height: number; pill: number }>();
  useIso(() => {
    const at = own.current;
    const c = at?.parentElement?.querySelector<HTMLElement>(`[data-cell="${read ?? 0}"]`);
    if (!at || !c || !w) return;
    const a = c.getBoundingClientRect();
    const b = at.getBoundingClientRect();
    const z = b.width / (at.offsetWidth || 1) || 1;
    const next = {
      left: (a.left - b.left) / z,
      top: (a.top - b.top) / z,
      width: a.width / z,
      height: a.height / z,
      // with no room over the picture's first row, the pill stands under it: it never lies on the answer
      pill: 0,
    };
    const tall = (at.nextElementSibling as HTMLElement).offsetHeight + GAP;
    next.pill = next.top + ROOM < tall ? next.top + next.height + tall + GAP : next.top;
    setBox((o) => (o && (Object.keys(next) as (keyof typeof next)[]).every((k) => o[k] === next[k]) ? o : next));
  }); // after each draw, as the pill's own height turns on its words; the same box changes nothing
  // the figure says which part is read, as every chart's root does
  useIso(() => {
    const f = own.current?.closest("figure");
    if (read === null) f?.removeAttribute("data-active");
    else f?.setAttribute("data-active", `${read}`);
  }, [read]);
  const pick = (e: PointerEvent<HTMLElement>) => {
    let to: number | null = null;
    let near = Number.POSITIVE_INFINITY;
    for (const c of own.current?.parentElement?.querySelectorAll<HTMLElement>("[data-cell]") ?? []) {
      const b = c.getBoundingClientRect();
      const d =
        Math.max(b.left - e.clientX, 0, e.clientX - b.right) + Math.max(b.top - e.clientY, 0, e.clientY - b.bottom);
      if (d < near) [near, to] = [d, Number(c.dataset.cell)];
    }
    return to;
  };
  const move = (key: string, c: number) => {
    if (c < 0) return undefined;
    const to = c + (key === "ArrowDown" ? cols : key === "ArrowUp" ? -cols : 0);
    return to === c ? undefined : to < 0 || to >= count ? c : to;
  };
  const hit = useReading(count, pick, read, setOn, move);
  const anchor: Anchor | null = box && read !== null ? [box.left + box.width / 2, box.pill] : null;
  return (
    <>
      <ReadHit ref={own} hit={hit} label={label} read={read} say={read === null ? undefined : words(read)}>
        <span
          className="mu-answer-card-thumb"
          data-thumb=""
          style={box && { left: box.left, top: box.top, width: box.width, height: box.height }}
        />
      </ReadHit>
      <Reading anchor={anchor}>{read === null ? "" : words(read)}</Reading>
    </>
  );
}
