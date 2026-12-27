// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core tab menu's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-tab-menu": {
    menu: "{tab}のオプション",
    rename: "{tab}の名前を変更",
  },
} satisfies WordPack;

export default ja;
