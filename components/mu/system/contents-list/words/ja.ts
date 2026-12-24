// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the contents list, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key, each {blank} kept. */
const ja = {
  "contents-list": {
    name: "このページの内容",
    left: "残り{time}",
    short: "1分未満",
    shortLeft: "残り1分未満",
    done: "最後まで読みました",
    read: "既読",
    spot: "{total}件中{n}件目",
  },
} satisfies WordPack;

export default ja;
