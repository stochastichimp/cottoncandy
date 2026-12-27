// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core column head's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-column-head": {
    close: "收起{column}",
    open: "展开{column}",
    more: "{column}选项",
    move: "移动{column}",
    cap: "{n}/{cap}",
  },
} satisfies WordPack;

export default zhHans;
