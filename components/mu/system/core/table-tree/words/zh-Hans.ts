// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core table tree's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-table-tree": {
    open: "展开{row}",
    close: "收起{row}",
    level: "第{level}级",
  },
} satisfies WordPack;

export default zhHans;
