"use client";
// @mu-release 1.0.0

/* ══ Money amount ══════════════════════════════════════════
   An amount in or out in its own currency, with what was charged under it, pending or left out.

   The amount is a whole number of minor units (pence, cents, yen) and the
   part writes it: the currency's own mark and decimals, in the page's
   language, tabular, so a column lines up on the penny. `sign` says which
   way the money went: a real minus for out, a plus and the ok ink for in,
   and nothing for an amount that has no direction (an invoice, a total).
   A reader hears it in words, since a minus is often left unsaid.

   Pending and left out are quiet, never coloured: neither counts in a
   total, so neither shouts. What was charged in another currency stands
   under the amount in the meta ink. It never converts or adds up. */

import "../core/tokens.css";
import "./money-amount.css";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { formatMoney, formatNumber, moneyDigits } from "../core/format";
import { fill, useWords } from "../core/language";
import { useLocale } from "../core/locale";
import { Unseen } from "../core/unseen";

/** The amount's type step in px: 14 in a row, 24 at the foot of a page, 32 in a card, 40 in a tile, 56 at the head of a
 *  page (44 on a phone). */
export const MONEY_AMOUNT_SIZES = [14, 24, 32, 40, 56] as const;
export type MoneyAmountSize = (typeof MONEY_AMOUNT_SIZES)[number];

/** Its words. A pack gives them as "money-amount" (core-language). */
export const MONEY_AMOUNT_LABELS = {
  /** What a reader hears: `{amount}` without its sign. */
  in: "{amount} in",
  out: "{amount} out",
  pending: "{amount}, pending",
  left: "{amount}, left out of the figures",
};
export type MoneyAmountLabels = Partial<typeof MONEY_AMOUNT_LABELS>;

export type MoneyAmountProps = Omit<ComponentProps<"span">, "children"> & {
  /** In minor units, signed: 1440000 is £14,400.00, -42660 is £426.60 out. */
  amount: number;
  /** ISO 4217: "GBP", "USD", "JPY". */
  currency: string;
  /** Shows which way it went: a minus out, a plus and the ok ink in. Off, the amount stands alone. */
  sign?: boolean;
  /** The minor units (£14,400.00); off, rounded to the whole (£14,400) for a card or a chart. */
  minor?: boolean;
  /** `false`: the figure without its currency (−16,200), for a column whose head or total names it. A reader hears it. */
  mark?: false;
  /** What was charged, when it was another currency: a quieter line under it. */
  original?: { amount: number; currency: string };
  /** A quieter line under it, in the host's words. */
  hint?: ReactNode;
  /** `pending` at the bank, or `left` out of the figures: quiet, and said to a reader. */
  hold?: "pending" | "left";
  size?: MoneyAmountSize;
  labels?: MoneyAmountLabels;
};

/* the figure alone, its decimals the currency's own */
const bare = (amount: number, currency: string, minor: boolean, locale: string) => {
  const digits = moneyDigits(currency);
  const n = minor ? digits : 0;
  return formatNumber(Math.abs(amount) / 10 ** digits, { minimumFractionDigits: n, maximumFractionDigits: n }, locale);
};

export function MoneyAmount({
  amount,
  currency,
  sign,
  minor = true,
  mark: shown,
  original,
  hint,
  hold,
  size = 14,
  labels,
  className,
  ref,
  ...rest
}: MoneyAmountProps) {
  const words = useWords("money-amount", MONEY_AMOUNT_LABELS, labels);
  const locale = useLocale();
  const text = formatMoney(amount, currency, { sign: "none", minor }, locale);
  // an amount under 0 with no sign asked for still keeps its minus: an overdrawn balance is never read as money there
  const way = amount < 0 ? "out" : sign && amount > 0 ? "in" : undefined;
  const mark = way === "out" ? "−" : way === "in" ? "+" : "";
  const under = hint ?? (original && formatMoney(original.amount, original.currency, {}, locale));
  const direction = sign && way ? fill(words[way], { amount: text }) : `${mark}${text}`;
  const said = hold ? fill(words[hold], { amount: direction }) : direction;
  return (
    <span
      data-slot="money-amount"
      {...rest}
      ref={ref}
      data-mu-system
      data-size={size}
      data-in={sign && way === "in" && !hold ? "" : undefined}
      data-hold={hold}
      className={cn("mu-money-amount", className)}
    >
      <span className="mu-money-amount-figure" aria-hidden="true">
        {mark}
        {shown === false ? bare(amount, currency, minor, locale) : text}
      </span>
      <Unseen>{said}</Unseen>
      {under != null && <span className="mu-money-amount-hint">{under}</span>}
    </span>
  );
}
