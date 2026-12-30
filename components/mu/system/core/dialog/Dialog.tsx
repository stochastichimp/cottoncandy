"use client";
// @mu-release 1.0.0

/* ══ Dialog ════════════════════════════════════════════════
   One focused step that needs an answer before you go on (Rename, reveal
   a key once): the modal surface, 420 wide (560 and 720 for more), 24 in,
   the modal corner, over the scrim with its still 4px blur. A title 16/22
   at 500, a line in ink-2, the form, then the keys at 32: Cancel quiet
   and the one verb solid, last; a step back or a note may sit at the
   keys' start. The × (a 28 quiet key at 21 in) is level with the title.
   A long form scrolls between the head and the keys, which stay; a
   hairline under the head and over the keys shows only while there is
   more that way. It opens from what opened it (scale .95 to 1 from that
   control's centre, in 200ms) and leaves in 100ms to .97; under reduced
   motion it only fades. Focus starts in the first field marked wrong,
   else the first field, a choice's picked option, the verb, then the ×;
   it stays in and goes back to what opened it (opened from state, the
   last control used outside a layer), or the row after it, or the
   heading. Enter in a field runs the verb, ⌘↵ (Ctrl+Enter) runs it
   from anywhere; Esc and the × close it. A press outside closes one with
   no field only (a stray press never throws away typing). While the verb
   is busy the body waits, and Esc and the scrim do nothing; a refused
   verb sends focus to the field to fix; done, the verb says so with a
   tick, and once it has left `onDone` runs. On a phone it is the bottom
   sheet. `bare` is the surface alone (a command bar): no head, no × and
   no keys, no inset, 96 from the window's top; the title names it; with
   `fullOnPhone` it fills a phone's window.

   AlertDialog is the confirm (role alertdialog): a 32 plate with the
   glyph, then the title and words, then what it needs (a name to type);
   Cancel raised and the verb in cherry, or solid for a step that
   destroys nothing (`intent`). Focus starts in its field, else on
   Cancel, so Enter cancels and ⌘↵ confirms; there is no × and no press
   outside. Busy, Cancel waits; failed, one red line sits over the keys
   and shakes once. `confirmText` asks for a name typed first: a field
   last, by the keys, and the verb stays off, saying so, until what is
   typed is that name exactly (case kept, spaces at its ends trimmed). On a phone it stays centred with no plate, Cancel
   and the verb side by side at 44; one too long for its half puts them one over the other, the verb on top. */

import "../tokens.css";
import "./dialog.css";
import { AlertDialog as Alert } from "@base-ui/react/alert-dialog";
import { Dialog as Base } from "@base-ui/react/dialog";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { Field } from "../field/Field";
import { carry, giveBack, opener, useOpen, usePhone } from "../float";
import { Icon } from "../icon/Icon";
import { Check, ChevronLeft, Trash2, X } from "../icon/icons";
import { composing, focusBy, refusedIn } from "../input";
import { Key, type Step } from "../key/Key";
import { Keycap } from "../keycap/Keycap";
import { fill, type SomeOf, useWords } from "../language";
import { useLatest } from "../motion";
import { Plate } from "../plate/Plate";
import { FIELDS, firstStop, Sheet } from "../sheet/Sheet";

/** The one action that completes it. */
export type DialogVerb = {
  label: ReactNode;
  onClick: () => void;
  /** It runs: the key shows its spinner, Cancel waits, and Esc and the scrim do nothing. */
  busy?: boolean;
  /** What it says while busy (Deleting); left out, its words stay. */
  busyLabel?: ReactNode;
  /** It can't run yet; `reason` says why. */
  disabled?: boolean;
  reason?: string;
  /** It went through: the key says `doneLabel` with a tick and takes no second press. Close the dialog while it holds,
   * and `onDone` runs once the dialog has left. Never on a destructive verb (the row leaving says it). */
  done?: boolean;
  /** What it says when done (Saved); left out, its words stay. */
  doneLabel?: ReactNode;
};

