// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the breadcrumb's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  breadcrumb: {
    trail: "パンくずリスト",
    back: "{label}に戻る",
    more: "途中のページを表示",
    inside: "{label}内のページ",
  },
} satisfies WordPack;

export default ja;
