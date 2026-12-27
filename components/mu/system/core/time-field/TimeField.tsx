"use client";
// @mu-release 1.0.0

/* ══ Time field ════════════════════════════════════════════
   A time of day in the core field's well, typed or picked, written in
   the person's own clock: 12-hour with the locale's own marks where the
   locale tells the time so ("9:30 PM"), 24-hour where it does not
   ("21:30"). Typing is loose: "930p", "9.30 pm", "2130" and "21:30" all
   read as the same time, full-width figures too, and while the words
   read as a time the line under the field says what Enter takes.
   Enter or leaving takes it and writes it out; words that are no time,
   or a time outside `min` and `max` or one `off` turns down, stay as
   typed and the line says what is wrong. Escape puts the words back.
   The clock key at the well's end (and the down arrow in the field)
   opens the day's times every `every` minutes in the same clock: under
   the field at a desk, where focus stays in the field, the arrows move
   through the times and Enter picks one; a sheet from the bottom on a
   phone. An off time is in the list, faded, with its reason. With a
   time in it the well also holds a clear key, but not a required one. With a `name` it sends
   "HH:MM" on the 24-hour clock, whatever the locale draws. It takes the
   core field's frame: label, hint, error, required, read-only, off with
   a reason. */

import "../tokens.css";
import "../field/Field"; // first, so the two keys' gap (time-field.css) comes after the field's own rules
import "../popover/Popover"; // and the list's width after the float's
import "./time-field.css";
import {
  type FocusEvent,
  forwardRef,
  type KeyboardEvent,
  type PointerEvent,
  useEffect,
  useId,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { minutesOf, parseTime, type Time, timeOf } from "../dates";
import { Field, type FieldProps } from "../field/Field";
import { useOpen, usePhone, useValue } from "../float";
import { clockWords, formatTime } from "../format";
import { Icon } from "../icon/Icon";
import { Check, Clock, X } from "../icon/icons";
import { composing, focusBy, useLetGo } from "../input";
import { Key } from "../key/Key";
import { fill, useWords } from "../language";
import { List, ListItem } from "../list/List";
import { useLocale } from "../locale";
import { Popover } from "../popover/Popover";
import { Row } from "../row/Row";
import { Sheet } from "../sheet/Sheet";

export type TimeFieldLabels = {
  /** The clock key's name. */
  pick?: string;
  /** The clear key's name. */
  clear?: string;
  /** The list's name, and the phone sheet's title when the field's label is not plain words. */
  times?: string;
  /** Under the field while the typed words read as a time ({time}). */
  takes?: string;
  /** What is wrong with words that are no time, or a time outside the limits ({min}, {max}). */
  wrong?: string;
};

const WORDS: Required<TimeFieldLabels> = {
  pick: "Pick a time",
  clear: "Clear",
  times: "Times",
  takes: "Enter takes {time}.",
  wrong: "Use a time from {min} to {max}.",
};

export type TimeFieldProps = Omit<
  FieldProps,
  | "value"
  | "defaultValue"
  | "onChange"
  | "onCommit"
  | "onRevert"
  | "type"
  | "start"
  | "end"
  | "valid"
  | "count"
  | "validate"
> & {
  /** The time, "HH:MM" on the 24-hour clock, when you hold it (with onValueChange); null is empty. */
  value?: Time | null;
  /** The time it starts with, then it keeps its own. */
  defaultValue?: Time | null;
  /** A time taken (Enter, leaving, a pick from the list) or cleared. */
  onValueChange?: (time: Time | null) => void;
  /** The minutes between the list's times. */
  every?: number;
  /** The earliest and the latest time it takes, "HH:MM". */
  min?: Time;
  max?: Time;
  /** Why a time can't be taken ("The room is booked."), or nothing: it stays in the list, off, with the reason. */
  off?: (time: Time) => string | undefined;
  /** The list open, when you hold it (with onOpenChange). */
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Its words. */
  labels?: TimeFieldLabels;
  /** The locale whose clock it writes and reads in; left out, the app's. */
  locale?: string;
};

const CLOCK = { hour: "numeric", minute: "2-digit", hour12: true } as const;
const at2000 = (time: Time) => new Date(2000, 0, 1, +time.slice(0, 2), +time.slice(3, 5));
const TICK = <Icon icon={Check} size={16} />;

export const TimeField = forwardRef<HTMLInputElement, TimeFieldProps>(function TimeField(
  {
    value,
    defaultValue = null,
    onValueChange,
    every = 15,
    min,
    max,
    off,
    open,
    defaultOpen,
    onOpenChange,
    labels,
    locale,
    name,
    label,
    hint,
    error,
    className,
    onKeyDown,
    onBlur,
    ...rest
  },
  ref,
) {
  const L = useWords("core-time-field", WORDS, labels);
  const at = useLocale(locale);
  const phone = usePhone();
  const id = useId();
  const own = useRef<HTMLInputElement>(null);
  useImperativeHandle(ref, () => own.current as HTMLInputElement);
  const [now, set] = useValue<Time | null>(value, defaultValue, onValueChange);
  const [shown, setShown] = useOpen(open, defaultOpen, onOpenChange);
  // the words while they are typed; null while the field shows its time in the locale's clock
  const [draft, setDraft] = useState<string | null>(null);
  const [bad, setBad] = useState("");
  // words that are no time keep the form from sending the old one
  useEffect(() => own.current?.setCustomValidity(bad), [bad]);
  // the row the arrows are on, and whether an arrow put it there since the last word was typed
  const [on, setOn] = useState(0);
  const moved = useRef(false);
  // the list hangs from the well (the field and its keys), and wears what the field wears
  const [anchor] = useState(() => ({
    getBoundingClientRect: () =>
      (own.current?.closest(".mu-fbox") ?? own.current ?? document.body).getBoundingClientRect(),
    get contextElement() {
      return own.current ?? undefined;
    },
  }));

  const locked = !!rest.disabled || !!rest.readOnly;
  // the locale's clock: a time written in it, and the marks its 12-hour clock says (lowercase), read from what it
  // writes; a narrow space before a mark is written as a plain one, so the words read back as they were written
  const clock = useMemo(() => {
    const plain = (words: string) => words.replace(/[  ]/g, " ");
    const write = (time: Time) => plain(clockWords(time, at));
    const mark = (time: Time) =>
      plain(formatTime(at2000(time), CLOCK, at))
        .replace(/[\p{N}\s:.]/gu, "")
        .toLowerCase();
    return { write, am: mark("09:00"), pm: mark("21:00") };
  }, [at]);
  const write = clock.write;
  // typed words as a time: full-width figures as plain ones; the locale's marks after the figures or before them
  // ("午後9:30"), their first letters where those differ ("930p"), and "am"/"pm" in any locale
  const read = (text: string): Time | null => {
    let t = text.normalize("NFKC").trim().toLowerCase();
    const { am, pm } = clock;
    for (const m of [am, pm]) if (m && t.startsWith(m)) t = `${t.slice(m.length).trim()} ${m}`;
    const short = am && pm && am[0] !== pm[0] ? { am: am[0] as string, pm: pm[0] as string } : null;
    for (const marks of [am && pm ? { am, pm } : null, { am: "am", pm: "pm" }, short, { am: "a", pm: "p" }]) {
      const time = marks && parseTime(t, marks);
      if (time) return time;
    }
    return null;
  };
  const first = min ?? "00:00";
  const last = max ?? "23:59";
  const wrong = fill(L.wrong, { min: write(first), max: write(last) });
  // why a time is turned down: outside the limits, or the host's own reason
  const refusal = (time: Time) => (time < first || time > last ? wrong : (off?.(time) ?? ""));
  // the day's times on the list's grid, from midnight, inside the limits
  const times = useMemo(() => {
    const step = Math.max(1, Math.round(every));
    const out: Time[] = [];
    for (let m = Math.ceil(minutesOf(first) / step) * step; m <= minutesOf(last); m += step) out.push(timeOf(m));
    return out;
  }, [every, first, last]);
  // the row nearest a time: the first at or after it, else the last
  const near = (time: Time) => {
    const i = times.findIndex((t) => t >= time);
    return i < 0 ? times.length - 1 : i;
  };
  const typed = draft == null ? null : read(draft);

  const show = (o: boolean) => {
    if (o === shown || (o && (locked || !times.length))) return;
    if (o) {
      // open on the time it holds or reads; with none, on the time it is now
      const d = new Date();
      setOn(near(typed ?? now ?? timeOf(d.getHours() * 60 + d.getMinutes())));
      moved.current = false;
    }
    setShown(o);
  };
  const keep = (time: Time | null) => {
    setDraft(null);
    setBad("");
    sent(time ?? "");
    if (time !== now) set(time);
  };
  // a time set from outside, or the form reset, is what the field shows: the words and why they were refused go
  const sent = useLetGo(own, now ?? "", (reset) => {
    if (reset && value === undefined) return keep(defaultValue);
    setDraft(null);
    setBad("");
  });
  // the words taken: nothing is empty; a time that is fine is kept; anything else stays as typed and says why
  const take = () => {
    if (draft == null) return true;
    if (!draft.trim()) {
      keep(null);
      return true;
    }
    const time = read(draft);
    const why = time ? refusal(time) : wrong;
    if (!time || why) {
      setBad(why);
      return false;
    }
    keep(time);
    return true;
  };
  const pick = (time: Time) => {
    if (refusal(time)) return;
    keep(time);
    setShown(false);
  };
  const keys = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e);
    if (e.defaultPrevented || composing(e) || locked || e.ctrlKey || e.metaKey) return;
    const by = ({ ArrowDown: 1, ArrowUp: -1 } as Record<string, number>)[e.key];
    if (by) {
      e.preventDefault();
      if (!shown) return show(true);
      if (phone) return;
      moved.current = true;
      setOn((i) => Math.max(0, Math.min(times.length - 1, i + by)));
    } else if (e.key === "Escape" && shown) {
      // Escape shuts the list first; the words stay
      e.preventDefault();
      e.stopPropagation();
      setShown(false);
    } else if (e.key === "Enter" && shown && !phone && (moved.current || draft == null)) {
      // an arrow chose a row: Enter takes it (never sends the form), not the words typed before it
      e.preventDefault();
      const time = times[on];
      if (time) pick(time);
    } else if (e.key === "Enter" && shown) setShown(false);
  };
  // the row the arrows are on stays in view
  useEffect(() => {
    if (shown && !phone) document.getElementById(`${id}-${on}`)?.scrollIntoView({ block: "nearest" });
  }, [shown, phone, on, id]);
  // a phone's sheet opens on that row, in view and in focus (once the sheet has taken the focus itself): the list
  // starts where the time is, and the first Escape shuts the sheet
  const rows = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!shown || !phone) return;
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() =>
        focusBy(rows.current?.querySelectorAll<HTMLElement>("[data-rove]")[on], { preventScroll: false }),
      );
    });
    return () => cancelAnimationFrame(frame);
  }, [shown, phone, on]);

  // one line under the field: what is wrong, else what Enter takes, else the hint; kept while empty under a label
  const said = error || bad;
  const line =
    typed && draft != null && !refusal(typed) && write(typed) !== draft.trim()
      ? fill(L.takes, { time: write(typed) })
      : hint;
  // the clock key: a pointer's way in (the keyboard's is the down arrow in the field), so it is no Tab stop and takes
  // no focus; pressed while the list is open it shuts it, never shuts and opens it again
  const was = useRef(false);
  const end = (
    <>
      {now != null && draft == null && !locked && !rest.required && (
        <Key
          size={24}
          intent="ghost"
          tabIndex={-1}
          icon={<X />}
          label={L.clear}
          className="mu-time-field-key"
          onPointerDown={(e: PointerEvent<HTMLButtonElement>) => e.preventDefault()}
          onClick={() => {
            keep(null);
            if (!phone) focusBy(own.current);
          }}
        />
      )}
      {!rest.readOnly && (
        <Key
          size={24}
          intent="ghost"
          tabIndex={-1}
          icon={<Clock />}
          label={L.pick}
          className="mu-time-field-key"
          disabled={!!rest.disabled}
          onPointerDown={(e: PointerEvent<HTMLButtonElement>) => {
            e.preventDefault();
            was.current = shown;
          }}
          onClick={() => {
            show(!was.current);
            was.current = false;
            if (!phone) focusBy(own.current);
          }}
        />
      )}
    </>
  );
  const title = typeof label === "string" ? label : L.times;
  return (
    <>
      <Field
        autoComplete="off"
        inputMode="text"
        {...rest}
        ref={own}
        data-mu-system="core"
        label={label}
        // read-only: plain words in a field, with no list to open and none promised
        {...(rest.readOnly
          ? {}
          : ({
              role: "combobox",
              "aria-haspopup": "listbox",
              "aria-expanded": shown,
              "aria-autocomplete": "none",
            } as const))}
        aria-controls={shown ? `${id}-list` : undefined}
        aria-activedescendant={shown && !phone ? `${id}-${on}` : undefined}
        aria-invalid={said ? true : rest["aria-invalid"]}
        className={cn("mu-time-field", className)}
        hint={said ? undefined : line}
        error={said || (label != null && line == null && !locked ? "" : undefined)}
        value={draft ?? (now ? write(now) : "")}
        onChange={(e) => {
          const text = e.target.value;
          setDraft(text);
          setBad("");
          moved.current = false;
          const time = read(text);
          if (time) setOn(near(time));
        }}
        onKeyDown={keys}
        onBlur={(e: FocusEvent<HTMLInputElement>) => {
          onBlur?.(e);
          take();
        }}
        onCommit={() => {
          if (!shown || phone || !(moved.current || draft == null)) take();
        }}
        onRevert={
          draft != null && !shown
            ? () => {
                setDraft(null);
                setBad("");
              }
            : undefined
        }
        end={end}
      />
      {name != null && !rest.disabled && <input type="hidden" name={name} value={now ?? ""} />}
      {phone ? (
        <Sheet side="bottom" half title={title} open={shown} onOpenChange={show}>
          <List ref={rows} label={L.times} className="mu-time-field-list">
            {times.map((time) => (
              <ListItem
                key={time}
                size={36}
                current={time === now}
                disabled={!!refusal(time)}
                reason={refusal(time) || undefined}
                end={time === now ? TICK : undefined}
                onClick={() => pick(time)}
              >
                {write(time)}
              </ListItem>
            ))}
          </List>
        </Sheet>
      ) : (
        <Popover
          anchor={anchor}
          trap={false}
          id={`${id}-list`}
          aria-label={L.times}
          className="mu-time-field-list"
          open={shown}
          onOpenChange={show}
        >
          {times.map((time, i) => {
            const why = refusal(time);
            return (
              <Row
                key={time}
                id={`${id}-${i}`}
                role="option"
                selected={i === on}
                disabled={!!why}
                description={why || undefined}
                trail={time === now ? TICK : undefined}
                // a press on a row never takes the focus from the field
                onPointerDown={(e) => e.preventDefault()}
                onClick={() => pick(time)}
              >
                {write(time)}
              </Row>
            );
          })}
        </Popover>
      )}
    </>
  );
});
