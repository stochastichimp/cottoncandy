"use client";
// @mu-release 1.0.0

/* ══ Breadcrumb ══════════════════════════════════════════════
   The path from the top of the app down to this page, in one line of the
   top bar.

   Calm, one look: each page above this one is a quiet link (14/20 at
   500, ink-3, ink under a pointer), and a small chevron of our own, 4
   wide and 12 tall in ink-3 with 6 clear on each side, stands between
   them. This page closes the line in plain ink, marked
   aria-current="page" and reachable by script, so a host can put focus
   on it after a move. With more than three pages above, the first and
   the nearest stay and the rest fold into a quiet 24 "…" key; it opens
   the core menu with one row per folded page. Given `pages` and
   `onDrill`, a raised 24 chevron key after this page opens the core menu
   of what lies inside it; the chosen page arrives as the new last step,
   moving 6 in from the start edge over --mu-row.

   It measures its own width: under 600 (a phone, or a side panel) the
   links give way to one Back key that carries the nearest page's name
   ("‹ Projects", read "Up to Projects"). That key gives up its words
   before this page's name does, so the bar never wraps. A name too long
   for its room ends in an ellipsis, and the core tooltip shows it whole
   (only when it was cut).

   A page a person may not open (`disabled`, with a `reason`: a locked
   section) stays in the trail at 0.45, reachable, and says why in its tip
   and its description; a press goes nowhere. */

