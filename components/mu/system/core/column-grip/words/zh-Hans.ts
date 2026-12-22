// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core column grip's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-column-grip": {
    grip: "调整{column}列宽",
  },
} satisfies WordPack;

export default zhHans;
