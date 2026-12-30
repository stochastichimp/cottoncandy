"use client";
// @mu-release 1.0.0

/* ══ Toast ═════════════════════════════════════════════════
   What just happened, said once, out of the way: "Exported 40 rows",
   "Export failed", "Sable needs you", "Exporting rows". The float's
   paint at 320 wide (the window less 12 a side on a phone), 44 high
   with one line and 64 with two, a pad of 8; a mark in a 28 cell (16
   glyph), the title 14/20 at 500, a second line 13/18 in ink-3 with a
   mono code; one key of 28 at radius 6 (14 - 8, concentric).

   Its tone is the core's: ok shows a mint mark and leaves after 6s, as
   news does. Fail has a cherry edge, Retry and a code you can copy, and
   stays. Ask (needs you) has an amber edge and stays until handled.
   Work shows the running mark and a 2px progress front, and stays while
   busy. A toast's time stops while a pointer rests on the stack, focus
   is in it, a finger is on it or the page is hidden, each on its own,
   and resumes with what was left (never under 1s).

   Six show at once, newest in front, the others peeking 14 below it
   and 5% smaller a step; the rest wait their turn.
   The same failure again replaces the one shown and starts its time
   again. Hover or F6 fans the stack out with 8 between. Desk: the top
   right at 16 (`position`: a corner, or the top or bottom centre).
   Phone: the top, under the status bar, wherever the desk's is, so it
   never covers the composer or the keyboard.

   A toast goes on its key, its × (always shown, so a finger has it too),
   a swipe, or Esc, which yields to any open layer, a
   focused field and an input method. ⌘Z (Ctrl+Z) presses the newest
   Undo, unless a field or the page took the key first. A key whose
   work answers later holds a running toast until it settles, and a
   failure stays to try again; toast.promise does the same for a job.
   A countdown ("Sending in 4") ticks each second over a draining line
   and stays exactly its time. Taking away a focused toast moves focus to the next
   toast, or back where it was. While a modal holds the page the stack
   moves inside it, so it is read and pressed there and never closes
   the modal. A failure is read assertively, once; the rest politely.

   Mount <Toaster /> once; call toast.add({...}) from anywhere. */

