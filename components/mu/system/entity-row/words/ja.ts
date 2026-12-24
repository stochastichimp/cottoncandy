// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the entity row's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "entity-row": {
    unread: "未読{n}件",
    threads: "{name}のチャット",
  },
} satisfies WordPack;

export default ja;
