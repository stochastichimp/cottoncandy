// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the entity row's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "entity-row": {
    unread: "{n}条未读",
    threads: "{name}的聊天",
  },
} satisfies WordPack;

export default zhHans;
