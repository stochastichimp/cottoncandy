// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the settings row's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "settings-row": {
    retry: "重试",
  },
} satisfies WordPack;

export default zhHans;