/** Its own words: Cancel, and the ×'s name. The alert dialog reads them too, and with `confirmText` the typed
 *  confirm's label and the verb's reason while the name isn't typed ({name} is the name). */
export type DialogLabels = { cancel: string; close: string; typeToConfirm?: string; typeFirst?: string };
export const DIALOG_LABELS: Required<DialogLabels> = {
  cancel: "Cancel",
  close: "Close",
  typeToConfirm: "Type {name} to confirm",
  typeFirst: "Type {name} first",
};

/** The typed confirm's one rule: the name exactly, its case kept; spaces at the ends of what is typed don't count. */
export const typedMatches = (typed: string, name: string) => name.length > 0 && typed.trim() === name;

type Common = Omit<ComponentPropsWithoutRef<"div">, "title" | "children"> & {
  /** What opens it: one element that takes a ref (a Key). Leave it out to open it from state. */
  trigger?: ReactElement;
  /** Its heading, read out as its name. */
  title: ReactNode;
  /** What happens, under the title in ink-2. */
  description?: ReactNode;
  /** Open, when you hold it (with onOpenChange). */
  open?: boolean;
  /** Open on first render, then it opens and closes on its own. */
  defaultOpen?: boolean;
  /** Called with the next open state: the trigger, Cancel, the ×, Escape or a press outside. */
  onOpenChange?: (open: boolean) => void;
  verb?: DialogVerb;
  /** One red line over the keys: why the verb failed. The keys stay. */
  error?: ReactNode;
  /** Its words: Cancel, and the ×'s name. */
  labels?: SomeOf<DialogLabels>;
  /** Called once it has left after its verb went through (closed while `verb.done`), so the page changes after the
   * dialog has gone. Cancel, Escape and the × never call it. */
  onDone?: () => void;
};

export type DialogProps = Common & {
  /** The form: fields, a choice, words. */
  children?: ReactNode;
  /** Its width, not a control's height (so its own words, not a `Step`): 420 (`md`), 560 (`lg`) or 720 (`xl`). */
  size?: "md" | "lg" | "xl";
  /** No head, no keys, no inset: the modal surface holds only its children (a command bar's field and list), 96 from
   * the window's top so it grows down as its list does. The title still names it, not drawn; a press outside closes
   * it (its words are a query, not a form); on a phone too, it stays this surface. */
  bare?: boolean;
  /** With `bare`, on a phone the surface fills the window, square, as a platform's own search does (give its field a
   *  Cancel key); left out, it stays the floating surface there too. */
  fullOnPhone?: boolean;
  /** A way back a step, at the keys' start (a flow of two steps); on a phone, before the verb. */
  back?: { label: ReactNode; onClick: () => void };
  /** Words at the keys' start in ink-3 (who it is sent from); never on a phone, where the keys take the width. */
  footNote?: ReactNode;
  /** No Cancel: the step has its own way out (back, or the ×). */
  noCancel?: boolean;
  /** Only its own keys end it (a secret shown once, and its Done): no ×, and Escape, a press outside and a swipe leave
   *  it open. */
  held?: boolean;
};

export type AlertDialogProps = Common & {
  verb: DialogVerb;
  /** What the confirm needs under its words: the name to type, a checkbox. Focus starts in its first field. */
  children?: ReactNode;
  /** `danger` (the default): a fail plate with a bin and the verb in cherry. `solid`: a step that destroys nothing
   * (Approve), an ink plate with a tick and the verb solid, and Enter in a field runs it. */
  intent?: "danger" | "solid";
  /** The plate's glyph; a bin by default (a tick when `solid`). */
  icon?: ReactNode;
  /** The word after ⌘↵ at the keys' start (deletes); left out, no hint. Never on a phone. */
  hint?: ReactNode;
  /** A name to type before the verb wakes (the workspace's): a field under the words, focus in it, and the verb off
   *  with its reason until what is typed is this exactly (case kept, spaces at the ends trimmed). A fresh open starts
   *  empty. */
  confirmText?: string;
};

