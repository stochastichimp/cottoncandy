// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the title field, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key, each {blank} kept. */
const zhHans = {
  "title-field": {
    name: "标题",
    placeholder: "无标题",
    kept: "已重命名为“{name}”",
    failed: "无法保存。",
    retry: "重试",
    undo: "撤销",
    empty: "标题不能为空，已恢复原来的标题。",
  },
} satisfies WordPack;

export default zhHans;
