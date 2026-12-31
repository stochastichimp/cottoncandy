// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core avatar's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-avatar": {
    done: "完了",
    asking: "対応が必要",
    waiting: "待機中",
    failed: "失敗",
    running: "作業中",
    unread: "未読{n}件",
    away: "離席中",
  },
  "core-avatar-stack": {
    more: "ほか{n}人",
    comma: "、",
    and: "、",
    online: "{name}（オンライン）",
    joined: "{name}さんが参加しました",
    left: "{name}さんが退出しました",
    show: "ほか{n}人：全員を表示",
    others: "、ほか{n}人",
    othersOne: "、ほか{n}人",
  },
} satisfies WordPack;

export default ja;
