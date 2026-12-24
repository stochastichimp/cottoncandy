// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core progress's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-progress": {
    left: "剩余{n}",
    full: "已满",
    over: "超出{n}",
    unlimited: "不限",
  },
} satisfies WordPack;

export default zhHans;
