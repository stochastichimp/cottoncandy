// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the all caught up figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "all-caught-up-figure": {
    label: "きれいに重ねた既読の通知カード、上にチェックマーク",
    say: {
      stack: "そろえて重ねたカード",
      tick: "チェックマーク",
    },
  },
} satisfies WordPack;

export default ja;
