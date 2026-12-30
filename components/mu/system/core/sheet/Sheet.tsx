"use client";
// @mu-release 1.0.0

/* ══ Sheet ═════════════════════════════════════════════════
   A panel of work that slides over the page (run settings, a row opened
   as a sheet, a phone's list of chats): the modal surface (the float
   with the modal corner and shadow) over the scrim, pushing nothing.
   `side` picks its edge: the end (a desktop's own), the start (a
   drawer, which flips in a right-to-left page) or the bottom (a phone's
   own). On a desktop it is a side
   panel, 420 wide, 8 from the window's top, end and bottom; a header of
   64 (the title 16/22 and a 28 × key), a body 24 in with 16 between
   groups, a footer of 32 keys on a hairline. On a phone, to a finger, it
   is a bottom sheet at 88% of the window: a grabber, a 44 ×, fields at
   44 and its keys in one row at the thumb (the quiet one as wide as its
   words, the solid one the rest), its foot clear of the home indicator. It travels from its edge in --mu-sheet-in (340ms) and goes
   back in --mu-sheet-out (170ms); it closes past about half, or on a
   flick (Base UI). A bottom sheet is as tall as what it holds, up to
   88%; a long one (`half`) opens at half the window and rests there or
   at 88%, laid out at its rest, so its foot is always in sight. Under
   reduced motion it only fades. Focus moves in (the first field, else
   the ×), stays in, and goes back to what opened it (opened from state,
   the last control used outside a layer), or the row after it, or the
   heading. Its head takes keys before the × (`actions`) and a step back
   before the title (`onBack`, which Esc takes first); a new `step`
   slides in. `modal={false}` is a side panel beside the page: no scrim,
   the page stays in use and focus may leave it (a phone keeps it modal). */

