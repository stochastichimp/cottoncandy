// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core toast's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-toast": {
    region: "通知",
    dismiss: "关闭",
    failed: "操作失败",
  },
} satisfies WordPack;

export default zhHans;
