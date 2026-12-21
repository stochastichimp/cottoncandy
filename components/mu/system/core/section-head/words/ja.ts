// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core section head's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-section-head": {
    close: "{name}を閉じる",
    open: "{name}を開く",
    count: "{n}件",
    countOne: "{n}件",
  },
} satisfies WordPack;

export default ja;
