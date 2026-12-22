// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core dialog's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-dialog": {
    cancel: "取消",
    close: "关闭",
    typeToConfirm: "输入 {name} 以确认",
    typeFirst: "请先输入 {name}",
  },
} satisfies WordPack;

export default zhHans;
