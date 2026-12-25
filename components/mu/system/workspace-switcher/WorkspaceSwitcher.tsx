"use client";
// @mu-release 1.0.0

/* ══ Workspace switcher ═════════════════════════════════════
   Which workspace you are in, at the top of the sidebar, and the way to
   another: its mark, its name and its plan, opening a list you can
   search, with New workspace at its end (and ⌘1 to ⌘9 to jump, when the
   app turns them on).

   Calm, one look. The trigger is the core key, ghost, at 40, laid out as
   the user menu's is, so the sidebar's top and foot are one pair: the
   workspace's 24 mark (the core avatar: its logo, or its initials on the
   ink plate) at an even 8 from the key's edges, its name over its plan
   (14/20 at 500 over 13/18 in ink-3, the core row's title over its
   description, each cut with an ellipsis), and the
   up-down chevron at its end.

   It opens the core popover (the float, 320 wide) as a picker: a search
   field at the top, then the workspaces as core list rows (36, a 24 mark,
   the name, the plan as the row's quiet sub), the current one on the
   list's 6% wash; at a row's end, its waiting count (the core badge,
   amber: something there needs you) and the keycap that jumps to it.
   After a hairline, New workspace. The field sits concentric in the
   float (inset by the float's corner less the field's: 4); the rows sit
   at the menu's own pad (6), where their 8 corner is concentric.

   Keys: typing filters at once (the name or the plan, case and accents
   folded); ↓ goes from the field into the list (the first row that
   matches); ↑ on the first row comes back to the field; Enter in the
   field takes the first match; Esc clears what is typed, then closes,
   and focus goes back to the trigger. With `shortcuts` on (off by
   default: ⌘1 to ⌘9 are the browser's own tab keys), ⌘1 to ⌘9 (Ctrl off
   an Apple device) jump to the workspace in that place, open or not,
   except while a person types in a field; the keycaps name the platform's
   key, and draw only once it is known (never in a server render). A phone
   has no keyboard: no keycaps there, and its rows are a finger's 44. With
   no match it says so, and New workspace stays; with no workspaces at all
   it says there are none yet.

   Choosing the workspace you are in only closes the list. A switch that
   returns a promise moves only once it lands: until then the trigger
   holds the new name over "Switching…"; refused, it stays where it was,
   says so politely, and the refusal is handed to onActionError.

   `mark` (opt-in) is the rail's form: the trigger is the mark alone, a
   square ghost key at 40 with the 24 mark, its name and plan its name
   and tooltip, and the list opens beside it, into the page, lined up with
   its foot (a rail's foot is where it sits). */

