// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core table tree's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-table-tree": {
    open: "{row}を開く",
    close: "{row}を閉じる",
    level: "レベル{level}",
  },
} satisfies WordPack;

export default ja;