import "../tokens.css";
import "../float";
import "../key/Key";
import "../marks/Marks";
import "./toast.css";
import { Toast as Base } from "@base-ui/react/toast";
import {
  type CSSProperties,
  forwardRef,
  type MouseEvent,
  type ReactNode,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { carry } from "../float";
import { focusBy, keyTaken } from "../input";
import { Key, type Tone } from "../key/Key";
import { type SomeOf, useWords } from "../language";
import { useLocale } from "../locale";
import { GLYPH, glyph, Mark, type RunState } from "../marks/Marks";
import { Unseen } from "../unseen";

/** The core's tone words a toast takes: ok, fail, ask (needs you) or work (running); none is news. */
export type ToastTone = Exclude<Tone, "info">;
/** Where the stack sits on a desk: a corner, or the top or bottom centre. A phone's is always the top. */
export type ToastPosition = "top-right" | "top-left" | "top-center" | "bottom-right" | "bottom-left" | "bottom-center";
export type ToastOptions = {
  /** One toast per id: a toast with the id of one shown takes its place in the stack (a running toast's progress)
   * and starts its time again. */
  id?: string;
  /** What happened, in one line. */
  title: string;
  /** One more line, in ink-3. */
  detail?: ReactNode;
  /** A code to quote (E-4012), in mono at the end of the detail; one press selects it all to copy. */
  code?: string;
  /** ok, fail (stays, said assertively), ask (needs you: stays) or work (running: stays); none: news. */
  tone?: ToastTone;
  /** A news toast's own 16 glyph. */
  icon?: ReactNode;
  /** The one key: it closes the toast, then runs. `undo` marks an Undo window: ⌘Z (Ctrl+Z) presses the newest one.
   * `quiet` draws it ghost (Stop). An onClick that answers with a promise holds a running toast (`busyLabel`, else
   * its label) until it settles; refused, a failure (`failed`) stays with the same key to try again. */
  action?: {
    label: string;
    onClick: () => unknown;
    undo?: boolean;
    quiet?: boolean;
    busyLabel?: string;
    failed?: string;
  };
  /** Work: how far, 0 to 1, drawn as the front along its foot. */
  progress?: number;
  /** A window that runs out (a send you can still take back): what it shows each second, over a line that drains;
   * it stays exactly `ms`, never held. The title is what a reader hears, once. */
  countdown?: { ms: number; label: (seconds: number) => string };
  /** How long it stays, in ms; 0 until closed. Ok and news 6000; the rest 0. */
  ms?: number;
  /** Shown, not read out: a screen reader has heard it already, from the key that was refused. */
  silent?: boolean;
};
type Data = ToastOptions & { at: number };
/** What toast.promise shows: the toast while it runs, then the one for its answer (or one made from it). */
export type ToastPromise<T> = {
  loading: ToastOptions;
  success: ToastOptions | ((value: T) => ToastOptions);
  error: ToastOptions | ((reason: unknown) => ToastOptions);
};

// a resumed time never starts under this, so a toast never vanishes the moment a pointer leaves it
const LEAST = 1000;
// each tone's mark: the run state it says
const MARK = { ok: "done", fail: "failed", ask: "asking", work: "running" } as const satisfies Record<
  ToastTone,
  RunState
>;

/** A stack of toasts of its own: `add` (again with an id to change that toast in place) and `close` (no id: all).
 * `toast` is the page's. */
export function createToaster() {
  const m = Base.createToastManager<Data>();
  // what is live and its time (ms: 0 stays), kept here so a region that mounts late (added in a mount effect,
  // before any region listens) or takes over (a sibling screen's) shows it all (one shown already is replaced in
  // place); a toast leaves on its close, whatever closed it (a swipe too)
  const live = new Map<
    string,
    {
      o: Parameters<typeof m.add>[0];
      ms: number;
      left: number;
      fixed?: boolean;
      at?: number;
      t?: ReturnType<typeof setTimeout>;
    }
  >();
  const held = new Set<string>();
  const run = (id: string) => {
    const x = live.get(id);
    // a countdown's time is its window: it never stands still
    if (!x?.ms || (held.size && !x.fixed)) return;
    x.at = Date.now();
    x.t = setTimeout(() => close(id), x.left);
  };
  let n = 0;
  const close = (id?: string) => {
    for (const [k, x] of live)
      if (!id || k === id) {
        clearTimeout(x.t);
        live.delete(k);
      }
    m.close(id);
  };
  const add = (o: ToastOptions) => {
    const failed = o.tone === "fail";
    // ok and news leave on their own; the rest stay until handled; a countdown stays its window
    const ms = o.countdown?.ms ?? o.ms ?? (o.tone && o.tone !== "ok" ? 0 : 6000);
    // the same failure again is one toast
    const id = o.id ?? (failed ? `fail:${o.title}:${o.code ?? ""}` : `mu-toast-${++n}`);
    const t = {
      id,
      title: o.title,
      timeout: 0,
      priority: failed && !o.silent ? "high" : undefined,
      data: { ...o, at: Date.now() },
      onClose: () => live.delete(id),
    } as const;
    clearTimeout(live.get(id)?.t);
    live.set(id, { o: t, ms, left: ms, fixed: !!o.countdown });
    m.add(t);
    run(id);
    return id;
  };
  return {
    add,
    close,
    /** A job in one toast: `loading` (running) while it runs, then `success` (ok) or `error` (fail) in its place.
     * Returns the promise. */
    promise<T>(p: Promise<T>, o: ToastPromise<T>) {
      const id = add({ ...o.loading, tone: "work" });
      p.then(
        (v) => add({ tone: "ok", ...(typeof o.success === "function" ? o.success(v) : o.success), id }),
        (e) => add({ tone: "fail", ...(typeof o.error === "function" ? o.error(e) : o.error), id }),
      );
      return p;
    },
    /** @internal the Toaster's own: Base UI's manager and the reasons its time stands still */
    m,
    /** @internal a region listens (after its provider does): what is live shows in it */
    listen() {
      for (const x of live.values()) m.add(x.o);
    },
    hold(why: string, on: boolean) {
      const was = !held.size;
      if (on) held.add(why);
      else held.delete(why);
      // only the first reason stops the time, and only the last one gone starts it again
      if (was !== !held.size)
        for (const [k, x] of live)
          if (!x.ms || x.fixed) continue;
          else if (was) {
            clearTimeout(x.t);
            x.left -= Date.now() - (x.at as number);
          } else {
            x.left = Math.max(x.left, LEAST);
            run(k);
          }
    },
  };
}
export type Toasts = ReturnType<typeof createToaster>;
/** The page's toasts: toast.add({ title, tone, action }) from anywhere a <Toaster /> is mounted. */
export const toast = createToaster();

/** A refusal that nothing on the page has said: this message, unless a part shows words of its own by then (an alert, a
 *  message, a line with `data-refused`). For an app's `onActionError`. */
export function addUnsaid(o: ToastOptions) {
  setTimeout(() => {
    const own = [...document.querySelectorAll("[role=alert], [data-refused], .mu-toasts [data-tone=fail]")];
    if (!own.some((e) => e.textContent && !e.closest("[inert]") && e.checkVisibility()))
      toast.add({ tone: "fail", silent: true, ...o });
  }, 100);
}

// the regions on each stack, in the order they mounted: the first shows it
const seats = new WeakMap<Toasts, ((on: boolean) => void)[]>();

/** One region per stack: a region that would show `stack` takes a seat, and only the first seated shows it (true);
 *  the next takes over, live toasts and all, when it goes. The screen root and the mu-toaster both sit here, so a
 *  Screen with a mu-toaster inside shows one region. Shown from the first render (a toast raised in a mount effect
 *  shows); a later seat steps back in its effect. `null` takes no seat. */
export function useToastSeat(stack: Toasts | null) {
  const [shows, setShows] = useState(true);
  useEffect(() => {
    if (!stack) return;
    const s = seats.get(stack) ?? [];
    seats.set(stack, s);
    const tell = () => {
      for (const [i, f] of s.entries()) f(!i);
    };
    s.push(setShows);
    tell();
    return () => {
      s.splice(s.indexOf(setShows), 1);
      setShows(false);
      tell();
    };
  }, [stack]);
  return shows;
}

/** The stack's own words: the region's name, the ×'s, and a refused key's failure when its action gives none. */
export type ToastLabels = { region: string; dismiss: string; failed: string };
export const TOAST_LABELS: ToastLabels = {
  region: "Notifications",
  dismiss: "Dismiss",
  failed: "That didn't go through",
};

export type ToasterProps = {
  /** Whose toasts it shows; left out, the page's (`toast`). */
  toaster?: Toasts;
  /** How many show at once (6); the rest wait. */
  limit?: number;
  /** Where the stack sits on a desk (top-right); a phone's is the top. */
  position?: ToastPosition;
  /** The region's name, said when F6 moves focus there. */
  label?: string;
  /** The ×'s name. */
  dismiss?: string;
  /** Its own words (`TOAST_LABELS`); `label` and `dismiss` win over them. */
  labels?: SomeOf<ToastLabels>;
  /** How far the stack stands from the window's edge it sits at, as a CSS length: 16 when left out. An app with a top
   * row of its own passes the row's height and 8 (`calc(var(--mu-shell-top) + var(--mu-space-2))`), so a toast never
   * lies over the row's keys. */
  inset?: string;
};

// what holds Esc before a toast: whoever owns the key (core/input keyTaken: a field, an input method, a layer pressed
// in or open) and a toast itself; ⌘Z only a field, an input method or a handler that took it
const OPEN = ".mu-toast:not([data-ending-style],[data-limited])";
const shown = (e: Element) => e.getClientRects().length;
// what the stack needs beside an open drawer: its 320, 16 either side of it and the drawer's own 8
const BESIDE = 360;

/** The stack, over the page at its corner. Mount it once near the root. */
export const Toaster = forwardRef<HTMLDivElement, ToasterProps>(function Toaster(
  { toaster = toast, limit = 6, position = "top-right", label: labelProp, dismiss: dismissProp, labels, inset },
  ref,
) {
  const L = useWords("core-toast", TOAST_LABELS, labels);
  const locale = useLocale();
  const label = labelProp ?? L.region;
  const dismiss = dismissProp ?? L.dismiss;
  const [host, setHost] = useState<Element | null>(null);
  // how wide the drawer at the page's end is while one is open, and 0 when there is none or no room beside it
  const [drawer, setDrawer] = useState(0);
  const here = useRef<HTMLSpanElement>(null);
  const back = useRef<Element | null>(null);
  const view = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => view.current as HTMLDivElement);
  const { m, hold, close, listen, add } = toaster;
  // after Base UI's provider (a child) has subscribed
  useEffect(listen, [listen]);
  useEffect(() => {
    const hidden = () => hold("hidden", document.hidden);
    const keys = (e: KeyboardEvent) => {
      // Esc takes the newest away, unless an input method, a field or a layer has the key; ⌘Z (Ctrl+Z) presses the
      // newest Undo, unless a field or the page took it first (its own undo)
      if (keyTaken(e, { layers: false })) return;
      if (e.key.toLowerCase() === "z" && (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) {
        const u = view.current?.querySelector<HTMLElement>(`${OPEN}[data-undo] .mu-toast-act`);
        if (u) {
          e.preventDefault();
          u.click();
        }
        return;
      }
      if (e.key !== "Escape" || (e.target as Element).closest?.(".mu-toast") || keyTaken(e)) return;
      const n = view.current?.querySelector<HTMLElement>(OPEN);
      if (n) {
        e.preventDefault();
        close(n.dataset.id);
      }
    };
    // while a modal holds the page (its outside hidden from a reader, presses outside it closing it), the stack
    // moves into the topmost modal's portal, beside its popup: read, reached and pressed there
    // (else the body). Read only here, after mount, so a server render touches no document
    const find = () => {
      const top = document.querySelector("body>[aria-hidden=true],body>[inert]")
        ? [...document.querySelectorAll<HTMLElement>("[role=dialog],[role=alertdialog]")].filter(shown).pop()
        : undefined;
      const wide = top?.matches(".mu-sheet[data-side=end]") ? top.offsetWidth : 0;
      setHost(top?.closest("body>*") ?? document.body);
      setDrawer(wide + BESIDE <= innerWidth ? wide : 0);
    };
    const mo = new MutationObserver(find);
    mo.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ["aria-hidden", "inert"],
    });
    find();
    addEventListener("resize", find);
    document.addEventListener("visibilitychange", hidden);
    addEventListener("keydown", keys);
    return () => {
      mo.disconnect();
      removeEventListener("resize", find);
      document.removeEventListener("visibilitychange", hidden);
      removeEventListener("keydown", keys);
    };
  }, [hold, close]);
  // a key whose work answers later: a running toast until it settles; refused, a failure with the same key stays
  const act = (a: NonNullable<ToastOptions["action"]>, title: string) => {
    const r = a.onClick();
    if (!(r instanceof Promise)) return;
    const id = add({ tone: "work", title: a.busyLabel ?? a.label, detail: title });
    r.then(
      () => close(id),
      () => add({ id, tone: "fail", title: a.failed ?? L.failed, detail: title, action: a }),
    );
  };
  // over a drawer it would hide the drawer's title and keys: it stands at the foot of the page beside it instead
  const beside = drawer > 0 && !position.endsWith("left");
  const place = beside ? "bottom-right" : position;
  const at = {
    ...(inset && !beside ? { "--mu-toast-inset": inset } : {}),
    ...(beside ? { insetInlineEnd: `calc(${drawer}px + var(--mu-space-6))` } : {}),
  } as CSSProperties;
  return (
    <Base.Provider toastManager={m} limit={limit}>
      <span ref={here} hidden />
      {host &&
        createPortal(
          <Base.Viewport
            ref={(el) => {
              view.current = el;
              carry(here.current, el);
            }}
            data-slot="toaster"
            data-mu-system="core"
            // drawn outside the app: its line breaks still follow the app's language (toast.css)
            lang={/^(ja|zh)/.test(locale) ? locale : undefined}
            data-position={place}
            aria-label={label}
            style={at}
            className="mu-float-pos mu-toasts"
            // a pointer resting on the stack or a finger on it (a touch enters on down and leaves on lift)
            onPointerEnter={() => hold("pointer", true)}
            onPointerLeave={() => hold("pointer", false)}
            onFocus={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) back.current = e.relatedTarget;
              hold("focus", true);
            }}
            onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && hold("focus", false)}
          >
            <List close={close} act={act} dismiss={dismiss} back={back} at={place.split("-")} />
          </Base.Viewport>,
          host,
        )}
    </Base.Provider>
  );
});

