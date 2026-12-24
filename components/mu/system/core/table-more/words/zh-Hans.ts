// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core table more's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-table-more": {
    more: "再显示{n}个",
    shown: "显示{n}个，共{total}个",
  },
} satisfies WordPack;

export default zhHans;
