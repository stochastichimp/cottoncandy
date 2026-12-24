// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the link card, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key, each {blank} kept. */
const zhHans = {
  "link-card": {
    menu: "更改“{title}”的显示方式",
    address: "网址",
    line: "行内标题",
    row: "单行",
    card: "带图片的卡片",
    looking: "正在查看链接内容",
    locked: "仅限共享对象查看",
    failed: "无法获取链接内容。",
    retry: "重试",
    kept: "未能保存，已恢复原来的显示方式。",
  },
} satisfies WordPack;

export default zhHans;
