// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core combobox's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-combobox": {
    more: "再显示{n}个",
    none: "没有与“{q}”匹配的内容",
    clear: "清除",
    cancel: "取消",
    searching: "正在搜索",
    empty: "暂无可选项",
    retry: "重试",
    remove: "移除“{label}”",
  },
} satisfies WordPack;

export default zhHans;
