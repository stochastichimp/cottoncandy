// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core chip row's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-chip-row": {
    more: "还有{count}个",
    fewer: "收起",
    clear: "全部清除",
  },
} satisfies WordPack;

export default zhHans;
