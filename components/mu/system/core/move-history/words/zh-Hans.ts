// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core move history's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-move-history": {
    undone: "已撤销。{move}",
    redone: "已重做。{move}",
  },
} satisfies WordPack;

export default zhHans;