/* a countdown's words, each second, from when it was raised */
const left = (at: number, ms: number) => Math.max(0, Math.ceil((at + ms - Date.now()) / 1000));
function Countdown({ at, ms, label }: { at: number; ms: number; label: (s: number) => string }) {
  const [s, setS] = useState(() => left(at, ms));
  useEffect(() => {
    const t = setInterval(() => setS(left(at, ms)), 250);
    return () => clearInterval(t);
  }, [at, ms]);
  return <>{label(s)}</>;
}

function List({
  close,
  act,
  dismiss,
  back,
  at: [y, x],
}: {
  close: (id?: string) => void;
  act: (a: NonNullable<ToastOptions["action"]>, title: string) => void;
  dismiss: string;
  back: { current: Element | null };
  at: string[];
}) {
  // a swipe toward its edge or its side takes it away (up too at the foot, for a phone's top)
  const swipe = [y === "top" ? "up" : "down", "up", ...(x === "center" ? ["left", "right"] : [x])] as (
    | "up"
    | "down"
    | "left"
    | "right"
  )[];
  const { toasts } = Base.useToastManager<Data>();
  // a focused toast that goes hands focus to the one behind it (else the one before), or back where it was
  const go = (e: MouseEvent<Element>, id: string) => {
    const from = e.currentTarget.closest(".mu-toast") as Element;
    if (from.contains(document.activeElement)) {
      const all = [...(from.parentElement as Element).children].filter((x) => x === from || x.matches(OPEN));
      const i = all.indexOf(from);
      focusBy((all[i + 1] ?? all[i - 1] ?? back.current) as HTMLElement | null);
    }
    close(id);
  };
  return toasts.map((t) => {
    const d = t.data as Data;
    const a = d.action;
    return (
      <Base.Root
        key={t.id}
        aria-live={d.silent ? "off" : undefined}
        toast={t}
        data-id={t.id}
        data-slot="toast"
        data-tone={d.tone}
        data-undo={a?.undo || undefined}
        {...NEWS}
        swipeDirection={swipe}
        className="mu-toast mu-float"
      >
        <Base.Content className="mu-toast-body">
          {/* no tone and no glyph: no empty cell, so the words take the mark's place */}
          {(d.tone || d.icon) && (
            <span className="mu-toast-mark">{d.tone ? <Mark mark={MARK[d.tone]} /> : d.icon}</span>
          )}
          <div className="mu-toast-words">
            <div className="mu-toast-title">
              {d.countdown ? (
                <>
                  {/* the seconds are for the eye; a reader hears the title once */}
                  <span aria-hidden="true">
                    <Countdown at={d.at} ms={d.countdown.ms} label={d.countdown.label} />
                  </span>
                  <Unseen>{t.title}</Unseen>
                </>
              ) : (
                t.title
              )}
            </div>
            {(d.detail != null || d.code) && (
              <div className="mu-toast-detail">
                {d.detail}
                {d.detail != null && d.code && " · "}
                {d.code && <code data-base-ui-swipe-ignore="">{d.code}</code>}
              </div>
            )}
          </div>
          {a && (
            <Key
              size={28}
              intent={a.quiet ? "ghost" : "raised"}
              className="mu-toast-act"
              aria-keyshortcuts={a.undo ? "Meta+Z Control+Z" : undefined}
              onClick={(e) => {
                go(e, t.id);
                act(a, d.title);
              }}
            >
              {a.label}
            </Key>
          )}
          <Key
            size={28}
            intent="ghost"
            className="mu-toast-x"
            label={dismiss}
            icon={glyph(GLYPH.failed)}
            onClick={(e) => go(e, t.id)}
          />
        </Base.Content>
        {d.countdown ? (
          <span className="mu-toast-bar" data-drain="" aria-hidden>
            <i style={{ animationDuration: `${d.countdown.ms}ms` }} />
          </span>
        ) : (
          d.progress != null && (
            <span className="mu-toast-bar" aria-hidden>
              <i style={{ "--mu-toast-done": d.progress } as CSSProperties} />
            </span>
          )
        )}
      </Base.Root>
    );
  });
}

// a toast is news, not a dialog (Base UI's default). A failure is said once, by Base UI's assertive copy: its own
// toast stays hidden from a reader (out of the polite region) until focus is in it
const NEWS = { role: "status", "aria-modal": undefined } as const;
