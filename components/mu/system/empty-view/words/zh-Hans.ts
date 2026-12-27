// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the empty view's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "empty-view": {
    failed: "操作未成功，未做任何更改。",
    missed: "无法打开",
    missedHint: "请检查网络连接，然后重试。",
    again: "重试",
  },
} satisfies WordPack;

export default zhHans;
