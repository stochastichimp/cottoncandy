// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the progress ring's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "mu-progress-ring": {
    ranges: "期間",
    used: "使用済み",
  },
} satisfies WordPack;

export default ja;
