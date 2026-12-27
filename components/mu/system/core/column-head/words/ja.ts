// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core column head's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-column-head": {
    close: "{column}を閉じる",
    open: "{column}を開く",
    more: "{column}のオプション",
    move: "{column}を移動",
    cap: "{n}/{cap}",
  },
} satisfies WordPack;

export default ja;
