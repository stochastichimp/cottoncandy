// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core col filter's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-col-filter": {
    filter: "筛选{column}",
    filtered: "筛选{column}，已启用",
    remove: "移除",
    done: "完成",
  },
} satisfies WordPack;

export default zhHans;