import "../core/tokens.css";
import "./workspace-switcher.css";
import {
  type ComponentProps,
  forwardRef,
  type KeyboardEvent,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { cn } from "@/lib/utils";
import { settle, useAction } from "../core/action";
import { announce } from "../core/announcer/Announcer";
import { Avatar, type AvatarTint } from "../core/avatar/Avatar";
import { Badge } from "../core/badge/Badge";
import { Field } from "../core/field/Field";
import { usePhone } from "../core/float";
import { formatNumber } from "../core/format";
import { Icon } from "../core/icon/Icon";
import { ChevronsUpDown, LogOut, Plus, Search } from "../core/icon/icons";
import { composing, focusBy, keyTaken } from "../core/input";
import { Key } from "../core/key/Key";
import { Keycap } from "../core/keycap/Keycap";
import { useWords } from "../core/language";
import { List, ListEmpty, ListItem } from "../core/list/List";
import { useLocale } from "../core/locale";
import { Popover } from "../core/popover/Popover";
import { Separator } from "../core/separator/Separator";
import type { Pressable } from "../core/states";

/** A workspace: off with its reason (`disabled`, `reason`) when a person can't switch to it now (a lapsed plan, an
 * invite not yet taken); its row stays, says why at its end, and switches nothing. */
export type Workspace = Pressable & {
  id: string;
  name: string;
  /** Its plan, quiet under the name ("Team plan"). */
  plan?: string;
  /** Its logo; its initials when it is missing or fails. */
  src?: string;
  tint?: AvatarTint;
  /** What waits on you there: an amber count on its row. */
  waiting?: number;
};

export type WorkspaceSwitcherLabels = {
  /** The trigger's name: {name} and {plan}. */
  trigger: string;
  /** The picker's name. */
  list: string;
  search: string;
  /** No match: {query} is what was typed. */
  none: string;
  /** No workspaces at all: in the list, and as the trigger's name. */
  empty: string;
  create: string;
  /** Sign out, and what its row says once it was refused. */
  signOut: string;
  signOutFailed: string;
  /** The waiting count's words: {count}. */
  waiting: string;
  /** The keycaps' modifier; left out, the platform's (⌘ on an Apple device, else Ctrl). */
  mod?: string;
  /** Under the new workspace's name while your switch loads. */
  switching: string;
  /** Said politely when a switch is refused: you stay where you were. */
  failed: string;
};
const LABELS: WorkspaceSwitcherLabels = {
  trigger: "Workspace: {name}, {plan}",
  list: "Workspaces",
  search: "Find a workspace",
  none: "No workspace matches “{query}”",
  empty: "No workspaces yet",
  create: "New workspace",
  signOut: "Sign out",
  signOutFailed: "Couldn't sign out. Try again.",
  waiting: "{count} waiting on you",
  switching: "Switching…",
  failed: "Couldn't switch workspace. You're still in {name}.",
};

/** Pressable, and the root element's own props less what the part owns. */
type WorkspaceSwitcherRoot = Pressable & Omit<ComponentProps<"div">, "ref" | "children" | "defaultValue">;

export type WorkspaceSwitcherProps = WorkspaceSwitcherRoot & {
  workspaces: readonly Workspace[];
  /** The workspace you are in (controlled, with onValueChange). */
  value?: string;
  /** The workspace at first (uncontrolled); the first when left out. */
  defaultValue?: string;
  /** Every switch to another workspace: a row, Enter in the field, or ⌘1 to ⌘9. Return a promise and the trigger
   *  holds the new workspace's name over "Switching…", a spinner on its mark, until it settles; its size never moves,
   *  and it moves to the new one only once the promise lands. */
  onValueChange?: (id: string) => unknown;
  /** A refused switch (a throw or a refused promise) is handed back here, never rethrown; the switcher stays where it
   *  was. */
  onActionError?: (error: unknown) => unknown;
  /** New workspace: drawn only when given. */
  onCreate?: () => void;
  /** New workspace off, with why (`{ disabled: true, reason: "Your plan holds one workspace" }`). */
  create?: Pressable;
  /** Sign out of the app, the last row, with who is signed in (`email`) at its end: drawn only when given. A promise
   *  keeps the row until it lands; a refusal is said on it and handed to onActionError. */
  onSignOut?: () => unknown;
  email?: string;
  /** ⌘1 to ⌘9 (Ctrl off an Apple device) jump to the first nine, never while a person types in a field. Off by default:
   *  they are the browser's own tab keys, so turn them on only where the app owns them. Off binds none and shows no
   *  keycaps. */
  shortcuts?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  labels?: Partial<WorkspaceSwitcherLabels>;
  /** The rail's form: the trigger is the 24 mark alone in a square key at 40 (its name and plan said in its name and
   *  tooltip), and the list opens beside it, into the page, lined up with its foot. */
  mark?: boolean;
};

// case and accents folded, so "cafe" finds "Café"
const fold = (t: string) => t.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

// the platform's modifier, read in the browser only: null in a server render and while hydrating, so no keycap is
// drawn that the browser would then contradict
const never = () => () => {};
const platformMod = () => (/Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent) ? "⌘" : "Ctrl");
const capOf = (mod: string, key: string) => (mod.length > 1 ? `${mod}+${key}` : `${mod}${key}`);

