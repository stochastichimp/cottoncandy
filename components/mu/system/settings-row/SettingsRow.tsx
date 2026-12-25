"use client";
// @mu-release 1.0.0

/* ══ Settings row ═════════════════════════════════════════════
   One setting in a group card: its title, a line on what it does, and its one control, with saving, failed and off.

   The one idea: a setting saves the moment it changes, so the row itself says where that save is. The title
   (14/20 at 500) and its line (13/18, ink-3) on the left; the one control at the end, 24 from the words. Saving
   is the control's own busy face (the switch's thumb, the select's spinner); a failed save puts the control back
   where it was and says so on the row: a cherry cross, the words, and a 24 ghost Try again. Off keeps the title in
   ink and says why in the line, and the control is the core's off (0.45, still focusable).

   Kinds: a switch (20), a select (32, at least 160 wide so a short value never makes a stub), a segmented (28), a
   link (the value in ink-3 and a chevron, the whole key one press), and a value with its copy key (the core
   CopyCode). The row is at least 62 (--mu-row-lg) and grows with its words; the control stands
   at its end at every width, a long title or value wrapping; only one that would leave the words less than 120 goes
   under them. To a finger a select is 36 and as wide as the words it shows, and a segmented takes a line of its own.

   The group: a section's title (16/22 at 600) with a count and an end slot, a 13/18 line 4 under it, then the
   core card 8 under that, its rows on core separators, 16 in from the card's sides. Its card can be left out
   (`card={false}`) for a list that is its own card.

   Built on the core: Card, Separator, Key, Icon, Mark, CopyCode; the control is the host's core Switch, Select
   or Segmented, handed the row's names (`control` as a function) so it is read with the title and the line. */

import "../core/tokens.css";
import "./settings-row.css";
import { Children, type ComponentProps, Fragment, isValidElement, type ReactNode, useId } from "react";
import { cn } from "@/lib/utils";
import { Card } from "../core/card/Card";
import { CopyCode } from "../core/copy-key/CopyKey";
import { Icon } from "../core/icon/Icon";
import { ChevronRight } from "../core/icon/icons";
import { Key } from "../core/key/Key";
import { useWords } from "../core/language";
import { Mark } from "../core/marks/Marks";
import { Separator } from "../core/separator/Separator";
import { UNSEEN } from "../core/unseen";

/** What the row hands a control drawn by a function: spread `props` on it, and `busy`, `disabled` and `reason`
 *  where it takes them (the core Switch and Select do; a Segmented takes `disabled` and `reason` on each option). */
export type SettingsRowControl = {
  props: { "aria-labelledby": string; "aria-describedby": string };
  busy: boolean;
  disabled: boolean;
  reason?: string;
};

export type SettingsRowLabels = {
  /** The failed row's key. */
  retry: string;
};
export const SETTINGS_ROW_LABELS: SettingsRowLabels = { retry: "Try again" };

export type SettingsRowProps = Omit<ComponentProps<"div">, "children" | "title"> & {
  /** What the setting is, 14/20 at 500. */
  title: ReactNode;
  /** A line on what it does, 13/18 in ink-3. */
  hint?: ReactNode;
  /** The one control at the end: a core Switch (20), Select (32) or Segmented (28). As a function it is handed the
   *  row's names and state, so it is read with the title and says saving and off in its own face. */
  control?: ReactNode | ((row: SettingsRowControl) => ReactNode);
  /** A link row: the value in ink-3 with a chevron, one key to where it is set (with `href` or `onOpen`; with neither,
   *  the value alone). */
  link?: ReactNode;
  /** Where the link row goes. */
  href?: string;
  /** In place of `href`: what a press on the link row does. */
  onOpen?: () => void;
  /** A value row: the value in mono with its copy key (an id, a path, a version). */
  value?: string;
  /** Saving: the control's own busy face (the switch's thumb, the select's spinner). */
  busy?: boolean;
  /** Off: give a `reason`. The control stays focusable and says why. */
  disabled?: boolean;
  /** Why it is off: said in the line, in the hint's place, and by the control. */
  reason?: string;
  /** The save failed and the control is back where it was: what went wrong, and that it is back ("Couldn't save,
   *  so it's back on."), with a cherry cross and Try again (`onRetry`). */
  error?: ReactNode;
  /** Try again: called when the failed row's key is pressed. */
  onRetry?: () => void;
  labels?: Partial<SettingsRowLabels>;
};

/** One setting: title, line and its one control, at rest, saving (`busy`), failed and put back (`error`), or off
 *  with its reason (`disabled`, `reason`). */
