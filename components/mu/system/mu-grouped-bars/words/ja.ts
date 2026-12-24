// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the grouped bars's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "mu-grouped-bars": {
    ranges: "期間",
    empty: "データはまだありません",
    missing: "データなし",
    value: "{name} {v}",
  },
} satisfies WordPack;

export default ja;