/* run the verb: ⌘↵ anywhere, and in a form a plain Enter in a field; a refused verb sends focus to what to fix. Its
   onDone runs once the dialog has left, when it closed while its verb was done */
function useVerb(
  verb: DialogVerb | undefined,
  popup: { current: HTMLElement | null },
  plain: boolean,
  onDone?: () => void,
) {
  const done = !!verb?.done;
  const landed = useRef(false);
  useEffect(() => {
    landed.current = done;
  }, [done]);
  const left = (open: boolean) => {
    if (open || !landed.current) return;
    landed.current = false;
    onDone?.();
  };
  const run = () => {
    if (!verb || verb.busy || verb.done || verb.disabled || refusedIn(popup.current)) return;
    verb.onClick();
    requestAnimationFrame(() => {
      const p = popup.current;
      if (!p?.isConnected || p.hasAttribute("data-ending-style")) return;
      const f =
        p.querySelector<HTMLElement>(`:is(${FIELDS})[aria-invalid=true]`) ??
        [...p.querySelectorAll<HTMLInputElement>("input[required], textarea[required]")].find((i) => !i.value);
      if (f && document.activeElement !== f) focusBy(f);
    });
  };
  const now = useLatest(run);
  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (composing(e) || e.key !== "Enter" || e.defaultPrevented || e.shiftKey || e.altKey) return;
    const t = e.target as HTMLElement;
    const field = t instanceof HTMLInputElement && t.matches(FIELDS) && t.getAttribute("aria-expanded") !== "true";
    if (!(e.metaKey || e.ctrlKey || (plain && field))) return;
    e.preventDefault();
    // the field takes its words on the same Enter (a day, a time, a number): the verb runs once it holds them
    queueMicrotask(() => now.current());
  };
  return { run, onKeyDown, left };
}

/* the form scrolls between the head and the keys: a hairline shows on its edge only while there is more that way
   (data-above, data-below), and while it scrolls it is a stop, so the arrows and Page Down reach it */
const watched = new WeakSet<Element>();
function edges(el: HTMLElement | null) {
  if (!el || watched.has(el)) return;
  watched.add(el);
  const read = () => {
    const above = el.scrollTop > 1;
    const below = el.scrollTop + el.clientHeight < el.scrollHeight - 1;
    el.toggleAttribute("data-above", above);
    el.toggleAttribute("data-below", below);
    if (above || below || el.scrollHeight > el.clientHeight + 1) el.tabIndex = 0;
    else el.removeAttribute("tabindex");
  };
  const ro = new ResizeObserver(read);
  ro.observe(el);
  for (const c of el.children) ro.observe(c);
  el.addEventListener("scroll", read, { passive: true });
  read();
}

/* the verb's key: its spinner while busy; a tick and its done words once it went through (never a destructive one) */
function verbOf(verb: DialogVerb, size: Step, run: () => void, danger = false) {
  const off = { busy: verb.busy, busyLabel: verb.busyLabel, disabled: verb.disabled, reason: verb.reason };
  if (danger)
    return (
      <Key intent="danger" confirm size={size} {...off} onClick={run}>
        {verb.label}
      </Key>
    );
  return (
    <Key intent="solid" size={size} {...off} icon={verb.done ? <Icon icon={Check} /> : undefined} onClick={run}>
      {verb.done ? (verb.doneLabel ?? verb.label) : verb.label}
    </Key>
  );
}

