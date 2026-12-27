// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the empty view's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "empty-view": {
    failed: "うまくいきませんでした。何も変更されていません。",
    missed: "開けませんでした",
    missedHint: "接続を確認して、もう一度お試しください。",
    again: "再試行",
  },
} satisfies WordPack;

export default ja;
