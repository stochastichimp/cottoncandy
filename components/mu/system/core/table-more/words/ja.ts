// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core table more's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-table-more": {
    more: "さらに{n}件表示",
    shown: "{total}件中{n}件を表示",
  },
} satisfies WordPack;

export default ja;
