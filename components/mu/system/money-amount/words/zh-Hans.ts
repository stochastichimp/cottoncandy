// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the money amount's words, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "money-amount": {
    in: "收款{amount}",
    out: "付款{amount}",
    pending: "{amount}，处理中",
    left: "{amount}，不计入统计",
  },
} satisfies WordPack;

export default zhHans;
