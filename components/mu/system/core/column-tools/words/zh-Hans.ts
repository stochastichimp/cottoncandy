// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core column tools's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-column-tools": {
    more: "{column}选项",
    ascending: "升序排序",
    descending: "降序排序",
    unsort: "清除排序",
    pin: "固定到最前",
    unpin: "取消固定",
    hide: "隐藏列",
    columns: "显示列",
    lastShown: "至少保留一列",
    pinned: "已固定",
    showAll: "显示所有列",
  },
} satisfies WordPack;

export default zhHans;
