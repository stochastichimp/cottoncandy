// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core col tally's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-col-tally": {
    total: "合計",
    totalOf: "合計、{tally}",
  },
} satisfies WordPack;

export default ja;
