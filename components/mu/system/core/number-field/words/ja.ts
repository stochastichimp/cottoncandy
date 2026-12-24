// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core number field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-number-field": {
    fewer: "減らす",
    more: "増やす",
    least: "最小値は{min}です。",
    most: "最大値は{max}です。",
    wentLeast: "最小値は{min}のため、{typed}を{min}にしました。",
    wentMost: "最大値は{max}のため、{typed}を{max}にしました。",
    notNumber: "「{typed}」は数値として読み取れません。",
  },
} satisfies WordPack;

export default ja;
