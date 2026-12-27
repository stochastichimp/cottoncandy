// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Simplified Chinese for the piece's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const zhHans = {
  "app-frame-block": {
    places: "主导航",
    list: "列表",
    showList: "显示列表",
    panel: "侧边面板",
    resizeList: "调整列表宽度",
    resizePanel: "调整侧边面板宽度",
    empty: "暂无内容",
    failed: "无法加载",
    retry: "重试",
    skip: "跳至主要内容",
    needs: "待处理",
    close: "关闭",
    back: "返回",
    loading: "正在加载{label}",
    loaded: "已加载{label}",
    refused: "操作未成功，未做任何更改。",
  },
} satisfies WordPack;

export default zhHans;
