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
} satisfies WordPack;

export default zhHans;
