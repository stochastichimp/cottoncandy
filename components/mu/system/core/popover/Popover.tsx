"use client";
// @mu-release 1.0.0

/* ══ Popover ═══════════════════════════════════════════════
   Content that opens from a control and stays while you read or work
   in it (a schedule, a share panel, "context left"): never a list of
   actions, which is a Menu. The float, 320 wide, 16 in (at least its
   corner), 6 from the trigger with its origin on it; a title 14/20 at
   500, a description 13/18 in ink-2, 12 between parts, keys of 28.
   While open its trigger answers with colour (the rim on and a 5%
   fill), never scale. Focus moves in (to what its body marks
   `data-first-stop`, else the first stop); Esc or a press outside closes it
   and focus goes back to the trigger.

   `on="hover"` is the hover preview (a source card, a person): read
   only, it never takes focus. A fine pointer resting on the trigger
   opens it after `delay` (600ms); keyboard focus opens it at once; a
   pointer that leaves keeps it for `hideDelay` (80ms), so a brush out
   and back reads as one hover; a second preview within 300ms of one
   closing opens at once. Touch has no hover: the first tap on a link
   shows the preview and the second follows it; a tap on any other
   trigger shows it and the next tap puts it away.

   `anchor` places it by something other than a trigger: an element, a
   ref, or a rect (a caret's), so a list opened by typing sits under the
   words with no key to open it. `trap={false}` is that list's mode:
   focus stays in the field that owns it (it never moves in, nor back),
   Tab leaves as it always does, and Esc or a press outside closes it.
   The popup is then the list itself (a listbox by default; its title
   is its name, not drawn), and while it is open its field names it
   (aria-controls; a combobox says aria-expanded too). The field keeps
   its keys and points at the active row (aria-activedescendant).
   `showTitle` draws the list's title as its head (a centre of notices),
   with one quiet key at its end (`titleEnd`); the list is named by it.
   Opened from a trigger, focus goes in, to that key, and back to the
   trigger when it closes (Tab is not held); a list opened by typing
   keeps Tab in its field (a count there).

   `notch` draws a notch on the float's edge, on its trigger's (or
   anchor's) centre: a panel opened beside a rail key points at it. A 12
   square turned 45° in the float's own fill, its two outer edges in the
   float's rim and its tip rounded 2, reaching 9 past the edge; the float
   stands 6 further off, so the tip clears what it points at. It arrives
   and leaves with the float. */

import "../tokens.css";
import "../float"; // first, so the panel's own 16 and 320 (in popover.css) come after the float's
import "./popover.css";
import { Popover as Base } from "@base-ui/react/popover";
import { PreviewCard } from "@base-ui/react/preview-card";
import {
  type ComponentPropsWithoutRef,
  forwardRef,
  type ReactElement,
  type ReactNode,
  type RefObject,
  useEffect,
  useId,
  useRef,
} from "react";
import { flushSync } from "react-dom";
import { cn } from "@/lib/utils";
import { carry, clearOf, giveBack, handoff, PLACE, settle, useOpen } from "../float";
import { composing, focusBy, type KeyLike } from "../input";

/** What a popover sits by when no trigger places it: an element, a ref to one, or a rect (`getBoundingClientRect`, with
 * the element it scrolls with as `contextElement`), such as a caret's. */
export type PopoverAnchor =
  | Element
  | RefObject<Element | null>
  | { getBoundingClientRect: () => DOMRect; contextElement?: Element };

