// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core key's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-key": {
    keep: "そのまま押し続ける",
    again: "もう一度押す",
    armed: "確認",
    hold: "{s}秒間長押し",
  },
} satisfies WordPack;

export default ja;
