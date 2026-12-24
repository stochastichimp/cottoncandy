// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core key's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-key": {
    keep: "继续按住",
    again: "再按一次",
    armed: "确认",
    hold: "按住{s}秒",
  },
} satisfies WordPack;

export default zhHans;