export const Dialog = forwardRef<HTMLDivElement, DialogProps>(function Dialog(
  {
    trigger,
    title,
    description,
    children,
    open,
    defaultOpen,
    onOpenChange,
    verb,
    error,
    labels,
    size = "md",
    bare,
    fullOnPhone,
    back,
    footNote,
    noCancel,
    held,
    onDone,
    className,
    ...rest
  },
  ref,
) {
  const [shown, setShown] = useOpen(open, defaultOpen, onOpenChange);
  const onPhone = usePhone();
  const phone = onPhone && !bare;
  // the opener, kept through the close: the trigger's merged ref is new each render, so React clears it in the very
  // commit that runs finalFocus; a deleted opener stays here, disconnected, for giveBack's fallback
  const from = useRef<Element | null>(null);
  const popup = useRef<HTMLDivElement | null>(null);
  const x = useRef<HTMLButtonElement>(null);
  const busy = !!verb?.busy;
  const { run, onKeyDown, left } = useVerb(verb, popup, true, onDone);
  const L = useWords("core-dialog", DIALOG_LABELS, labels);
  const cancel = L.cancel;
  const verbKey = verb && verbOf(verb, phone ? 40 : 32, run);
  const backKey = back && (
    <Key
      intent="ghost"
      size={phone ? 40 : 32}
      icon={<Icon icon={ChevronLeft} />}
      disabled={busy}
      onClick={back.onClick}
      className="mu-modal-back"
    >
      {back.label}
    </Key>
  );
  const fail = error != null && (
    <p className="mu-modal-error" role="alert">
      {error}
    </p>
  );
  const forward = (el: HTMLDivElement | null) => {
    popup.current = el;
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };
  const form = children != null && <Form busy={busy}>{children}</Form>;
  if (phone)
    return (
      <Sheet
        trigger={trigger}
        title={title}
        description={description}
        open={shown}
        onOpenChange={setShown}
        onOpenChangeComplete={left}
        held={busy || held}
        data-held={held || undefined}
        labels={labels}
        footer={
          (backKey || verbKey) && (
            <>
              {verbKey}
              {backKey}
            </>
          )
        }
        ref={forward}
        className={className}
        {...rest}
        onKeyDown={onKeyDown}
      >
        {form}
        {fail}
      </Sheet>
    );
  // opened from state (no trigger), it grows from and carries the light of the last control used outside a layer
  const mount = (el: HTMLDivElement | null) => {
    forward(el);
    const o = from.current ?? opener();
    carry(o, el);
    origin(o, el);
    if (!bare) comeIn(el);
  };
  const start = (backKey || footNote != null) && (
    <span className="mu-modal-start">
      {backKey}
      {footNote != null && <span className="mu-modal-note">{footNote}</span>}
    </span>
  );
  return (
    <Base.Root
      open={shown}
      onOpenChange={(o, d) => {
        // a stray press outside never throws away a form, and nothing closes it while its verb runs or it is held
        if (!o && (busy || held || (!bare && d.reason === "outside-press" && popup.current?.querySelector(FIELDS))))
          return;
        setShown(o);
      }}
      onOpenChangeComplete={left}
    >
      {trigger && (
        <Base.Trigger
          ref={(el: Element | null) => {
            if (el) from.current = el;
          }}
          render={trigger}
          data-mu-layer-trigger="dialog"
        />
      )}
      <Base.Portal>
        {/* the scrim is drawn in the portal too: it carries the opener's night or day and its motion */}
        <Base.Backdrop
          ref={(el: HTMLDivElement | null) => carry(from.current ?? opener(), el)}
          data-mu-system="core"
          data-mu-layer="dialog"
          className="mu-scrim"
        />
        <Base.Popup
          data-slot="dialog"
          data-mu-layer="dialog"
          {...rest}
          ref={mount}
          onKeyDown={onKeyDown}
          initialFocus={() =>
            firstStop(
              popup.current?.querySelector(".mu-modal-form") ?? null,
              popup.current?.querySelector<HTMLElement>(".mu-modal-foot [data-intent=solid]:not([aria-disabled])") ??
                x.current,
            )
          }
          finalFocus={() => giveBack(from)()}
          data-mu-system="core"
          data-size={size}
          data-bare={bare || undefined}
          data-full={(bare && fullOnPhone && onPhone) || undefined}
          className={cn("mu-modal", className)}
        >
          {bare ? (
            /* bare: the title names it, never drawn (a hidden element still names what points at it) */
            <Base.Title hidden className="mu-modal-title">
              {title}
            </Base.Title>
          ) : (
            /* the head row: the title, then the × in its end slot, on the title's line */
            <div className="mu-modal-head">
              <Base.Title className="mu-modal-title">{title}</Base.Title>
              {!held && (
                <Base.Close
                  ref={x}
                  render={
                    <Key
                      intent="ghost"
                      size={28}
                      icon={<Icon icon={X} size={14} />}
                      label={L.close}
                      className="mu-modal-x"
                    />
                  }
                />
              )}
            </div>
          )}
          {!bare && description != null && <Base.Description className="mu-modal-desc">{description}</Base.Description>}
          {form}
          {fail}
          {!bare && (verb || start || !noCancel) && (
            <div className="mu-modal-foot">
              {start}
              {!noCancel && (
                <Base.Close
                  render={
                    <Key intent="ghost" size={32} disabled={busy}>
                      {cancel}
                    </Key>
                  }
                />
              )}
              {verbKey}
            </div>
          )}
        </Base.Popup>
      </Base.Portal>
    </Base.Root>
  );
});

