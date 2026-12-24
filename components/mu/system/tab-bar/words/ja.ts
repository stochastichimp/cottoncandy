// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the tab bar's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "tab-bar": {
    nav: "セクション",
    dot: "新着",
  },
} satisfies WordPack;

export default ja;
