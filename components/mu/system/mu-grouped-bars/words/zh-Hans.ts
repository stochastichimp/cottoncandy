// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the grouped bars's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "mu-grouped-bars": {
    ranges: "时间范围",
    empty: "暂无数据",
    missing: "无数据",
    value: "{name} {v}",
  },
} satisfies WordPack;

export default zhHans;
