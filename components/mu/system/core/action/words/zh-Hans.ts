// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core action's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-action": {
    failed: "操作未成功，未做任何更改。",
  },
} satisfies WordPack;

export default zhHans;
