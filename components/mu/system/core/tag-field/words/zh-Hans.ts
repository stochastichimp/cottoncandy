// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core tag field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-tag-field": {
    repeat: "标签“{tag}”已存在。",
    full: "最多{max}个标签。请先移除一个再添加。",
    needed: "请输入标签，然后按Enter。",
    marked: "再按一次Backspace将移除“{tag}”。",
    remove: "移除“{tag}”",
    removed: "已移除“{tag}”。",
    tags: "标签",
  },
} satisfies WordPack;

export default zhHans;
