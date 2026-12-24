// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the all caught up figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "all-caught-up-figure": {
    label: "叠放整齐的已读通知卡片，上面有一个对勾",
    say: {
      stack: "卡片，叠放整齐",
      tick: "对勾",
    },
  },
} satisfies WordPack;

export default zhHans;
