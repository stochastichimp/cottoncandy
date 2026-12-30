"use client";
// @mu-release 1.0.0

/* Two settings rows that hold their own save: a switch and a choice. The new value shows at once and the control says it
   is saving; refused, it is back where it was and the row says so (`failed`) with Try again. One change at a time a row. */

import { type ReactNode, useEffect, useRef, useState } from "react";
import { settle } from "../core/action";
import { useLatest } from "../core/motion";
import { Select, SelectItem } from "../core/select/Select";
import { Switch } from "../core/switch/Switch";
import { SettingsRow } from "./SettingsRow";

type Common = {
  title: string;
  hint?: ReactNode;
  /** Why it can't be changed, when it can't: the control is off and says it. */
  reason?: string;
  /** What the row says when a save is refused and the control is back. */
  failed: string;
  /** A refusal is handed here, once. */
  onActionError?: (error: unknown) => unknown;
};

/* what a person has asked for and isn't kept yet, and what was refused */
function useAsked<V>(value: V, save: (value: V) => unknown, onActionError?: (error: unknown) => unknown) {
  const [asked, setAsked] = useState<{ value: V }>();
  const [refused, setRefused] = useState<{ value: V }>();
  const ask = (next: V) => {
    setAsked({ value: next });
    setRefused(undefined);
    settle(
      () => save(next),
      () => setAsked(undefined),
      (error) => {
        setAsked(undefined);
        setRefused({ value: next });
        onActionError?.(error);
      },
    );
  };
  return {
    now: asked ? asked.value : value,
    busy: !!asked,
    ask,
    refused: !!refused,
    again: () => refused && ask(refused.value),
  };
}

/** Rows that keep parts of one field of a record (a table's boxes, two switches): `turn(to, send)` sends one after
 *  another. `to` makes the fields to send of the record with what was kept here before it, also while the record hasn't
 *  been read again, so a second one never writes a field as it was before the first. */
export function useInTurn<T extends object>(record: T) {
  const read = useLatest(record);
  const last = useRef<Promise<unknown>>(Promise.resolve());
  // kept, and not yet in the record as it is read
  const kept = useRef<((record: T) => Partial<T>)[]>([]);
  const made = () => {
    const now = kept.current.reduce((was, to) => ({ ...was, ...to(was) }), read.current);
    if (JSON.stringify(now) === JSON.stringify(read.current)) kept.current = [];
    return now;
  };
  useEffect(() => void (kept.current.length && made()));
  return <P extends Partial<T>>(to: (record: T) => P, send: (fields: P) => unknown) => {
    const sent = last.current.then(async () => {
      if ((await send(to(made()))) === false) throw new Error();
      kept.current.push(to);
    });
    last.current = sent.catch(() => undefined);
    return sent;
  };
}

/** What a person did to a list (`was`, then `now`), to be done to the list as it is by the time it is sent: for
 *  `useInTurn`, so two names added quickly are both in it. */
export const listChange =
  <V,>(was: readonly V[], now: readonly V[]) =>
  (list: readonly V[]) => [
    ...list.filter((v) => now.includes(v) || !was.includes(v)),
    ...now.filter((v) => !was.includes(v)),
  ];

export type SettingsSwitchRowProps = Common & {
  on: boolean;
  /** Saves it: a throw or a refused thenable puts the switch back. */
  onSave: (on: boolean) => unknown;
};
/** A switch that saves as it is turned. */
export function SettingsSwitchRow({ on, onSave, title, hint, reason, failed, onActionError }: SettingsSwitchRowProps) {
  const at = useAsked(on, onSave, onActionError);
  return (
    <SettingsRow
      title={title}
      hint={hint}
      busy={at.busy}
      disabled={!!reason}
      reason={reason}
      error={at.refused ? failed : undefined}
      onRetry={at.again}
      control={(row) => (
        <Switch
          size={20}
          {...row.props}
          busy={row.busy}
          disabled={row.disabled}
          reason={row.reason}
          checked={at.now}
          onCheckedChange={at.ask}
        />
      )}
    />
  );
}

export type SettingsChoice = { id: string; label: string };
export type SettingsSelectRowProps = Common & {
  value: string;
  choices: readonly SettingsChoice[];
  /** Saves the choice: a throw or a refused thenable puts the old one back. */
  onSave: (id: string) => unknown;
  /** It stands as it is: plain words, and the hint says why. */
  fixed?: boolean;
};
/** A choice that saves as it is picked. */
export function SettingsSelectRow({
  value,
  choices,
  onSave,
  fixed,
  title,
  hint,
  reason,
  failed,
  onActionError,
}: SettingsSelectRowProps) {
  const at = useAsked(value, onSave, onActionError);
  return (
    <SettingsRow
      title={title}
      hint={hint}
      busy={at.busy}
      disabled={!!reason}
      reason={reason}
      error={at.refused ? failed : undefined}
      onRetry={at.again}
      // one that stands as it is reads as words, never as a dimmed field
      link={fixed ? choices.find((c) => c.id === value)?.label : undefined}
      control={(row) => (
        <Select
          size={32}
          fit="items"
          {...row.props}
          busy={row.busy}
          disabled={row.disabled}
          reason={row.reason}
          value={at.now}
          items={Object.fromEntries(choices.map((c) => [c.id, c.label]))}
          onValueChange={(next) => next && next !== at.now && at.ask(next)}
        >
          {choices.map((c) => (
            <SelectItem key={c.id} value={c.id}>
              {c.label}
            </SelectItem>
          ))}
        </Select>
      )}
    />
  );
}
