// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the upload done figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "upload-done-figure": {
    label: "手前にチェックマークが付いた雲",
    say: {
      cloud: "雲、ファイルはアップロード済み",
    },
  },
} satisfies WordPack;

export default ja;
