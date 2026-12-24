// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core slider's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-slider": {
    from: "最低",
    to: "最高",
    between: "–",
  },
} satisfies WordPack;

export default zhHans;