export const WorkspaceSwitcher = forwardRef<HTMLDivElement, WorkspaceSwitcherProps>(function WorkspaceSwitcher(
  {
    workspaces,
    value,
    defaultValue,
    onValueChange,
    onActionError,
    onCreate,
    create,
    onSignOut,
    email,
    disabled,
    reason,
    shortcuts = false,
    open,
    defaultOpen,
    onOpenChange,
    labels: given,
    mark,
    className,
    ...rest
  },
  ref,
) {
  const L = useWords("workspace-switcher", LABELS, given);
  const loc = useLocale();
  const phone = usePhone();
  const listId = useId();
  const root = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLDivElement, []);
  const known = useSyncExternalStore(never, platformMod, () => null);
  const mod = given?.mod ?? known;
  const caps = shortcuts && !phone && mod !== null;

  const [own, setOwn] = useState(defaultValue);
  const at = value ?? own ?? workspaces[0]?.id;
  const here = workspaces.find((w) => w.id === at);

  const [ownOpen, setOwnOpen] = useState(!!defaultOpen);
  const shown = open ?? ownOpen;
  const [query, setQuery] = useState("");
  const setShown = (o: boolean) => {
    // off, it never opens
    if (o && disabled) return;
    if (open === undefined) setOwnOpen(o);
    onOpenChange?.(o);
    if (!o) setQuery("");
  };
  // a switch that loads: the id it is on its way to, until its promise settles (the latest switch wins)
  const [going, setGoing] = useState<string | null>(null);
  // the switch asked last: an earlier one that settles after it neither lands nor says it was refused (the host still
  // hears the refusal)
  const asked = useRef<string | null>(null);
  const land = (id: string) => {
    if (value === undefined) setOwn(id);
  };
  const pick = (id: string) => {
    // an off workspace (its row says why) or an off switcher: nothing to switch
    if (disabled || workspaces.find((w) => w.id === id)?.disabled) return;
    setShown(false);
    // the workspace you are in: nothing to switch
    if (id === at) return;
    let waited = false;
    const was = here?.name ?? "";
    /* a switch becomes the one asked last when it lands at once or starts to wait; one refused at once changes
       nothing, so an earlier switch still on its way lands as it would have */
    const waits = settle(
      () => onValueChange?.(id),
      () => {
        if (!waited) asked.current = id;
        if (asked.current === id) land(id);
        setGoing((g) => (g === id ? null : g));
      },
      (error) => {
        if ((!waited || asked.current === id) && root.current) announce(root.current, L.failed.replace("{name}", was));
        setGoing((g) => (g === id ? null : g));
        onActionError?.(error);
      },
    );
    if (!waits) return;
    waited = true;
    asked.current = id;
    setGoing(id);
  };

  // ⌘1 to ⌘9 when the app turns them on, open or not, never while a person types in a field
  const list = useRef<HTMLDivElement>(null);
  const latest = useRef({ workspaces, pick });
  latest.current = { workspaces, pick };
  useEffect(() => {
    if (!shortcuts) return;
    const down = (e: globalThis.KeyboardEvent) => {
      // never while a person types in a field, nor under a layer not its own (its open list, or one it sits in), as
      // core/input's keyTaken reads it
      if (keyTaken(e, { mine: list.current ?? root.current }) || !(e.metaKey || e.ctrlKey) || e.altKey || e.shiftKey)
        return;
      const n = "123456789".indexOf(e.key);
      const w = n < 0 ? undefined : latest.current.workspaces[n];
      if (!w) return;
      e.preventDefault();
      latest.current.pick(w.id);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [shortcuts]);

  const q = fold(query.trim());
  const hits = q ? workspaces.filter((w) => fold(`${w.name} ${w.plan ?? ""}`).includes(q)) : workspaces;

  const field = useRef<HTMLInputElement>(null);
  const rows = () => [...(list.current?.querySelectorAll<HTMLElement>("[data-rove]") ?? [])];
  const fieldKeys = (e: KeyboardEvent<HTMLInputElement>) => {
    if (composing(e)) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      focusBy(rows()[0]);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const first = hits.find((w) => !w.disabled);
      if (first) pick(first.id);
    } else if (e.key === "Escape" && query) {
      // the words first; the next Esc closes
      e.preventDefault();
      e.stopPropagation();
      setQuery("");
    }
  };
  const listKeys = (e: KeyboardEvent<HTMLDivElement>) => {
    if (composing(e)) return;
    if (e.key === "ArrowUp" && e.target === rows()[0]) {
      e.preventDefault();
      focusBy(field.current);
    }
  };

  const leave = useAction(() => onSignOut?.(), { onError: onActionError, words: { failed: L.signOutFailed }, root });
  const face = (w: Workspace | undefined) => <Avatar size={24} name={w?.name} src={w?.src} logo tint={w?.tint} />;
  const named = L.trigger
    .replace("{name}", here?.name ?? L.empty)
    .replace("{plan}", here?.plan ?? "")
    .replace(/, $/, "");
  const trigger = mark ? (
    <Key
      intent="ghost"
      size={40}
      icon={face(here)}
      label={named}
      disabled={disabled}
      reason={reason}
      busy={going !== null}
      busyLabel={L.switching}
      className="mu-ws-mark"
    />
  ) : (
    <Key
      intent="ghost"
      size={40}
      aria-label={named}
      iconEnd={<Icon icon={ChevronsUpDown} className="mu-ws-turn" />}
      disabled={disabled}
      reason={reason}
      busy={going !== null}
      busyLabel={(workspaces.find((w) => w.id === going) ?? here)?.name}
      busySub={L.switching}
      className="mu-ws-key"
      icon={face(here)}
      sub={here?.plan || undefined}
    >
      {here?.name ?? L.empty}
    </Key>
  );

  return (
    <div {...rest} data-mu-system data-slot="workspace-switcher" ref={root} className={cn("mu-ws", className)}>
      <Popover
        trigger={trigger}
        aria-label={L.list}
        open={shown}
        onOpenChange={setShown}
        side={mark ? "inline-end" : undefined}
        align={mark ? "end" : undefined}
        className="mu-ws-pop"
        data-mark={mark || undefined}
      >
        <div className="mu-ws-find">
          <Field
            ref={field}
            size={32}
            type="text"
            role="searchbox"
            inputMode="search"
            enterKeyHint="go"
            autoComplete="off"
            spellCheck={false}
            aria-label={L.search}
            aria-controls={listId}
            placeholder={L.search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={fieldKeys}
            start={<Icon icon={Search} />}
          />
        </div>
        <div className="mu-ws-rows">
          {hits.length === 0 && (
            <ListEmpty title={q ? L.none.replace("{query}", query.trim()) : L.empty} role="status" />
          )}
          <List ref={list} label={L.list} id={listId} onKeyDown={listKeys}>
            {hits.map((w) => {
              const place = workspaces.indexOf(w) + 1;
              const waiting = w.waiting ?? 0;
              return (
                <ListItem
                  key={w.id}
                  lead={face(w)}
                  sub={w.plan && <span className="mu-ws-plan">{w.plan}</span>}
                  current={w.id === at}
                  disabled={w.disabled}
                  reason={w.reason}
                  onClick={() => pick(w.id)}
                  end={
                    waiting > 0 || (caps && place <= 9) ? (
                      <>
                        {waiting > 0 && (
                          <Badge
                            count={waiting}
                            tone="ask"
                            label={L.waiting.replace("{count}", formatNumber(waiting, undefined, loc))}
                          />
                        )}
                        {caps && mod && place <= 9 && (
                          <Keycap aria-hidden="true" dir="ltr">
                            {capOf(mod, String(place))}
                          </Keycap>
                        )}
                      </>
                    ) : undefined
                  }
                >
                  {w.name}
                </ListItem>
              );
            })}
            {(onCreate || onSignOut) && (
              <li role="none" className="mu-ws-sep">
                <Separator />
              </li>
            )}
            {onCreate && (
              <ListItem
                size={32}
                lead={<Icon icon={Plus} />}
                disabled={create?.disabled}
                reason={create?.reason}
                onClick={() => {
                  setShown(false);
                  onCreate();
                }}
              >
                {L.create}
              </ListItem>
            )}
            {onSignOut && (
              <ListItem
                size={32}
                lead={<Icon icon={LogOut} />}
                end={email && !leave.failed ? <span className="mu-ws-who">{email}</span> : undefined}
                aria-busy={leave.busy || undefined}
                onClick={async () => {
                  if (!leave.busy && (await leave.run())) setShown(false);
                }}
              >
                {leave.failed ? L.signOutFailed : L.signOut}
              </ListItem>
            )}
          </List>
        </div>
      </Popover>
    </div>
  );
});
