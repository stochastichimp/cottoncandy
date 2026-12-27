// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the line chart's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "mu-line-chart": {
    ranges: "时间范围",
    empty: "暂无数据",
    missing: "无数据",
    value: "{name} {v}",
    actual: "目前",
    expected: "预计",
    undo: "撤销",
    refused: "操作未完成。未做任何更改。",
  },
} satisfies WordPack;

export default zhHans;
