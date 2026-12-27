// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the attachment chip's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "attachment-chip": {
    remove: "{name}を取り除く",
    failed: "アップロードできませんでした",
  },
} satisfies WordPack;

export default ja;
