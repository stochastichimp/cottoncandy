// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the no results figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "no-results-figure": {
    label: "行が空の検索結果カードと、手前の虫眼鏡",
    say: {
      glass: "探している虫眼鏡",
    },
  },
} satisfies WordPack;

export default ja;