/* the form: it waits while the verb runs (set on the element: React 18 neither types nor passes inert), and scrolls
   between the head and the keys */
function Form({ busy, children }: { busy: boolean; children: ReactNode }) {
  return (
    <div
      className="mu-modal-form"
      ref={(el) => {
        if (!el) return;
        el.inert = busy;
        edges(el);
      }}
    >
      {children}
    </div>
  );
}

/* it grows from the control that opened it: its origin is that control's centre (a phone's sheet keeps its rise) */
function origin(from: Element | null, el: HTMLElement | null) {
  if (!from?.isConnected || !el) return;
  requestAnimationFrame(() => {
    const a = from.getBoundingClientRect();
    const p = el.getBoundingClientRect();
    if (a.width && p.width)
      el.style.setProperty(
        "--mu-modal-origin",
        `${Math.round(a.left + a.width / 2 - p.left)}px ${Math.round(a.top + a.height / 2 - p.top)}px`,
      );
  });
}

/* what it holds gets shorter in one step (an answer in a form's place): its edges and its keys come in to it, at once
   with less motion. Nothing moves under a press: it holds until the finger is up. What folds by itself, grows, or
   follows the window does as it did */
function comeIn(el: HTMLElement | null) {
  if (!el || watched.has(el)) return;
  watched.add(el);
  let [was, room, down] = [el.offsetHeight, innerHeight, false];
  let move: Animation | undefined;
  el.addEventListener("pointerdown", () => {
    down = true;
    move?.pause();
    const over = new AbortController();
    const go = () => {
      down = false;
      move?.play();
    };
    // two frames on: the press has found its key
    const up = () => {
      over.abort();
      requestAnimationFrame(() => requestAnimationFrame(go));
    };
    for (const end of ["pointerup", "pointercancel"]) addEventListener(end, up, { signal: over.signal });
  });
  const see = new ResizeObserver(() => {
    const [from, same] = [was, room === innerHeight];
    [was, room] = [el.offsetHeight, innerHeight];
    const css = getComputedStyle(el);
    const duration = parseFloat(css.getPropertyValue("--mu-float-in")) || 0;
    if (!was || !same || from - was < 24 || !(duration || down)) return;
    el.dataset.closing = "in";
    const height = [`${from}px`, `${was}px`];
    see.unobserve(el); // its own steps are not news
    move = el.animate({ height }, { duration: duration || 1, easing: css.getPropertyValue("--mu-ease-travel") });
    if (down) move.pause();
    move.onfinish = () => {
      move = undefined;
      delete el.dataset.closing;
      see.observe(el);
    };
  });
  see.observe(el);
}

