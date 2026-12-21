// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core sheet's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-sheet": {
    close: "关闭",
    back: "返回",
  },
} satisfies WordPack;

export default zhHans;
