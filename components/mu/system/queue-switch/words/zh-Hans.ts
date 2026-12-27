// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the queue switch's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "queue-switch": {
    label: "发送时间",
    now: "立即发送",
    after: "此步骤后发送",
  },
} satisfies WordPack;

export default zhHans;
