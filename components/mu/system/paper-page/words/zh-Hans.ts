// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the paper page's words, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "paper-page": {
    addLine: "添加一行",
    removeLine: "移除{line}",
    line: "第{n}行",
    openLine: "更改{line}",
    moveHint: "要移动，请按住Alt键再按上下方向键。",
  },
  "paper-currency": {
    turned: "{was}变成了{now}",
    line: "没有做任何换算。",
    keep: "保留{currency}",
    right: "单价没错",
    wait: "请先确认单价",
    names: { GBP: "英镑", EUR: "欧元", USD: "美元" },
  },
} satisfies WordPack;

export default zhHans;
