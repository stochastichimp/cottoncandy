// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core tree's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-tree": {
    loading: "読み込み中",
    retry: "再試行",
    empty: "項目はありません",
  },
} satisfies WordPack;

export default ja;
