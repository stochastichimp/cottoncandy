"use client";
// @mu-release 1.0.0
/* ══ Paper page: its currency has changed, and its prices haven't ═══════
   £5,040.00 is $5,040.00 once the page is for somebody who pays in dollars: nothing is converted, so somebody has to say
   which is meant before it goes. One slim row at the head of the foot, right over the keys it holds up: the ask's sign,
   what it was and what it is, and its two answers. On a phone the answers go under the words. */

import "../core/tokens.css";
import "./paper-page.css";
import type { MouseEvent, ReactNode } from "react";
import { usePhone } from "../core/float";
import { formatCode, formatMoney } from "../core/format";
import { Icon } from "../core/icon/Icon";
import { TriangleAlert } from "../core/icon/icons";
import { focusBy } from "../core/input";
import { Key } from "../core/key/Key";
import { fill, type SomeOf, useWords } from "../core/language";
import { useLocale } from "../core/locale";

/** A pack gives these as "paper-currency". */
export const PAPER_CURRENCY_LABELS = {
  turned: "{was} is now {now}",
  line: "Nothing was converted.",
  keep: "Keep {currency}",
  right: "Prices are right",
  /** Why the page can't go yet, on the key that sends it. */
  wait: "Check the prices first",
  /** What people call a currency; one that isn't here has the reader's language's own name for it, or its code. */
  names: { GBP: "pounds", EUR: "euros", USD: "dollars" } as Record<string, string>,
};
export type PaperCurrencyLabels = SomeOf<typeof PAPER_CURRENCY_LABELS>;

export type PaperCurrencyAsk = {
  /** The currency its prices were written in, while nobody has said they are right in the new one. Left out: nothing is
   *  asked. */
  was?: string;
  /** The one it has now. */
  now: string;
  /** What the lines that ask come to, in minor units. Left out (they were written in two currencies), no sum is said. */
  total?: number;
  /** The answer: its prices are right (`pricedIn`), or it stays in the one they were written in (`currency`). What to
   *  write on the draft for it: business-data's `answerPrices`. */
  onAnswer: (to: { currency?: string; pricedIn?: string }) => unknown;
  labels?: PaperCurrencyLabels;
};

/** The row for the foot of a sheet, before its keys, and why the key that sends has to wait: neither while there is
 *  nothing to ask. */
export function usePaperCurrency({ was, now, total, onAnswer, labels }: PaperCurrencyAsk): {
  row?: ReactNode;
  wait?: string;
} {
  const L = useWords("paper-currency", PAPER_CURRENCY_LABELS, labels);
  const locale = useLocale();
  const phone = usePhone();
  if (!was) return {};
  const money = (currency: string) => formatMoney(total ?? 0, currency, {}, locale);
  const size = phone ? 40 : 28;
  // the row goes with its answer, and the hands to the key it held up
  const answer = (to: Parameters<typeof onAnswer>[0]) => (e: MouseEvent<HTMLElement>) => {
    const foot = e.currentTarget.closest(".mu-paper-currency")?.parentElement;
    onAnswer(to);
    requestAnimationFrame(() => focusBy(foot?.querySelector<HTMLElement>('.mu-key[data-intent="solid"]')));
  };
  return {
    wait: L.wait,
    row: (
      <div key="currency" className="mu-paper-currency">
        <Icon icon={TriangleAlert} size={16} />
        <p role="alert">
          <b>{total === undefined ? L.wait : fill(L.turned, { was: money(was), now: money(now) })}</b> {L.line}
        </p>
        <span>
          <Key size={size} intent="ghost" onClick={answer({ currency: was })}>
            {fill(L.keep, { currency: L.names[was] ?? formatCode(was, "currency", locale) })}
          </Key>
          <Key size={size} onClick={answer({ pricedIn: now })}>
            {L.right}
          </Key>
        </span>
      </div>
    ),
  };
}
