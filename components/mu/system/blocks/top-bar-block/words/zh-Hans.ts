// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Simplified Chinese for the piece's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const zhHans = {
  "top-bar-block": {
    back: "返回列表",
    next: "从下一轮开始",
    refused: "操作未成功，未做任何更改。",
    loading: "正在加载顶栏",
    loaded: "已加载顶栏",
  },
} satisfies WordPack;

export default zhHans;
