// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the offline figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "offline-figure": {
    label: "電波の弧が点線になったアンテナ",
    say: {
      antenna: "電波を探すアンテナ",
    },
  },
} satisfies WordPack;

export default ja;
