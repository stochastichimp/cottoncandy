// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core disclosure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-disclosure": {
    done: "完了",
    running: "実行中",
    asking: "対応が必要",
    failed: "失敗",
  },
} satisfies WordPack;

export default ja;
