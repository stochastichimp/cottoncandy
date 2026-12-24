// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Simplified Chinese for the piece's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const zhHans = {
  "nav-rail-block": {
    places: "主导航",
    needs: "待处理",
    new: "新建",
    refused: "操作未成功，未做任何更改。",
    loading: "正在加载用量",
    loaded: "已加载用量",
    open: "打开侧边栏",
    fold: "收起侧边栏",
  },
} satisfies WordPack;

export default zhHans;