export type PopoverProps = Omit<ComponentPropsWithoutRef<"div">, "children" | "title"> & {
  /** What opens it: one element that takes a ref (a Key, a chip, a link). Leave it out with `anchor`. */
  trigger?: ReactElement;
  /** What it sits by, in place of the trigger: an element, a ref, or a rect (a caret's). */
  anchor?: PopoverAnchor;
  /** `false`: focus stays where it is (the field that owns the list); no trap, nothing moves focus in or back, and Esc
   * or a press outside closes it. The popup is then the list, so it needs a name: `title` as words, or your own
   * `aria-label` or `aria-labelledby` (one without says so in the console while you build). */
  trap?: boolean;
  /** What it shows: words, a short form, a few keys. */
  children?: ReactNode;
  /** Its heading, read out as its name. */
  title?: ReactNode;
  /** The list form only: draw the title as the list's head (a centre of notices, not a list opened by typing), its
   * words at the rows' inset; the list is named by it. */
  showTitle?: boolean;
  /** At the end of a drawn title's head: one quiet key ("Mark all read"), where focus goes when its trigger opens it; a
   * list placed by `anchor` (opened by typing) keeps Tab in its field, so its head's end is a count, not a key. */
  titleEnd?: ReactNode;
  /** One line under the title, in ink-2. */
  description?: ReactNode;
  /** Open, when you hold it (with onOpenChange). */
  open?: boolean;
  /** Open on first render, then it opens and closes on its own. */
  defaultOpen?: boolean;
  /** Called with the next open state: the trigger, Escape, a press outside, or the pointer for a preview. */
  onOpenChange?: (open: boolean) => void;
  /** `press` (the default) opens it from a press; `hover`, the read-only preview. */
  on?: "press" | "hover";
  /** Where it opens; it flips when there is no room. */
  side?: "top" | "bottom" | "inline-start" | "inline-end";
  /** How it lines up with the trigger along that side. */
  align?: "start" | "center" | "end";
  /** A preview's wait on a fine pointer before it opens, in ms. */
  delay?: number;
  /** A preview's grace after the pointer leaves, in ms. */
  hideDelay?: number;
  /** A notch on its edge, pointing at the trigger's (or anchor's) centre: a panel beside a rail key. */
  notch?: boolean;
};

// how much further off a notched float stands: its tip reaches 9 past the float's edge, so it stops 3 short of the
// trigger (or of its finger target)
const NOTCH = 6;

// a bundler's build flag (Next.js, Vite and webpack write process.env.NODE_ENV in, as text): the list form's missing
// name is said only while you build
declare const process: { env: { NODE_ENV?: string } };

// Tab and Shift+Tab cycle inside the popover at once, on the key itself (a native trap never lets focus rest outside,
// not even for a frame)
const TABBABLE =
  "a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex='-1'])";
function cycle(
  e: KeyLike & { key: string; shiftKey: boolean; currentTarget: HTMLElement; preventDefault: () => void },
) {
  if (composing(e) || e.key !== "Tab") return;
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>(TABBABLE)].filter((x) => x.getClientRects().length);
  const first = all[0];
  const last = all[all.length - 1];
  if (!first || !last) return;
  const at = document.activeElement;
  if (e.shiftKey ? at === first || !e.currentTarget.contains(at) : at === last) {
    e.preventDefault();
    focusBy(e.shiftKey ? last : first);
  }
}

// the element an anchor names (a rect's, the one it scrolls with): what a popup with no trigger carries the light from,
// and the field a list's popup names itself to
const elementOf = (a?: PopoverAnchor) =>
  a instanceof Element ? a : a && "current" in a ? a.current : a?.contextElement;

// while a preview is open, or within 300ms of one closing, the next one opens at once
const previews = handoff(300);

