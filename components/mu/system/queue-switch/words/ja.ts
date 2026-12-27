// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the queue switch's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "queue-switch": {
    label: "送信するタイミング",
    now: "今すぐ送信",
    after: "このステップの後",
  },
} satisfies WordPack;

export default ja;
