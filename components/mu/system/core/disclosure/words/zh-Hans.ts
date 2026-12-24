// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core disclosure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-disclosure": {
    done: "已完成",
    running: "运行中",
    asking: "待你处理",
    failed: "失败",
  },
} satisfies WordPack;

export default zhHans;
