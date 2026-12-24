// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the money amount's words, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key of its English, each {blank} kept. */
const ja = {
  "money-amount": {
    in: "入金{amount}",
    out: "出金{amount}",
    pending: "{amount}、処理中",
    left: "{amount}、集計対象外",
  },
} satisfies WordPack;

export default ja;
