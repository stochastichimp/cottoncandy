"use client";
// @mu-release 1.0.0

/* ══ Insight card ══════════════════════════════════════════
   One thing to know in one sentence, its figures in bold, with one small picture or one big number under it.

   Every card is the same four rows, so a grid of them lines up without
   any being told where to stand: a glyph and a label, the sentence, the
   picture at the foot, and a quiet way in. A row that has nothing keeps
   its place. The host writes the sentence and marks what matters with
   <b>: the words are the meta ink and the figures the ink, so a page of
   cards is read by its figures.

   Three more shapes hold the same anatomy. `lead` says the week in a
   larger sentence on a tinted ground. `rows` is what waits for a person:
   up to three, each with its one key, at one height whatever it holds.
   `compact` is a figure with a line either side, for a strip of tiles.

   The pictures are flat and small on purpose: no axes, no fill, one
   caption at most. The current period is the first chart blue and the one
   before it grey; a chart that is read, not glanced at, is the chart
   family's. */

import "../core/tokens.css";
import "./insight-card.css";
import { type ComponentProps, type CSSProperties, type FocusEvent, type ReactNode, useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { useAction } from "../core/action";
import { Icon, type IconGlyph } from "../core/icon/Icon";
import { focusBy } from "../core/input";
import { Key } from "../core/key/Key";
import { Link } from "../core/link/Link";
import { Bone } from "../core/skeleton/Skeleton";

/** The way in at the card's foot: an address, or an act of the host's. */
export type InsightLink = { label: string; href: string } | { label: string; onAction: () => unknown };
/** One thing that waits, with the one key that deals with it. */
export type InsightRow = {
  id: string;
  icon?: IconGlyph;
  title: ReactNode;
  hint?: ReactNode;
  /** A promise keeps the key busy until it answers. `solid` is the card's first thing to do: one row at most. */
  action?: { label: string; onAction?: () => unknown; solid?: boolean };
};

export type InsightCardProps = Omit<ComponentProps<"article">, "children" | "title"> & {
  icon?: IconGlyph;
  /** What the card is about, in a word or two: "Cash". It names the card. */
  label: string;
  /** The label's heading level, where the page puts it. */
  level?: 2 | 3 | 4;
  /** The sentence, its figures in <b>. */
  children?: ReactNode;
  /** One picture under it: `InsightBars`, `InsightLine`, `InsightFigure`, or the host's own. */
  visual?: ReactNode;
  link?: InsightLink;
  /** `card`; `lead`, a larger sentence on a tinted ground; `compact`, a figure between its label and a line. */
  kind?: "card" | "lead" | "compact";
  /** What waits, in place of the sentence: up to three rows, one key each. */
  rows?: readonly InsightRow[];
  /** Needs a person: the label in the ask ink. */
  tone?: "ask";
  /** Bones where the words and the picture go; the glyph and the label stay, since they are known. */
  loading?: boolean;
  /** How the picture is drawn while it loads. */
  bones?: "bars" | "figure" | "none";
  /** An act the host refused (a throw or a rejected promise), once. */
  onActionError?: (error: unknown) => unknown;
};

// a key for a host's act: busy while it is out, and pressed once
function Act({
  label,
  onAction,
  onError,
  go,
  solid,
}: {
  label: string;
  onAction?: () => unknown;
  onError?: (error: unknown) => unknown;
  go?: boolean;
  solid?: boolean;
}) {
  const { run, busy } = useAction(onAction, { onError });
  if (solid)
    return (
      <Key size={28} intent="solid" busy={busy} onClick={() => run()}>
        {label}
      </Key>
    );
  return (
    <Key
      size={go ? 24 : 28}
      intent={go ? "ghost" : "raised"}
      // its words stand on the card's own edge, whatever room its other faces keep
      fill={go}
      busy={busy}
      className={go ? "mu-insight-card-go" : undefined}
      onClick={() => run()}
    >
      {label}
    </Key>
  );
}

const Bones = ({ widths }: { widths: string[] }) => (
  <span className="mu-insight-card-bones">
    {widths.map((w) => (
      <Bone key={w} width={w} />
    ))}
  </span>
);

export function InsightCard({
  icon,
  label,
  level = 3,
  children,
  visual,
  link,
  kind = "card",
  rows,
  tone,
  loading,
  bones = "figure",
  onActionError,
  className,
  ref,
  ...rest
}: InsightCardProps) {
  const H = `h${level}` as const;
  const lead = kind === "lead";

  // a row that was dealt with takes its key away: focus goes on to the key now in its place, else to the card
  const held = useRef<{ card: HTMLElement; row: number } | null>(null);
  useEffect(() => {
    const was = held.current;
    if (!was || document.activeElement !== document.body) return;
    const keys = was.card.querySelectorAll<HTMLElement>(".mu-insight-card-rows button");
    if (!keys.length) was.card.tabIndex = -1;
    held.current = null;
    focusBy(keys[Math.min(was.row, keys.length - 1)] ?? was.card);
  });
  const hold = (e: FocusEvent<HTMLElement>) => {
    const card = e.currentTarget.closest<HTMLElement>(".mu-insight-card");
    const row = [...e.currentTarget.children].findIndex((li) => li.contains(e.target));
    held.current = card && { card, row };
  };

  return (
    <article
      data-slot="insight-card"
      aria-label={label}
      {...rest}
      ref={ref}
      data-mu-system
      data-kind={rows ? "rows" : kind}
      data-tone={tone}
      aria-busy={loading || undefined}
      className={cn("mu-insight-card", className)}
    >
      <H className="mu-insight-card-label">
        {icon && <Icon icon={icon} size={14} />}
        <span>{label}</span>
      </H>
      {rows ? (
        <ul
          className="mu-insight-card-rows"
          onFocus={hold}
          onBlur={() => {
            held.current = null;
          }}
        >
          {(loading ? BONE_ROWS : rows).map((r) => (
            <li key={r.id}>
              {loading ? <Bone kind="circle" width={16} /> : r.icon && <Icon icon={r.icon} size={16} />}
              <span className="mu-insight-card-words">
                <span className="mu-insight-card-title">{r.title}</span>
                {r.hint != null && <span className="mu-insight-card-hint">{r.hint}</span>}
              </span>
              {loading ? (
                <Bone kind="key" width={60} height={28} />
              ) : (
                r.action && <Act {...r.action} onError={onActionError} />
              )}
            </li>
          ))}
        </ul>
      ) : kind === "compact" ? (
        <>
          <div className="mu-insight-card-visual">
            {loading ? <Bone kind="block" width={152} height={32} /> : visual}
          </div>
          <p className="mu-insight-card-hint">{loading ? <Bone kind="line-sm" width={132} /> : children}</p>
        </>
      ) : (
        <>
          <p className="mu-insight-card-say">
            {loading ? <Bones widths={lead ? ["94%", "88%", "52%"] : ["92%", "58%"]} /> : children}
          </p>
          <div className="mu-insight-card-visual">
            {loading
              ? bones !== "none" && (
                  <Bone kind="block" width={bones === "bars" ? "100%" : 132} height={bones === "bars" ? 80 : 36} />
                )
              : visual}
          </div>
        </>
      )}
      {(link || loading) && kind !== "compact" && !rows && (
        <p className="mu-insight-card-foot">
          {loading ? (
            <Bone kind="line-sm" width={84} />
          ) : (
            link &&
            ("href" in link ? (
              <Link variant="quiet" href={link.href}>
                {link.label}
              </Link>
            ) : (
              <Act go {...link} onError={onActionError} />
            ))
          )}
        </p>
      )}
    </article>
  );
}
// three rows at the widths words like these take, so nothing jumps when they land
const BONE_ROWS: InsightRow[] = [150, 124, 108].map((w) => ({
  id: `bone-${w}`,
  title: <Bone width={w} />,
  hint: <Bone kind="line-sm" width={`min(100%, ${w + 80}px)`} />,
}));

/* ── the pictures ── */
export type InsightBarsProps = Omit<ComponentProps<"figure">, "children"> & {
  /** This period's readings, and the ones they are set against, in the same order. */
  now: readonly number[];
  was?: readonly number[];
  /** What each stands for, read out with the figures ("July"). */
  names?: readonly string[];
  /** A colour each, when what they stand for has one of its own (a category's); left out, blue. The ones before stay grey. */
  colors?: readonly (string | undefined)[];
  /** The one line under it: "July to December, 2025 in grey". It names the picture. */
  caption: string;
  /** How a reading is said. */
  format?: (value: number) => string;
};
/** Pairs of bars: this period in blue, or each in its own colour, beside the one before in grey. Flat, no axes. */
export function InsightBars({
  now,
  was = [],
  names,
  colors,
  caption,
  format = String,
  className,
  ref,
  ...rest
}: InsightBarsProps) {
  // a loss hangs under the line the others stand on
  const under = Math.max(0, ...[...now, ...was].map((v) => -v));
  const all = Math.max(1e-9, ...now, ...was) + under;
  const bar = (v = 0, before?: boolean, color?: string) => (
    <span
      data-was={before ? "" : undefined}
      data-under={v < 0 || undefined}
      style={
        {
          "--mu-insight-share": `${(Math.abs(v) / all) * 100}%`,
          "--mu-insight-floor": `${((under - Math.max(0, -v)) / all) * 100}%`,
          "--mu-insight-bar": color,
        } as CSSProperties
      }
    />
  );
  const said = names
    ?.map((n, i) => `${n} ${format(now[i] ?? 0)}${was[i] === undefined ? "" : ` (${format(was[i])})`}`)
    .join(", ");
  return (
    <figure {...rest} ref={ref} data-mu-system className={cn("mu-insight-bars", className)}>
      <div
        className="mu-insight-bars-plot"
        style={{ "--mu-insight-n": now.length } as CSSProperties}
        role="img"
        aria-label={said ? `${caption}: ${said}` : caption}
      >
        {now.map((v, i) => (
          <span key={names?.[i] ?? i} className="mu-insight-bars-pair">
            {was.length > 0 && bar(was[i], true)}
            {bar(v, false, colors?.[i])}
          </span>
        ))}
      </div>
      <figcaption aria-hidden="true">{caption}</figcaption>
    </figure>
  );
}

export type InsightLineProps = Omit<ComponentProps<"figure">, "children"> & {
  points: readonly number[];
  /** What it shows, for a reader: "Cash, January to December". */
  label: string;
  /** Words under it: a name and its figure ("Runway", "5.3 months"). */
  children?: ReactNode;
};
const W = 240;
const H = 44;
/** Where a figure is heading: a thin line, its newest reading a dot. */
export function InsightLine({ points, label, children, className, ref, ...rest }: InsightLineProps) {
  const low = Math.min(...points);
  const span = Math.max(...points) - low || 1;
  // the line keeps 5 clear above and below, and its dot stands on the picture's own end
  const at = points.map((v, i) => [
    points.length > 1 ? (i / (points.length - 1)) * W : W,
    H - 5 - ((v - low) / span) * (H - 10),
  ]);
  const end = at.at(-1);
  return (
    <figure {...rest} ref={ref} data-mu-system className={cn("mu-insight-line", className)}>
      <div className="mu-insight-line-plot" role="img" aria-label={label}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
          <polyline points={at.map(([x, y]) => `${x?.toFixed(1)},${y?.toFixed(1)}`).join(" ")} />
        </svg>
        {end && <span className="mu-insight-line-dot" style={{ "--mu-insight-y": `${end[1]}px` } as CSSProperties} />}
      </div>
      {children != null && <figcaption>{children}</figcaption>}
    </figure>
  );
}

export type InsightFigureProps = Omit<ComponentProps<"p">, "children"> & {
  /** The number: a `MoneyAmount` at 32, or the host's words. */
  children: ReactNode;
  /** A quiet note beside it: "£9,960 late". */
  note?: ReactNode;
  tone?: "ask" | "ok";
};
/** One big number, with a quiet note on its line. */
export const InsightFigure = ({ children, note, tone, className, ref, ...rest }: InsightFigureProps) => (
  <p {...rest} ref={ref} data-mu-system className={cn("mu-insight-figure", className)}>
    <span className="mu-insight-figure-n">{children}</span>
    {note != null && (
      <span className="mu-insight-figure-note" data-tone={tone}>
        {note}
      </span>
    )}
  </p>
);
