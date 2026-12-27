// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the attachment chip's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "attachment-chip": {
    remove: "移除{name}",
    failed: "未能上传",
  },
} satisfies WordPack;

export default zhHans;
