"use client";
// @mu-release 1.0.0

/* ══ Link card ═════════════════════════════════════════════
   A pasted link as what it is: its title in the line, a row, or a card with its picture.

   The one idea: one element in four dresses. The address, the title in running words, a row between two hairlines and a
   card with its picture are the same link and the same menu key, laid out four ways by the sheet, so a person's focus and
   place in the text survive every change, and the whole of it may stand inside a paragraph.

   It never asks the web for anything: what it shows is given to it. Until something is, or when nothing comes, the
   address stands there and works as a link. Where a page is, is read off the address itself and never off what was given,
   so a title can't pretend to be somewhere else.

   Built on the core: Link, Menu, Key, Icon, one action's rules. */

import "../core/tokens.css";
import "./link-card.css";
import { type ComponentProps, type ReactNode, useImperativeHandle, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { reasonOf, useAction } from "../core/action";
import { Icon } from "../core/icon/Icon";
import { Ellipsis, Globe, Lock } from "../core/icon/icons";
import { focusBy } from "../core/input";
import { Key } from "../core/key/Key";
import { fill, type SomeOf, useWords } from "../core/language";
import { LINK_LABELS, Link } from "../core/link/Link";
import { Menu, MenuRadioGroup, MenuRadioItem } from "../core/menu/Menu";
import { Unseen } from "../core/unseen";

/** How a link stands: its plain address, its title in the running words, a row, or a card with its picture. */
export const LINK_FORMS = ["address", "line", "row", "card"] as const;
export type LinkForm = (typeof LINK_FORMS)[number];

export type LinkCardLabels = {
  /** The menu key's name: {title} is the link's. */
  menu: string;
  address: string;
  line: string;
  row: string;
  card: string;
  /** While what it is is being found out. */
  looking: string;
  /** A page that is there, for others. */
  locked: string;
  /** Nothing came back. */
  failed: string;
  retry: string;
  /** A new form the host refused: it stands as it did. */
  kept: string;
};
export const LINK_CARD_LABELS: LinkCardLabels = {
  menu: "Show {title} another way",
  address: "The address",
  line: "Its title, in the line",
  row: "A row",
  card: "A card with its picture",
  looking: "Finding out what this is",
  locked: "Only people it is shared with can see this",
  failed: "Couldn't find out what this is.",
  retry: "Try again",
  kept: "That wasn't saved, so it looks as it did.",
};

export type LinkCardProps = Omit<ComponentProps<"span">, "children" | "title"> & {
  /** The address, whole. */
  href: string;
  /** What the page calls itself. Left out, the address stands in its place. */
  title?: string;
  /** One quiet line beside where it is: what it is, who changed it and when. */
  about?: string;
  /** The site's or the app's own mark, drawn to fill its box; a globe until there is one. */
  mark?: ReactNode;
  /** The page's picture, for the card. */
  picture?: string;
  /** `running` while your server finds out what it is, `failed` when nothing came back. */
  state?: "running" | "failed";
  /** The page is there, and not shared with this person. */
  locked?: boolean;
  /** How it stands, when you hold it. */
  form?: LinkForm;
  /** How it stands at first, when it holds its own. */
  defaultForm?: LinkForm;
  /** A person chose another form. A promise is waited for; a refusal puts the old form back and says so. With neither
   *  this nor `defaultForm` there is no menu. */
  onFormChange?: (form: LinkForm) => unknown;
  /** Asks again after `failed`: return the promise of the new answer. */
  onRetry?: () => unknown;
  /** A refusal of either, after it has been said; never rethrown. */
  onActionError?: (error: unknown) => unknown;
  /** Its words. */
  labels?: SomeOf<LinkCardLabels>;
};

/** Where an address leads, as a person says it: "figma.com". An address inside your own app has none. */
const siteOf = (href: string) => {
  try {
    return new URL(href).host.replace(/^www\./, "");
  } catch {
    return "";
  }
};
/** The address without what nobody reads: no scheme, no www, no last slash, its letters as they were typed. */
const plain = (href: string) => {
  const bare = href.replace(/^(https?:\/\/)(www\.)?|^mailto:/, "").replace(/\/$/, "");
  try {
    return decodeURI(bare);
  } catch {
    return bare;
  }
};

/** A link, shown as what it is. */
export function LinkCard({
  href,
  title,
  about,
  mark,
  picture,
  state,
  locked,
  form,
  defaultForm,
  onFormChange,
  onRetry,
  onActionError,
  labels,
  className,
  ref,
  ...rest
}: LinkCardProps) {
  const L = useWords("link-card", LINK_CARD_LABELS, labels);
  // where it leads is said beside it, so it wears no arrow; that it opens a new tab is still said to a reader
  const { newTab } = useWords("core-link", LINK_LABELS);
  const root = useRef<HTMLSpanElement>(null);
  useImperativeHandle(ref, () => root.current as HTMLSpanElement, []);

  const [own, setOwn] = useState<LinkForm>(defaultForm ?? "row");
  // the one just picked stands at once, and goes back if the host refuses it
  const [picked, setPicked] = useState<LinkForm>();
  const [why, setWhy] = useState("");
  const change = useAction(onFormChange, {
    root,
    words: { failed: L.kept },
    onError: (e) => {
      setWhy(reasonOf(e) || L.kept);
      onActionError?.(e);
    },
  });
  const ask = useAction(onRetry, { root, words: { failed: L.failed }, onError: onActionError });
  const looks = picked ?? form ?? own;
  const pick = async (next: LinkForm) => {
    setWhy("");
    if (next === looks || change.busy) return;
    setPicked(next);
    if (!onFormChange || (await change.run(next))) setOwn(next);
    setPicked(undefined);
  };

  const now = ask.busy ? "running" : state;
  const site = siteOf(href);
  const bare = looks === "address" || !!now || !title;
  const known = bare ? plain(href) : title;
  // what the host refused takes the quiet line's place, so nothing moves to say it
  const under = now || locked || why ? "" : [bare ? "" : site, about].filter(Boolean).join(" · ");
  const shown = looks === "card" && !now && !locked && picture;
  // a picture that never came leaves no hole
  const [lost, setLost] = useState("");

  return (
    <span
      data-slot="link-card"
      {...rest}
      ref={root}
      data-mu-system
      data-form={looks}
      data-bare={bare || undefined}
      data-state={now}
      data-locked={locked || undefined}
      aria-busy={now === "running" || undefined}
      className={cn("mu-link-card", className)}
    >
      {shown && lost !== picture && (
        <span className="mu-link-card-picture">
          <img src={picture} alt="" loading="lazy" decoding="async" onError={() => setLost(picture)} />
        </span>
      )}
      {looks !== "address" && (
        <span className="mu-link-card-mark" aria-hidden="true">
          {locked ? <Icon icon={Lock} size={16} /> : (!bare && mark) || <Icon icon={Globe} size={16} />}
        </span>
      )}
      <span className="mu-link-card-words">
        <Link
          href={href}
          {...(site && { target: "_blank", rel: "noopener noreferrer" })}
          variant={looks === "address" ? "inline" : "quiet"}
          className="mu-link-card-link"
        >
          <span dir="auto" className="mu-link-card-title">
            {known}
          </span>
          {site && <Unseen className="mu-link-card-said">{` (${newTab})`}</Unseen>}
        </Link>
        {(now === "running" || locked) && looks !== "address" && (
          <span className="mu-link-card-under">{now === "running" ? L.looking : L.locked}</span>
        )}
        {under && looks !== "address" && looks !== "line" && <span className="mu-link-card-under">{under}</span>}
        {(why || (now === "failed" && looks !== "address")) && (
          <span className="mu-link-card-under" data-tone="fail">
            {why || L.failed}
            {!why && onRetry && (
              <span>
                <Key
                  size={24}
                  intent="ghost"
                  className="mu-link-card-retry"
                  onClick={() => {
                    // the key goes while it looks: the link it stood by takes the focus
                    focusBy(root.current?.querySelector<HTMLElement>("a"));
                    ask.run();
                  }}
                >
                  {L.retry}
                </Key>
              </span>
            )}
          </span>
        )}
      </span>
      {(onFormChange || defaultForm) && (
        <Menu
          align="end"
          trigger={
            <Key
              size={24}
              intent="ghost"
              className="mu-link-card-key"
              icon={<Icon icon={Ellipsis} size={14} />}
              label={fill(L.menu, { title: known })}
            />
          }
        >
          <MenuRadioGroup value={looks} onValueChange={(v) => pick(v as LinkForm)}>
            {LINK_FORMS.map((f) => (
              <MenuRadioItem key={f} value={f} closeOnClick>
                {L[f]}
              </MenuRadioItem>
            ))}
          </MenuRadioGroup>
        </Menu>
      )}
    </span>
  );
}