import "../tokens.css";
import "./sheet.css";
import { Drawer as Base } from "@base-ui/react/drawer";
import {
  type ComponentPropsWithoutRef,
  type CSSProperties,
  forwardRef,
  type ReactElement,
  type ReactNode,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { cn } from "@/lib/utils";
import { carry, giveBack, opener, useOpen, usePhone } from "../float";
import { Icon } from "../icon/Icon";
import { ChevronLeft, X } from "../icon/icons";
import { focusBy, give } from "../input";
import { Key } from "../key/Key";
import { type SomeOf, useWords } from "../language";

/** Where focus starts in a layer that holds a form: the first field marked wrong; the stop the layer's own body names
 * (`data-first-stop` on it); then the first thing a person can reach in it, when that is something to answer: a field, or
 * a choice, on its picked option. A notice above the form is read, not stood on. Anything else first (a link, a key, a
 * switch, which acts as it is pressed), or nothing to reach, and it is the layer's own (its ×): a record that only reads
 * opens at its top, with nothing under Space. */
export const FIELDS =
  "input:not([type=hidden], [type=checkbox], [type=radio], :disabled), textarea:not(:disabled), select:not(:disabled), [role=combobox]:not([aria-disabled=true])";
const useIso = typeof window === "undefined" ? useEffect : useLayoutEffect;
const REACH = "a[href], button, input, textarea, select, [tabindex], [contenteditable=true]";
const CHOICE = "[role=radio], [role=checkbox], input[type=radio], input[type=checkbox]:not([role=switch])";
const PICKED = "[role=radio][aria-checked=true], input[type=radio]:checked";
export const firstStop = (in_: Element | null, last?: HTMLElement | null) => {
  // the first stop Tab would make in it (a scroller round the fields is no stop before them)
  const first = [...(in_?.querySelectorAll<HTMLElement>(REACH) ?? [])].find(
    (el) =>
      el.tabIndex >= 0 &&
      !el.matches(":disabled, [type=hidden]") &&
      !el.closest("[inert], [data-slot=banner]") &&
      el.getClientRects().length > 0 &&
      !el.querySelector(FIELDS),
  );
  // given: no tip opens on it, so the first Escape shuts the layer
  return give(
    in_?.querySelector<HTMLElement>(`:is(${FIELDS})[aria-invalid=true]`) ??
      in_?.querySelector<HTMLElement>("[data-first-stop]:not(:disabled)") ??
      (first?.matches(FIELDS) ? first : null) ??
      (first?.matches(CHOICE)
        ? (first.closest("[role=radiogroup]")?.querySelector<HTMLElement>(PICKED) ?? first)
        : null) ??
      last ??
      true,
  );
};

// a long bottom sheet's rests: half the window (where it opens), and 88%
const HALF = [0.5, 0.88];

/** The edge a sheet comes from: logical, so `start` is the left in a left-to-right page. */
export type SheetSide = "end" | "start" | "bottom";
/** How wide a side panel is, in px: 420 for a record or a form, 680 for a document read or
 * written in it, 560 only where what it holds needs the room (a table of columns). */
export const SHEET_SIZES = [420, 560, 680] as const;
export type SheetSize = (typeof SHEET_SIZES)[number];

/** Its own words: the ×'s name and the back key's. */
export type SheetLabels = { close: string; back: string };
export const SHEET_LABELS: SheetLabels = { close: "Close", back: "Back" };

export type SheetProps = Omit<ComponentPropsWithoutRef<"div">, "title" | "children"> & {
  /** What opens it: one element that takes a ref (a Key). Leave it out to open it from state. */
  trigger?: ReactElement;
  /** Its heading, read out as its name. */
  title: ReactNode;
  /** One line under the title, in ink-2. */
  description?: ReactNode;
  /** The body: fields, switches, groups. */
  children?: ReactNode;
  /** The keys at its foot, the quiet one first (Cancel, Save): 32 on a hairline; on a phone (give them 40) one row, the
   * solid one taking what the others leave. */
  footer?: ReactNode;
  /** Open, when you hold it (with onOpenChange). */
  open?: boolean;
  /** Open on first render, then it opens and closes on its own. */
  defaultOpen?: boolean;
  /** Called with the next open state: the trigger, the ×, Escape, a press on the scrim or a swipe. */
  onOpenChange?: (open: boolean) => void;
  /** Called once it has finished opening or closing (its motion done). */
  onOpenChangeComplete?: (open: boolean) => void;
  /** While true, Escape, the scrim and a swipe leave it open (a save in flight). */
  held?: boolean;
  /** The edge it comes from: `end` (a desktop's), `start` (a drawer; the left in a left-to-right page, the right in a
   * right-to-left one) or `bottom` (a phone's, as tall as what it holds up to 88%). Left out, the end, or the bottom on
   * a phone. */
  side?: SheetSide;
  /** A bottom sheet with a long list or record: it opens at half the window and rests there or at 88% (a drag moves
   * it), laid out at its rest, so its foot stays in sight. */
  half?: boolean;
  /** Its width as a side panel: 420 (the default: a record, a form), 680 for a document, whose head, body and foot
   * stand 40 in, or 560 for a table that needs the room. A phone's bottom sheet is the window's width whatever it says. */
  size?: SheetSize;
  /** `light`: the page behind stays readable, under a faint shade with no blur (a record opened from a list). */
  scrim?: "light";
  /** `false`: a side panel beside the page (a record by its list): no scrim, the page stays in use, a press on it
   * leaves the sheet open and Tab goes on to it. A bottom sheet (a phone's) stays modal. */
  modal?: boolean;
  /** It lies on a page of paper (its Screen's `paper`): its keys flat, its glyphs a fine line, its fields white, the keys
   * of its head glyphs alone. */
  paper?: boolean;
  /** What the record is, as a 36 tile before its title and the line under it. */
  mark?: ReactNode;
  /** Keys in the head before the × (28 quiet keys: a pager, Edit). */
  actions?: ReactNode;
  /** A step after the first: a back key before the title, and Escape steps back before it closes. */
  onBack?: () => void;
  /** The step on show, in a flow of steps: a change slides the next step's body in (a number counts forward). */
  step?: string | number;
  /** Its words: the ×'s name and the back key's. */
  labels?: SomeOf<SheetLabels>;
};

export const Sheet = forwardRef<HTMLDivElement, SheetProps>(function Sheet(
  {
    trigger,
    title,
    description,
    children,
    footer,
    open,
    defaultOpen,
    onOpenChange,
    onOpenChangeComplete,
    held,
    side,
    half,
    size: width,
    scrim,
    modal = true,
    paper,
    mark,
    actions,
    onBack,
    step,
    labels,
    className,
    style,
    ...rest
  },
  ref,
) {
  const L = useWords("core-sheet", SHEET_LABELS, labels);
  const [shown, setShown] = useOpen(open, defaultOpen, onOpenChange);
  // on its way out it keeps the face it had while it was open: what closed it often changes its keys too
  const now = { title, description, children, footer, mark, actions, step, onBack };
  const last = useRef(now);
  useIso(() => {
    if (shown) last.current = now;
  });
  const face = shown ? now : last.current;
  const phone = usePhone();
  const at = side ?? (phone ? "bottom" : "end");
  // a side panel beside the page; a bottom sheet holds the page
  const free = !modal && at !== "bottom";
  const rests = half && at === "bottom";
  // which way a new step slides: back (a lower number) from the start, else from the end
  const [steps, setSteps] = useState({ at: step, back: false });
  if (face.step !== steps.at)
    setSteps({
      at: face.step,
      back: typeof face.step === "number" && typeof steps.at === "number" && face.step < steps.at,
    });
  // the opener, kept through the close: the trigger's merged ref is new each render, so React clears it in the very
  // commit that runs finalFocus; a deleted opener stays here, disconnected, for giveBack's fallback
  const from = useRef<Element | null>(null);
  // where it sits in the page when the opener is gone (a portal leaves it): the opener's parent, or, with no trigger, a
  // <template> where the sheet is drawn (inert, valid in a table or a list, and never a trigger's sibling)
  const near = useRef<Element | null>(null);
  const here = useRef<HTMLTemplateElement>(null);
  const seen = useRef<Element | null>(null);
  const body = useRef<HTMLDivElement>(null);
  const x = useRef<HTMLButtonElement>(null);
  // a swipe and a translate are physical: the start is the left in a left-to-right page, the end in a right-to-left one,
  // read once per opening as the popup mounts, where the opener sits (else where the sheet sits), so the sheet never
  // flips while open, and the popup takes that direction with it
  const [rtl, setRtl] = useState(false);
  const source = () =>
    [from.current, opener(), near.current, here.current].find((e) => e?.isConnected) ?? document.body;
  // a new step takes the place of the one focus was in: focus moves into it, as it did when the sheet opened; in a float
  // over it focus stays, and comes back as that float shuts
  useEffect(() => {
    const to =
      steps.at !== undefined &&
      !document.activeElement?.closest("[data-mu-layer]") &&
      firstStop(body.current, x.current);
    if (to && to !== true) focusBy(to);
  }, [steps.at]);
  const mount = (el: HTMLDivElement | null) => {
    const o = source();
    carry(o, el);
    if (el && el !== seen.current) {
      seen.current = el;
      setRtl(getComputedStyle(o).direction === "rtl");
    }
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };
  const left = at === (rtl ? "end" : "start");
  const size = phone ? 40 : 28;
  return (
    <Base.Root
      open={shown}
      onOpenChange={(o, d) => {
        if (!o && held) return;
        // a later step: Escape steps back first
        if (!o && onBack && d.reason === "escape-key") return onBack();
        setShown(o);
      }}
      onOpenChangeComplete={onOpenChangeComplete}
      modal={!free}
      disablePointerDismissal={free || undefined}
      swipeDirection={at === "bottom" ? "down" : left ? "left" : "right"}
      snapPoints={rests ? HALF : undefined}
      defaultSnapPoint={rests ? HALF[0] : undefined}
    >
      {trigger ? (
        <Base.Trigger
          ref={(el: Element | null) => {
            if (el) {
              from.current = el;
              near.current = el.parentElement;
            }
          }}
          render={trigger}
          data-mu-layer-trigger="sheet"
        />
      ) : (
        <template ref={here} />
      )}
      <Base.VirtualKeyboardProvider>
        <Base.Portal>
          {/* the scrim is drawn in the portal too: it carries the opener's night or day and its motion */}
          {!free && (
            <Base.Backdrop
              ref={(el: HTMLDivElement | null) => carry(source(), el)}
              data-mu-system="core"
              data-mu-layer="sheet"
              data-scrim={scrim}
              className="mu-scrim"
            />
          )}
          <Base.Viewport data-mu-system="core" data-free={free || undefined} className="mu-sheet-port">
            <Base.Popup
              data-slot="sheet"
              data-mu-layer="sheet"
              dir={rtl ? "rtl" : undefined}
              {...rest}
              ref={mount}
              // with no × to land on (a dialog held open), the foot's first key
              initialFocus={() => {
                const sheet = x.current?.closest<HTMLElement>(".mu-sheet");
                const foot = sheet?.querySelector<HTMLElement>(".mu-sheet-foot .mu-key");
                // a phone, where the × is out of sight and there is no foot: with a switch in it the sheet itself takes
                // focus, since the first thing Tab finds would be the switch
                const none = body.current?.querySelector("[role=switch]") ? sheet : null;
                return firstStop(body.current, x.current?.offsetWidth ? x.current : (foot ?? none));
              }}
              finalFocus={giveBack(from)}
              data-mu-system="core"
              data-side={at}
              data-half={rests || undefined}
              data-paper={paper || undefined}
              data-size={width === 420 ? undefined : width}
              style={{ "--mu-sheet-x": left ? -1 : 1, ...style } as CSSProperties}
              className={cn("mu-sheet", className)}
            >
              {at === "bottom" && <div className="mu-sheet-grab" aria-hidden="true" />}
              <div className="mu-sheet-head" data-mark={face.mark != null || undefined}>
                {face.onBack && (
                  <Key
                    intent="ghost"
                    size={size}
                    icon={<Icon icon={ChevronLeft} size={phone ? 20 : 14} />}
                    label={L.back}
                    onClick={face.onBack}
                    className="mu-sheet-back"
                  />
                )}
                {/* the description sits directly under the title, never a group's gap away in the body */}
                {face.mark}
                <div className="mu-sheet-words">
                  <Base.Title className="mu-sheet-title">{face.title}</Base.Title>
                  {face.description != null && (
                    <Base.Description className="mu-sheet-desc">{face.description}</Base.Description>
                  )}
                </div>
                {face.actions != null && <div className="mu-sheet-actions">{face.actions}</div>}
                <Base.Close
                  ref={x}
                  render={
                    <Key
                      intent={face.mark && !paper ? undefined : "ghost"}
                      size={size}
                      icon={<Icon icon={X} size={phone ? 20 : 14} />}
                      label={L.close}
                    />
                  }
                />
              </div>
              <Base.Content ref={body} className="mu-sheet-body">
                {face.step === undefined ? (
                  face.children
                ) : (
                  <div key={String(face.step)} data-back={steps.back || undefined} className="mu-sheet-step">
                    {face.children}
                  </div>
                )}
              </Base.Content>
              {face.footer != null && (
                <div data-slot="sheet-foot" className="mu-sheet-foot">
                  {face.footer}
                </div>
              )}
            </Base.Popup>
          </Base.Viewport>
        </Base.Portal>
      </Base.VirtualKeyboardProvider>
    </Base.Root>
  );
});
