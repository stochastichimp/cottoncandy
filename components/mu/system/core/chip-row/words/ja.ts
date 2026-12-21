// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core chip row's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-chip-row": {
    more: "ほか{count}件",
    fewer: "表示を減らす",
    clear: "すべてクリア",
  },
} satisfies WordPack;

export default ja;
