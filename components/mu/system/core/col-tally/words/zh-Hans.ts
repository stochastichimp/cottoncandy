// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core col tally's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-col-tally": {
    total: "合计",
    totalOf: "合计，{tally}",
  },
} satisfies WordPack;

export default zhHans;