export function SettingsRow({
  title,
  hint,
  control,
  link,
  href,
  onOpen,
  value,
  busy = false,
  disabled = false,
  reason,
  error,
  onRetry,
  labels,
  className,
  ...rest
}: SettingsRowProps) {
  const L = useWords("settings-row", SETTINGS_ROW_LABELS, labels);
  const id = useId();
  const off = disabled;
  const failed = error != null && error !== false;
  const line = off && reason ? reason : hint;
  const names = { "aria-labelledby": `${id}t`, "aria-describedby": `${id}d` };
  let end: ReactNode = null;
  if (link != null) {
    // the link row: one key, named by the title and the value it shows
    const words = (
      <span id={`${id}v`} className="mu-settings-row-value">
        {link}
      </span>
    );
    const face = {
      intent: "ghost" as const,
      size: 28 as const,
      iconEnd: <Icon icon={ChevronRight} size={16} />,
      "aria-labelledby": `${id}t ${id}v`,
      "aria-describedby": `${id}d`,
    };
    end =
      href != null && !off ? (
        <Key {...face} href={href}>
          {words}
        </Key>
      ) : !onOpen && !off ? (
        // nowhere to go: the value is read, not pressed
        words
      ) : (
        <Key {...face} onClick={onOpen} disabled={off} reason={off ? reason : undefined}>
          {words}
        </Key>
      );
  } else if (value != null) {
    end = (
      <CopyCode role="group" aria-labelledby={`${id}t`}>
        {value}
      </CopyCode>
    );
  } else if (typeof control === "function") {
    end = control({ props: names, busy, disabled: off, reason: off ? reason : undefined });
  } else {
    end = control;
  }
  return (
    <div
      data-mu-system
      data-slot="settings-row"
      data-state={failed ? "failed" : undefined}
      data-disabled={off || undefined}
      data-kind={link != null ? "link" : value != null ? "value" : undefined}
      aria-busy={busy || undefined}
      {...rest}
      className={cn("mu-settings-row", className)}
    >
      <div className="mu-settings-row-words">
        <div id={`${id}t`} className="mu-settings-row-title">
          {title}
        </div>
        <div id={`${id}d`} className="mu-settings-row-line" hidden={line == null || undefined}>
          {line}
        </div>
        {/* the refusal's words sit in a status that is always there (empty at rest), so they are read as they come;
            the mark and the retry key stay outside it */}
        <div className={cn("mu-settings-row-error", !failed && UNSEEN)} data-shown={failed || undefined}>
          {failed && <Mark mark="failed" />}
          <span className="mu-settings-row-error-words" role="status">
            {failed ? error : null}
          </span>
          {failed && onRetry && (
            <Key intent="ghost" size={24} onClick={onRetry}>
              {L.retry}
            </Key>
          )}
        </div>
      </div>
      {end != null && <div className="mu-settings-row-end">{end}</div>}
    </div>
  );
}

export type SettingsGroupProps = Omit<ComponentProps<"section">, "title"> & {
  /** The section's name, 16/22 at 600: it names the section. */
  title?: ReactNode;
  /** A figure after the title ("8"), 13/18 in ink-3. */
  count?: ReactNode;
  /** At the header's end: one key or a filter field. */
  end?: ReactNode;
  /** A quiet word on it ("Updated 9 minutes ago", "Resets on 6 Jan"): before its end; on a phone under the title. */
  said?: ReactNode;
  /** The page's own key, on this first header's line where a phone's bar says the page's title (the page's head then
   *  gives it up: `SettingsLayoutHead`'s `moves`). */
  pageEnd?: ReactNode;
  /** A 13/18 line under the title: what the group is for. */
  hint?: ReactNode;
  /** The title's heading level: 3 by default (2 on a page of its own). */
  level?: 2 | 3 | 4;
  /** `false`: the rows stand under the header with no card of their own (a list that is its own card). */
  card?: boolean;
  /** Its rows: a core separator is drawn between each two. */
  children: ReactNode;
};

/** A group of settings rows: its title, count, end slot and line over the core card that holds them. */
export function SettingsGroup({
  title,
  count,
  end,
  said,
  pageEnd,
  hint,
  level = 3,
  card = true,
  children,
  className,
  ...rest
}: SettingsGroupProps) {
  const id = useId();
  const H = `h${level}` as "h3";
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <section
      data-mu-system
      data-slot="settings-group"
      aria-labelledby={title != null ? `${id}h` : undefined}
      {...rest}
      className={cn("mu-settings-group", className)}
    >
      {(title != null || end != null || said != null) && (
        <div className="mu-settings-group-bar">
          {title != null && (
            <H id={`${id}h`} className="mu-settings-group-title">
              {title}
              {count != null && <span className="mu-settings-group-count">{count}</span>}
            </H>
          )}
          {pageEnd != null && <div className="mu-settings-group-page-end">{pageEnd}</div>}
          {said != null && <div className="mu-settings-group-said">{said}</div>}
          {end != null && <div className="mu-settings-group-end">{end}</div>}
        </div>
      )}
      {hint != null && <p className="mu-settings-group-line">{hint}</p>}
      {card ? (
        <Card className="mu-settings-group-card">
          {rows.map((row, i) => (
            <Fragment key={row.key ?? i}>
              {i > 0 && <Separator />}
              {row}
            </Fragment>
          ))}
        </Card>
      ) : (
        children
      )}
    </section>
  );
}
