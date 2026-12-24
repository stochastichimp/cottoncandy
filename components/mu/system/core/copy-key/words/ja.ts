// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core copy key's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-copy-key": {
    copy: "コピー",
    copied: "コピーしました",
    failed: "コピーできません",
  },
} satisfies WordPack;

export default ja;
