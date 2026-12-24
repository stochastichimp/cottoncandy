// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core bot's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-bot": {
    done: "完了",
    asking: "対応が必要",
    running: "作業中",
    failed: "失敗",
    listening: "聞き取り中",
    thinking: "考え中",
    speaking: "応答中",
    unread: "未読{n}件",
  },
} satisfies WordPack;

export default ja;
