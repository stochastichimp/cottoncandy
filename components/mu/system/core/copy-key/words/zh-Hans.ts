// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core copy key's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-copy-key": {
    copy: "复制",
    copied: "已复制",
    failed: "无法复制",
  },
} satisfies WordPack;

export default zhHans;
