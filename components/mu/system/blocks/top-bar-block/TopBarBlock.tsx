"use client";
// @mu-release 1.0.0

/* ══ Top bar ══════════════════════════════════════════════
   The app's top row, 48 across the window on the frame (the core's
   --mu-shell-top): a lead over the rail and the list (the window's keys,
   then what the host puts there: back, forward, the list's toggle), then
   the page's part: the open chats (agent mode, the host's chat tabs) or
   the page's title and count (page mode), the run's state, the page's
   tab row (`tabs`), and the host's keys at the end.

   Calm, one look. Its arrangement is
   the host's: the block holds the geometry, not the order of the keys
   (`nav`, the page's part, `run`, `tabs`, `end` are slots), so a host never
   fights it. The lead is the rail and the list's width at a desk (the
   list's as the app frame writes it, --mu-shell-sidebar, so it follows a
   resized list; the rail's alone between a phone and a desk), its start 16 in, 4 between
   its keys; the page's part starts 8 past it, 8 between its parts, 12
   from the end. The window's keys (`windowKeys`, a desktop app's) are
   three 12 dots in an ink 22% wash, 8 apart, 16 before the next key:
   device chrome, never a meaning colour. The tab row gives way first:
   it shrinks and scrolls sideways under the scroll area's fade at its
   end, and stands 16 clear of the keys (a panel tab's gap, so a key
   never reads as one more tab), so the two never touch. A model picked mid-run says
   "From the next turn" in a sky chip at the start of the keys
   (`nextTurn`). With `scrolled` a hairline stands under it, once the
   page has moved under it, never at rest.
   On a phone (`form="phone"`) it is the phone's bar on the card: back
   (36, its 20 glyph), the agent's 28 face, its name (14/20 at 500) over
   where it stands (12/16 ink-3; amber words when it waits on you, cherry
   when it stopped), then the host's 36 keys; a hairline under it. A
   title is 500, as every heading in a block.
   A region moves only its own bones, in one core skeleton that stays
   mounted (it holds its bones their least time and says when the row
   has landed): `loading` stands a 24 face and a 96 line in the page's
   part (28 and 120 on a phone) and a 220 key in the end's place. System
   words never cut; the agent's name and a
   status line may, with the whole words kept in their accessible name.

   Parts: core-key, core-icon, core-chip, core-skeleton, core-scroll-area. */

import "../../core/tokens.css";
import "./top-bar-block.css";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { useAction } from "../../core/action";
import { Chip } from "../../core/chip/Chip";
import { Icon } from "../../core/icon/Icon";
import { ChevronLeft } from "../../core/icon/icons";
import { Key } from "../../core/key/Key";
import { useWords } from "../../core/language";
import { ScrollArea } from "../../core/scroll-area/ScrollArea";
import { Bone, Skeleton } from "../../core/skeleton/Skeleton";
import type { Region } from "../../core/states";

/** Where the row is: the six words every block shares (core/states.ts Region); only `loading` draws (its bones). */
export type TopBarBlockRegion = Region;

/** What a phone's bar shows: the agent and where it stands. */
export type TopBarPhone = {
  /** The agent's 28 face (core avatar or bot). */
  face?: ReactNode;
  /** The agent's name (user data: it may cut, whole in its name). */
  name: string;
  /** Where it stands, one line under the name ("Working · 0:43"). */
  line?: string;
  /** The line's tone: `ask` (waits on you) amber, `fail` (stopped) cherry; left out, ink-3. */
  tone?: "ask" | "fail";
  /** Back to the list; left out, no back key. */
  onBack?: () => unknown;
};

/** Its words: the back key's name, the next-turn chip's, a refused back's, and its wait (its name while it loads,
 *  and what is said once it has). */
export type TopBarBlockLabels = { back?: string; next?: string; refused?: string; loading?: string; loaded?: string };

/** Its English, and the language pack's keys for "top-bar-block". */
export const TOP_BAR_BLOCK_LABELS: Required<TopBarBlockLabels> = {
  back: "Back to the list",
  next: "From the next turn",
  refused: "That didn't work. Nothing changed.",
  loading: "Loading the top bar",
  loaded: "The top bar loaded",
};

