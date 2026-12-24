// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core move history's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-move-history": {
    undone: "元に戻しました。{move}",
    redone: "やり直しました。{move}",
  },
} satisfies WordPack;

export default ja;
