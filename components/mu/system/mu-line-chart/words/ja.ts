// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the line chart's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "mu-line-chart": {
    ranges: "期間",
    empty: "データはまだありません",
    missing: "データなし",
    value: "{name} {v}",
    actual: "現時点",
    expected: "見込み",
    undo: "元に戻す",
    refused: "完了できませんでした。何も変更されていません。",
  },
} satisfies WordPack;

export default ja;