export const AlertDialog = forwardRef<HTMLDivElement, AlertDialogProps>(function AlertDialog(
  {
    trigger,
    title,
    description,
    children,
    open,
    defaultOpen,
    onOpenChange,
    verb,
    error,
    labels,
    intent = "danger",
    icon,
    hint,
    confirmText,
    onDone,
    className,
    ...rest
  },
  ref,
) {
  const L = useWords<Required<DialogLabels>>("core-dialog", DIALOG_LABELS, labels);
  const [shown, setShown] = useOpen(open, defaultOpen, onOpenChange);
  // the typed confirm: what is typed, emptied as it closes, so a fresh open starts empty
  const [typed, setTyped] = useState("");
  if (!shown && typed) setTyped("");
  const name = confirmText ?? "";
  const asks = name !== "";
  const matches = asks && typedMatches(typed, name);
  const held = asks && !matches && !verb.disabled;
  const phone = usePhone();
  // the opener, kept through the close: the trigger's merged ref is new each render, so React clears it in the very
  // commit that runs finalFocus; a deleted opener stays here, disconnected, for giveBack's fallback
  const from = useRef<Element | null>(null);
  const popup = useRef<HTMLDivElement | null>(null);
  const no = useRef<HTMLButtonElement>(null);
  const busy = !!verb.busy;
  const danger = intent === "danger";
  // until the name is typed the verb is off, saying what to type (a host's own reason, when it holds the verb off, wins)
  const said = held ? { ...verb, disabled: true, reason: fill(L.typeFirst, { name }) } : verb;
  // a destructive verb never runs on a plain Enter
  const { run, onKeyDown, left } = useVerb(said, popup, !danger, onDone);
  const mount = (el: HTMLDivElement | null) => {
    popup.current = el;
    const o = from.current ?? opener();
    carry(o, el);
    origin(o, el);
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };
  return (
    <Alert.Root open={shown} onOpenChange={(o) => (o || !busy) && setShown(o)} onOpenChangeComplete={left}>
      {trigger && (
        <Alert.Trigger
          ref={(el: Element | null) => {
            if (el) from.current = el;
          }}
          render={trigger}
          data-mu-layer-trigger="alert"
        />
      )}
      <Alert.Portal>
        <Alert.Backdrop
          ref={(el: HTMLDivElement | null) => carry(from.current ?? opener(), el)}
          data-mu-system="core"
          data-mu-layer="dialog"
          className="mu-scrim"
        />
        <Alert.Popup
          data-slot="alert-dialog"
          data-mu-layer="dialog"
          {...rest}
          ref={mount}
          onKeyDown={onKeyDown}
          // its field, else Cancel: a plain Enter never confirms by chance
          initialFocus={() => firstStop(popup.current?.querySelector(".mu-modal-form") ?? null, no.current)}
          finalFocus={() => giveBack(from)()}
          data-mu-system="core"
          data-alert={intent}
          className={cn("mu-modal", className)}
        >
          <div className="mu-modal-lead">
            {!phone && (
              <Plate size={32} tone={danger ? "fail" : undefined}>
                {icon ?? <Icon icon={danger ? Trash2 : Check} size={14} />}
              </Plate>
            )}
            <div>
              <Alert.Title className="mu-modal-title">{title}</Alert.Title>
              {description != null && <Alert.Description className="mu-modal-desc">{description}</Alert.Description>}
            </div>
          </div>
          {(children != null || asks) && (
            <Form busy={busy}>
              {children}
              {asks && (
                <Field
                  size={36}
                  label={fill(L.typeToConfirm, { name })}
                  value={typed}
                  onChange={(e) => setTyped(e.currentTarget.value)}
                  valid={matches}
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  data-slot="alert-dialog-confirm"
                  data-first-stop=""
                />
              )}
            </Form>
          )}
          {error != null && (
            <p className="mu-modal-error" role="alert">
              {error}
            </p>
          )}
          <div className="mu-modal-foot">
            {hint != null && !phone && (
              <span className="mu-modal-hint">
                {/* the keycap prints Ctrl off a Mac itself, after hydration, so server and browser agree */}
                <Keycap>⌘</Keycap>
                <Keycap>↵</Keycap> {hint}
              </span>
            )}
            <Alert.Close
              ref={no}
              render={
                <Key intent="raised" size={phone ? 40 : 32} disabled={busy}>
                  {L.cancel}
                </Key>
              }
            />
            {verbOf(said, phone ? 40 : 32, run, danger)}
          </div>
        </Alert.Popup>
      </Alert.Portal>
    </Alert.Root>
  );
});
