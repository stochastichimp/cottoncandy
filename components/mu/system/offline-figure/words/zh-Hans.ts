// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the offline figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "offline-figure": {
    label: "信号弧线变成虚线的天线",
    say: {
      antenna: "天线，正在搜索信号",
    },
  },
} satisfies WordPack;

export default zhHans;
