// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the search field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "search-field": {
    search: "検索",
    clear: "検索をクリア",
    open: "検索",
    close: "検索を閉じる",
  },
} satisfies WordPack;

export default ja;