export const Popover = forwardRef<HTMLDivElement, PopoverProps>(function Popover(
  {
    trigger,
    anchor,
    trap = true,
    children,
    title,
    showTitle,
    titleEnd,
    description,
    open,
    defaultOpen,
    onOpenChange,
    on = "press",
    side = "bottom",
    align = "start",
    delay = 600,
    hideDelay = 80,
    notch,
    className,
    ...rest
  },
  ref,
) {
  // the opener, kept through the close: the trigger's merged ref is new each render, so React clears it in the very
  // commit that runs finalFocus; a row deleted from this popover leaves it here, disconnected, for giveBack
  const from = useRef<Element | null>(null);
  const hold = (el: Element | null) => {
    if (el) from.current = el;
  };
  const [shown, setShown] = useOpen(open, defaultOpen, onOpenChange);
  // this preview, to the hand-off; gone from the page, it is closed
  const me = useRef({}).current;
  useEffect(() => () => previews.closed(me), [me]);
  const flip = (o: boolean) => {
    if (o === shown) return;
    if (o) previews.opened(me);
    else previews.closed(me);
    setShown(o);
  };
  const popup = useRef<HTMLDivElement>(null);
  const mount = (el: HTMLDivElement | null) => {
    popup.current = el;
    carry(from.current ?? elementOf(anchor), el);
    if (typeof ref === "function") ref(el);
    else if (ref) ref.current = el;
  };
  // the notch sits beside the float, not in it (the float scrolls, so it would clip it): it carries the same light,
  // surface and night from the opener as the float does
  const nib = (el: HTMLDivElement | null) => carry(from.current ?? elementOf(anchor), el);
  // a list's id: the popup's own, or one made here, for the field's aria-controls
  const made = useId();
  const id = rest.id ?? made;
  // while a list is open its field names it (aria-controls), and a combobox says it is open; a field that names its
  // list itself is left as it is
  useEffect(() => {
    const field = trap || !shown ? null : elementOf(anchor);
    if (!field || field.hasAttribute("aria-controls")) return;
    const box = field.getAttribute("role") === "combobox";
    field.setAttribute("aria-controls", id);
    if (box) field.setAttribute("aria-expanded", "true");
    return () => {
      field.removeAttribute("aria-controls");
      if (box) field.setAttribute("aria-expanded", "false");
    };
  }, [trap, shown, id, anchor]);
  // Tab in that field: the list goes first, so focus moves on to the field's own next stop, not to the list's edge
  useEffect(() => {
    const field = trap || !shown ? null : elementOf(anchor);
    if (!field) return;
    // at the page, so a list whose rows take Tab has had it by then
    const key = (e: KeyboardEvent) => {
      if (e.key === "Tab" && e.target === field && !e.defaultPrevented) flushSync(() => setShown(false));
    };
    document.addEventListener("keydown", key);
    return () => document.removeEventListener("keydown", key);
  });
  // the list form's name (its title is not drawn): one without reads as nothing to a screen reader, so it is said here
  // while you build (a typed name would break a wrapper that spreads these props)
  const named = typeof title === "string" || !!rest["aria-label"] || !!rest["aria-labelledby"];
  useEffect(() => {
    if (trap || named) return;
    try {
      if (process.env.NODE_ENV !== "production")
        console.warn("Popover: a list (trap={false}) needs a name: title as words, aria-label or aria-labelledby");
    } catch {
      // no bundler wrote the flag in (no process): nothing is said
    }
  }, [trap, named]);
  // a drawn head's list takes the role and the name given; the popup round it takes the rest
  const { role: listRole, "aria-label": listLabel, "aria-labelledby": listBy, id: _own, ...own } = rest;
  // a drawn head's list opened by a press on its trigger (the notices): focus goes in, to its head's key, and back to
  // the trigger when it closes, like every pressed layer; Tab is not held
  const pressed = !trap && !!trigger && !anchor && showTitle;
  const body = (Title: typeof Base.Title | "p", Desc: typeof Base.Description | "p") => (
    <>
      {title != null && <Title className="mu-pop-title">{title}</Title>}
      {description != null && <Desc className="mu-pop-desc">{description}</Desc>}
      {children}
    </>
  );
  if (on === "hover" && trigger) {
    const link = typeof (trigger.props as { href?: unknown }).href === "string";
    return (
      <PreviewCard.Root open={shown} onOpenChange={flip}>
        <PreviewCard.Trigger
          ref={hold}
          render={trigger}
          data-mu-hover=""
          delay={delay}
          closeDelay={hideDelay}
          onPointerEnter={(e) => e.pointerType === "mouse" && previews.quick() && flip(true)}
          onFocus={(e) => e.currentTarget.matches(":focus-visible") && flip(true)}
          onClick={(e) => {
            // a finger has no hover: a link's first tap shows it (the second follows the link); any other trigger's
            // tap shows it and the next puts it away
            if ((e.nativeEvent as PointerEvent).pointerType !== "touch" || (link && shown)) return;
            if (link) e.preventDefault();
            flip(!shown);
          }}
        />
        <PreviewCard.Portal>
          <PreviewCard.Positioner
            {...PLACE}
            sideOffset={PLACE.sideOffset + (notch ? NOTCH : 0)}
            side={side}
            align={align}
            data-mu-system="core"
            className="mu-float-pos"
          >
            <PreviewCard.Popup
              data-slot="popover"
              data-mu-layer="hover-preview"
              data-on="hover"
              {...rest}
              ref={mount}
              data-mu-system="core"
              className={cn("mu-float mu-pop", className)}
            >
              {body("p", "p")}
            </PreviewCard.Popup>
            {notch && <PreviewCard.Arrow ref={nib} data-mu-system="core" className="mu-float-notch" />}
          </PreviewCard.Positioner>
        </PreviewCard.Portal>
      </PreviewCard.Root>
    );
  }
  return (
    <Base.Root
      open={shown}
      onOpenChange={(o) => setShown(o)}
      onOpenChangeComplete={(o) => (trap || pressed) && !o && settle(from.current)}
      modal={trap ? "trap-focus" : false}
    >
      {trigger && <Base.Trigger ref={hold} render={trigger} data-mu-layer-trigger="" />}
      <Base.Portal>
        <Base.Positioner
          {...PLACE}
          anchor={anchor}
          // clear of the trigger's finger target, so an open popover never lies over the targets of its own row
          sideOffset={({ anchor: a }) =>
            clearOf(from.current ?? elementOf(anchor) ?? null, a.height) + (notch ? NOTCH : 0)
          }
          side={side}
          align={align}
          data-mu-system="core"
          className="mu-float-pos"
        >
          {trap ? (
            <Base.Popup
              data-slot="popover"
              data-mu-layer="popover"
              onKeyDown={cycle}
              {...rest}
              ref={mount}
              // the stop its own body names (a chosen row, past the switch over it), else the first one
              initialFocus={() => popup.current?.querySelector<HTMLElement>("[data-first-stop]") ?? true}
              finalFocus={giveBack(from)}
              data-mu-system="core"
              className={cn("mu-float mu-pop", className)}
            >
              {body(Base.Title, Base.Description)}
            </Base.Popup>
          ) : showTitle && title != null ? (
            /* a drawn head: the popup holds the head and the list, and the list (its id, its role) is named by it */
            <Base.Popup
              data-slot="popover"
              data-mu-layer="popover"
              {...own}
              ref={mount}
              initialFocus={pressed ? undefined : false}
              finalFocus={pressed ? giveBack(from) : false}
              data-mu-system="core"
              data-head=""
              className={cn("mu-float mu-pop-list", className)}
            >
              <div className="mu-pop-head">
                <Base.Title id={`${id}-t`} className="mu-pop-title">
                  {title}
                </Base.Title>
                {titleEnd}
              </div>
              <div
                {...{
                  role: listRole ?? "listbox",
                  "aria-label": listLabel,
                  "aria-labelledby": listLabel ? listBy : (listBy ?? `${id}-t`),
                }}
                id={id}
                className="mu-pop-rows"
              >
                {children}
              </div>
            </Base.Popup>
          ) : (
            <Base.Popup
              data-slot="popover"
              data-mu-layer="popover"
              role="listbox"
              aria-label={typeof title === "string" ? title : undefined}
              {...rest}
              id={id}
              ref={mount}
              initialFocus={false}
              finalFocus={false}
              data-mu-system="core"
              className={cn("mu-float mu-pop-list", className)}
            >
              {children}
            </Base.Popup>
          )}
          {notch && <Base.Arrow ref={nib} data-mu-system="core" className="mu-float-notch" />}
        </Base.Positioner>
      </Base.Portal>
    </Base.Root>
  );
});

/** A key inside a popover that closes it (Cancel, Done): one element that takes a ref. Base UI holds Tab inside the
 * popover only while one is there, and it gives a touch screen reader its way out. */
export const PopoverClose = forwardRef<HTMLButtonElement, { children: ReactElement }>(function PopoverClose(
  { children },
  ref,
) {
  return <Base.Close ref={ref} render={children} />;
});
