// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core skip link's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-skip-link": {
    skip: "跳至主要内容",
  },
} satisfies WordPack;

export default zhHans;
