"use client";
// @mu-release 1.0.0

/* ══ Screen ════════════════════════════════════════════════
   The root a screen, a flow or an app wraps itself in, once: what it
   sets holds for every block inside, so no block sets it again. It
   marks the system's root (data-mu-system, where the core's tokens are
   made), holds the light at calm (or still, never expressive: a page of
   parts is calm together), and sets whose palette it wears (your shadcn
   theme unless told ours) and the density when asked. Asked, it is also where an app's own night
   or day (data-mu-theme) and its "reduce motion" setting (data-mu-motion) reach the core. It paints the canvas and
   its ink, as tall as the room it is given, and draws nothing else. Inside another Screen it paints no canvas (a page
   stands on what its app laid), unless it sets a night, a palette or the still light of its own.

   It is also where a page speaks: the one toast region (the page's
   stack, or one of your own) is mounted here, and its polite voice is
   here (data-mu-announce: every announce() from a block inside reads
   from one region at this root), so a block never mounts its own.
   One region per stack: a Screen inside another that shows the same
   stack mounts none (the outer's shows; one with a stack of its own
   shows that), and of sibling Screens on one stack the first mounted
   shows it, the next taking over, live toasts and all, when it goes.
   The region mounts with the first render, so a toast added in a
   mount effect shows; only its portal waits for the browser.

   Asked (`locale`), it is where the app's locale reaches every figure
   inside: the core's LocaleProvider, mounted here, which every part
   reads through useLocale(). */

import "../tokens.css";
import "./screen.css";
import { type ComponentPropsWithoutRef, createContext, forwardRef, useContext, useMemo } from "react";
import { cn } from "@/lib/utils";
import { LocaleProvider } from "../locale";
import { Toaster, type ToasterProps, type Toasts, toast, useToastSeat } from "../toast/Toast";

// the stacks the Screens above show (false: your app's root shows the page's): a Screen on one of them mounts no region
const Shown = createContext<Toasts[]>([]);

/** The light a page of parts keeps: calm (the install default) or still (a dense page); never expressive. */
export type ScreenLight = "calm" | "still";
/** Whose palette it wears: your shadcn theme (`host`, the default) or the core's own (`ours`). */
export type ScreenSurface = "host" | "ours";
/** How tight its rows sit: comfortable, or compact for a dense page (controls keep the ladder). */
export type ScreenDensity = "comfortable" | "compact";
/** The night or the day for everything inside, whatever the page above says (`data-mu-theme`). */
export type ScreenTheme = "dark" | "light";

export type ScreenProps = ComponentPropsWithoutRef<"div"> & {
  /** The light for everything inside. */
  light?: ScreenLight;
  /** Left out, it wears what the page above it wears (your theme by default); `ours` or `host` sets it for everything inside (`data-mu-surface`). */
  surface?: ScreenSurface;
  /** `compact`: rows tighten (`data-mu-density="compact"`, and the plain `data-density` beside it). */
  density?: ScreenDensity;
  /** Left out, the night or day the page above wears; `dark` or `light` sets it for everything inside, for an app
   * whose own switch is not `.dark` (`data-mu-theme`). Our values only: a theme of yours switches its own roles. */
  theme?: ScreenTheme;
  /** `reduce`: everything inside moves as under reduced motion, for an app's own setting (`data-mu-motion`); `calm`:
   * what a person presses or changes still moves, and nothing moves by itself (core glide). */
  motion?: "reduce" | "calm";
  /** On paper, not on the canvas: a hair off white by day, a step up from the frame by night, its cards one flat paint
   *  on it. A page whose cards are drawn by their hairlines alone. Inside another Screen it lays its own. */
  paper?: boolean;
  /** Whose toasts its one region shows: the page's (`toast`) when left out, a stack of your own (`createToaster()`),
   * or `false` when your app's root already mounts a `<Toaster />`. Inside a Screen showing the same stack it mounts
   * none. */
  toaster?: Toasts | false;
  /** The region's place on a desk and its words: `position`, `limit`, `label`, `dismiss`. */
  toasts?: Omit<ToasterProps, "toaster">;
  /** The app's locale for every figure inside ("de-DE"): the core's LocaleProvider, mounted here. Left out, the one
   *  above it, else the page's (core format). */
  locale?: string;
};

export const Screen = forwardRef<HTMLDivElement, ScreenProps>(function Screen(
  {
    light = "calm",
    surface,
    density = "comfortable",
    theme,
    motion,
    paper,
    toaster,
    toasts,
    locale,
    className,
    children,
    ...rest
  },
  ref,
) {
  const above = useContext(Shown);
  const own = toaster === false ? toast : (toaster ?? toast);
  const stack = toaster === false || above.includes(own) ? null : own;
  const shown = useMemo(() => (above.includes(own) ? above : [...above, own]), [above, own]);
  // one region per stack (the toast's seats, shared with the mu-toaster): shown from the first render, a later
  // sibling on the same stack stepping back in its effect
  const shows = useToastSeat(stack);
  return (
    <div
      data-slot="screen"
      {...rest}
      ref={ref}
      data-mu-system="core"
      data-mu-announce=""
      data-mu-light={light}
      data-mu-surface={surface}
      // the system's own name for it, and the plain one beside it for a host's own rules
      data-mu-density={density === "compact" ? "compact" : undefined}
      data-density={density === "compact" ? "compact" : undefined}
      data-mu-theme={theme}
      data-mu-motion={motion}
      data-mu-paper={paper || undefined}
      className={cn("mu-screen", className)}
    >
      {/* always the provider, so asking for a locale later never remounts what is inside; left out, the one above
          passes through (else each part reads the page's) */}
      <LocaleProvider locale={locale}>
        <Shown.Provider value={shown}>{children}</Shown.Provider>
        {stack && shows && <Toaster {...toasts} toaster={stack} />}
      </LocaleProvider>
    </div>
  );
});
