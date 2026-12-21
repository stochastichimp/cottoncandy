// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core tabs's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-tabs": {
    dot: "待处理",
    moved: "{name}，第{at}个，共{count}个",
  },
} satisfies WordPack;

export default zhHans;
