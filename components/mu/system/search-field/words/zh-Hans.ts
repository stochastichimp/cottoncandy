// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the search field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "search-field": {
    search: "搜索",
    clear: "清除搜索",
    open: "搜索",
    close: "关闭搜索",
  },
} satisfies WordPack;

export default zhHans;
