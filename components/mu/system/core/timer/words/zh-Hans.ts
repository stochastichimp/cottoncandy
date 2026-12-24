// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core timer's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-timer": {
    running: "{time}",
    paused: "已暂停，{time}",
    idle: "未运行",
  },
} satisfies WordPack;

export default zhHans;