import "../core/tokens.css";
import {
  type ComponentProps,
  cloneElement,
  Fragment,
  forwardRef,
  type MouseEvent,
  type ReactElement,
  type SyntheticEvent,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { Icon } from "../core/icon/Icon";
import { ChevronDown, ChevronLeft, Ellipsis, Folder } from "../core/icon/icons";
import { Key } from "../core/key/Key";
import { useWords } from "../core/language";
import { linkElement } from "../core/link/Link";
import { Menu, MenuItem } from "../core/menu/Menu";
import type { Pressable } from "../core/states";
import { Tooltip } from "../core/tooltip/Tooltip";
// last, so its rules follow the parts it dresses
import "./breadcrumb.css";

/** A page above this one: off with its reason (`disabled`, `reason`) when a person may not open it. */
export type BreadcrumbCrumb = Pressable & {
  /** Unique among the crumbs; left out, the href. */
  id?: string;
  label: string;
  /** Where the page is. */
  href: string;
  /** A client-side move (your router): call `event.preventDefault()` to keep the page. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
};

/** A page inside this one, in the drill: off with its reason when a person may not open it. */
export type BreadcrumbPage = Pressable & {
  id: string;
  label: string;
  /** A quiet count or note at the row's end ("3 files"). */
  meta?: string;
  /** Where it is; left out, the row only calls onDrill. */
  href?: string;
};

export type BreadcrumbLabels = {
  /** The landmark's name. */
  trail: string;
  /** The phone's Back key: {label} is the nearest parent. */
  back: string;
  /** The "…" key. */
  more: string;
  /** The drill key and its menu: {label} is the current page. */
  inside: string;
};

const LABELS: BreadcrumbLabels = {
  trail: "Breadcrumb",
  back: "Back to {label}",
  more: "More pages in the trail",
  inside: "Pages in {label}",
};

/** Parents shown whole; past this the ones between the first and the nearest fold into "…". */
export const BREADCRUMB_FOLD_AFTER = 3;

export type BreadcrumbProps = Omit<ComponentProps<"nav">, "ref" | "children"> & {
  /** The pages above this one, the top first. */
  parents: readonly BreadcrumbCrumb[];
  /** This page's name. */
  current: string;
  /** The drill: the pages inside this one, opened from a chevron after it. */
  pages?: readonly BreadcrumbPage[];
  /** A page chosen from the drill, with the row's event (`event.preventDefault()` keeps an `href` page for your
   * router); the host makes it the new current page. */
  onDrill?: (page: BreadcrumbPage, event: MouseEvent<HTMLElement>) => void;
  labels?: Partial<BreadcrumbLabels>;
};

const fill = (words: string, label: string) => words.replace("{label}", label);
const idOf = (c: BreadcrumbCrumb) => c.id ?? c.href;

/* the mark between steps: our own chevron, drawn 4 × 12 in a box of the same size, so the 6 clear on each side is
   exactly the space you see */
const SEP = (
  <svg aria-hidden="true" viewBox="0 0 4 12" fill="none" className="mu-breadcrumb-sep">
    <path d="M0.75 2 3.25 6 0.75 10" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

/* a name that may be cut: the core tooltip says it whole, and only when the ellipsis took some of it (measured as the
   pointer or focus arrives) */
function Whole({
  words,
  children,
}: {
  words: string;
  children: ReactElement<{ onPointerEnter?: unknown; onFocus?: unknown }>;
}) {
  const [cut, setCut] = useState(false);
  const [open, setOpen] = useState(false);
  const measure = (e: SyntheticEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const w = el.querySelector<HTMLElement>(".mu-breadcrumb-words") ?? el;
    setCut(w.scrollWidth > w.clientWidth);
  };
  return (
    <Tooltip content={words} side="bottom" open={open && cut} onOpenChange={setOpen}>
      {cloneElement(children, { onPointerEnter: measure, onFocus: measure })}
    </Tooltip>
  );
}

export const Breadcrumb = forwardRef<HTMLElement, BreadcrumbProps>(function Breadcrumb(
  { parents, current, pages, onDrill, labels: given, className, ...rest },
  ref,
) {
  const L = useWords("breadcrumb", LABELS, given);
  const A = linkElement();
  const up = parents[parents.length - 1];
  const folds = parents.length > BREADCRUMB_FOLD_AFTER;
  const first = parents[0];
  const shown = folds && first && up ? [first, up] : parents;
  const folded = folds ? parents.slice(1, -1) : [];

  // a page drilled into (the path grew by one step, the rest unchanged) moves in; any other change just lands
  const trail = [...parents.map((p) => p.label), current].join("\n");
  const [seen, setSeen] = useState({ trail, arrived: false });
  if (seen.trail !== trail) setSeen({ trail, arrived: trail.startsWith(`${seen.trail}\n`) });

  const crumb = (c: BreadcrumbCrumb) =>
    c.disabled ? (
      // off: the core key's link form (focusable, no href, its reason in the core tooltip on a rest, a focus or a tap,
      // and its description), drawn as a crumb
      <Key href={c.href} disabled reason={c.reason} className="mu-breadcrumb-link" data-disabled>
        <span className="mu-breadcrumb-words">{c.label}</span>
      </Key>
    ) : (
      <Whole words={c.label}>
        <A href={c.href} onClick={c.onClick} className="mu-breadcrumb-link">
          <span className="mu-breadcrumb-words">{c.label}</span>
        </A>
      </Whole>
    );
  const goes = (href: string | undefined) => (href != null ? { render: <A href={href} /> } : {});

  return (
    <nav
      aria-label={L.trail}
      {...rest}
      ref={ref}
      data-mu-system
      data-slot="breadcrumb"
      className={cn("mu-breadcrumb", className)}
    >
      {up && (
        <Key
          intent="ghost"
          size={32}
          icon={<Icon icon={ChevronLeft} size={16} />}
          aria-label={fill(L.back, up.label)}
          href={up.href}
          onClick={up.onClick}
          disabled={up.disabled}
          reason={up.reason}
          className="mu-breadcrumb-back"
        >
          {up.label}
        </Key>
      )}
      <ol className="mu-breadcrumb-trail">
        {shown.map((c, i) => (
          <Fragment key={idOf(c)}>
            <li className="mu-breadcrumb-parent">
              {crumb(c)}
              {SEP}
            </li>
            {i === 0 && folded.length > 0 && (
              <li className="mu-breadcrumb-parent">
                <Menu
                  aria-label={L.more}
                  trigger={
                    <Key
                      intent="ghost"
                      size={24}
                      icon={<Icon icon={Ellipsis} size={14} />}
                      label={L.more}
                      className="mu-breadcrumb-more"
                    />
                  }
                >
                  {folded.map((f) => (
                    <MenuItem
                      key={idOf(f)}
                      {...goes(f.disabled ? undefined : f.href)}
                      onClick={f.onClick}
                      disabled={f.disabled}
                      reason={f.reason}
                    >
                      {f.label}
                    </MenuItem>
                  ))}
                </Menu>
                {SEP}
              </li>
            )}
          </Fragment>
        ))}
        <Whole key={current} words={current}>
          <li
            aria-current="page"
            data-slot="breadcrumb-current"
            data-arrived={seen.arrived || undefined}
            tabIndex={-1}
            className="mu-breadcrumb-current"
          >
            {current}
          </li>
        </Whole>
        {onDrill && pages && pages.length > 0 && (
          <li className="mu-breadcrumb-drill">
            <Menu
              aria-label={fill(L.inside, current)}
              trigger={
                <Key
                  size={24}
                  icon={<Icon icon={ChevronDown} size={14} className="mu-breadcrumb-drill-glyph" />}
                  label={fill(L.inside, current)}
                  className="mu-breadcrumb-drill-key"
                />
              }
            >
              {pages.map((p) => (
                <MenuItem
                  key={p.id}
                  icon={<Icon icon={Folder} size={16} />}
                  {...goes(p.disabled ? undefined : p.href)}
                  disabled={p.disabled}
                  reason={p.reason}
                  onClick={(e: MouseEvent<HTMLElement>) => onDrill(p, e)}
                  end={p.meta}
                >
                  {p.label}
                </MenuItem>
              ))}
            </Menu>
          </li>
        )}
      </ol>
    </nav>
  );
});
