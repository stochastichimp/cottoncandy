// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core secret field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-secret-field": {
    paste: "粘贴",
    show: "显示密钥",
    hide: "隐藏密钥",
    copy: "复制密钥",
    saved: "已保存。粘贴新密钥即可替换。",
    savedShown: "已保存。密钥会一直显示，直到你将其隐藏。",
    fetching: "正在获取密钥",
    failed: "无法获取密钥，请重试。",
    unreadable: "已保存的密钥无法再次显示。",
  },
} satisfies WordPack;

export default zhHans;