export type TopBarBlockProps = Omit<ComponentProps<"header">, "children" | "title"> & {
  /** Where the row is; `done` by default. `loading` stands the bones. */
  region?: TopBarBlockRegion;
  /** The frame's form (the app frame's `top` slot tells it): a desk's row, between (no list), or a phone's bar. */
  form?: "desk" | "tablet" | "phone";
  /** A desktop app's three window keys at the lead's start (device chrome, neutral). */
  windowKeys?: boolean;
  /** Over the rail and the list, after the window keys: the host's keys (back, forward, the list's toggle). */
  nav?: ReactNode;
  /** Agent mode: the open chats (the host's chat tabs). */
  children?: ReactNode;
  /** Page mode: the page's title, as its heading, in place of the chats. */
  title?: string;
  /** Page mode: a count beside the title ("12"). */
  count?: ReactNode;
  /** The title's heading level (1). */
  level?: 1 | 2 | 3;
  /** The run's state, after the chats (a core status badge). */
  run?: ReactNode;
  /** The page's tab row (core tabs), before the keys at a desk: it scrolls sideways where the row runs out of room,
   *  16 clear of the keys. */
  tabs?: ReactNode;
  /** A model picked mid-run: the sky "From the next turn" chip at the start of the keys. */
  nextTurn?: boolean;
  /** The keys at the end, in the host's order (the picker, search, pinned, the panel key). */
  end?: ReactNode;
  /** The page has moved under it: a hairline stands under the row. */
  scrolled?: boolean;
  /** A phone's bar: the agent and where it stands. */
  phone?: TopBarPhone;
  labels?: TopBarBlockLabels;
  /** A refused back (a throw or a refused promise) is handed back here; never rethrown. */
  onActionError?: (error: unknown) => unknown;
};

/** The top row; on a phone, the phone's bar. */
export function TopBarBlock({
  region = "done",
  form = "desk",
  windowKeys,
  nav,
  children,
  title,
  count,
  level = 1,
  run,
  tabs,
  nextTurn,
  end,
  scrolled,
  phone,
  labels,
  onActionError,
  className,
  ref,
  ...rest
}: TopBarBlockProps) {
  const words = useWords("top-bar-block", TOP_BAR_BLOCK_LABELS, labels);
  const back = useAction(phone?.onBack, { onError: onActionError, words: { failed: words.refused } });
  const loading = region === "loading";
  // one core skeleton stays mounted round the row's words, so a load keeps its least time and is said when it lands
  const wait = (shape: ReactNode, content: ReactNode) => (
    <Skeleton
      className="mu-top-bar-block-wait"
      ready={!loading}
      label={words.loading}
      labels={{ loading: words.loading, loaded: words.loaded }}
      shape={shape}
    >
      {loading ? null : content}
    </Skeleton>
  );
  const own = {
    "data-mu-system": "",
    "data-region": region,
    "data-form": form,
    "data-scrolled": scrolled || undefined,
    className: cn("mu-top-bar-block", className),
  };
  if (form === "phone") {
    return (
      <header data-slot="top-bar-block" {...rest} ref={ref} {...own}>
        {phone?.onBack && (
          <Key
            intent="ghost"
            size={36}
            icon={<Icon icon={ChevronLeft} size={20} />}
            label={words.back}
            onClick={() => back.run()}
          />
        )}
        {wait(
          <span className="mu-top-bar-block-bones">
            <Bone kind="circle" width={28} height={28} />
            <Bone kind="line" width={120} />
          </span>,
          phone && (
            <span className="mu-top-bar-block-who">
              {phone.face}
              <span className="mu-top-bar-block-words">
                <span className="mu-top-bar-block-name" dir="auto">
                  {phone.name}
                </span>
                {phone.line && (
                  <span className="mu-top-bar-block-line" data-tone={phone.tone} dir="auto">
                    {phone.line}
                  </span>
                )}
              </span>
            </span>
          ),
        )}
        <span className="mu-top-bar-block-end">{end}</span>
      </header>
    );
  }
  const Heading = `h${level}` as "h1" | "h2" | "h3";
  return (
    <header data-slot="top-bar-block" {...rest} ref={ref} {...own}>
      {(windowKeys || nav != null) && (
        <div className="mu-top-bar-block-lead">
          {windowKeys && (
            <span className="mu-top-bar-block-window" aria-hidden>
              <i />
              <i />
              <i />
            </span>
          )}
          {nav}
        </div>
      )}
      <div className="mu-top-bar-block-main">
        {wait(
          <div className="mu-top-bar-block-row">
            <span className="mu-top-bar-block-bones">
              <Bone kind="circle" width={24} height={24} />
              <Bone kind="line" width={96} />
            </span>
            <span className="mu-top-bar-block-end">
              <Bone kind="key" width={220} height={28} />
            </span>
          </div>,
          <div className="mu-top-bar-block-row">
            {title != null ? (
              <Heading className="mu-top-bar-block-title">
                <span dir="auto">{title}</span>
                {count != null && <span className="mu-top-bar-block-count">{count}</span>}
              </Heading>
            ) : (
              children
            )}
            {run != null && <span className="mu-top-bar-block-status">{run}</span>}
            {tabs != null && tabs !== false && (
              <ScrollArea orientation="horizontal" className="mu-top-bar-block-tabs">
                {tabs}
              </ScrollArea>
            )}
            <span className="mu-top-bar-block-end">
              {nextTurn && <Chip tone="info">{words.next}</Chip>}
              {end}
            </span>
          </div>,
        )}
      </div>
    </header>
  );
}
