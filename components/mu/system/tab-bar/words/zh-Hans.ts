// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the tab bar's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "tab-bar": {
    nav: "分区",
    dot: "有新内容",
  },
} satisfies WordPack;

export default zhHans;
