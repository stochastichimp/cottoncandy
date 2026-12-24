// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core time field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-time-field": {
    pick: "选择时间",
    clear: "清除",
    times: "时间",
    takes: "按Enter键设为{time}。",
    wrong: "请输入{min}至{max}之间的时间。",
  },
} satisfies WordPack;

export default zhHans;
