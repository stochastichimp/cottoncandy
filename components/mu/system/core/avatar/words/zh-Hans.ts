// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core avatar's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-avatar": {
    done: "已完成",
    asking: "待你处理",
    waiting: "等待中",
    failed: "失败",
    running: "工作中",
    unread: "{n}条未读",
    away: "暂时离开",
  },
  "core-avatar-stack": {
    more: "另外{n}人",
    comma: "、",
    and: "和",
    online: "{name}（在线）",
    joined: "{name}已加入",
    left: "{name}已离开",
    show: "另外{n}人：查看是谁",
    others: "和另外{n}人",
    othersOne: "和另外{n}人",
  },
} satisfies WordPack;

export default zhHans;
