// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the contents list, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key, each {blank} kept. */
const zhHans = {
  "contents-list": {
    name: "本页内容",
    left: "还剩{time}",
    short: "不到1分钟",
    shortLeft: "还剩不到1分钟",
    done: "已全部读完",
    read: "已读",
    spot: "第{n}项，共{total}项",
  },
} satisfies WordPack;

export default zhHans;
