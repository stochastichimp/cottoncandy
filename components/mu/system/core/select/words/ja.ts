// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core select's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-select": {
    loading: "読み込み中",
  },
} satisfies WordPack;

export default ja;
