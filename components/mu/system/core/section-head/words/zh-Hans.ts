// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core section head's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-section-head": {
    close: "收起{name}",
    open: "展开{name}",
    count: "{n}项",
    countOne: "{n}项",
  },
} satisfies WordPack;

export default zhHans;
