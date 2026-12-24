// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the progress ring's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "mu-progress-ring": {
    ranges: "时间范围",
    used: "已使用",
  },
} satisfies WordPack;

export default zhHans;
