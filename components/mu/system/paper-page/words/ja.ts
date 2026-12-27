// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the paper page's words, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key of its English, each {blank} kept. */
const ja = {
  "paper-page": {
    addLine: "明細を追加",
    removeLine: "{line}を取り除く",
    line: "{n}行目",
    openLine: "{line}を変更",
    moveHint: "移動するには、Altキーを押しながら上下の矢印キーを押します。",
  },
  "paper-currency": {
    turned: "{was}が{now}になりました",
    line: "換算はしていません。",
    keep: "{currency}のままにする",
    right: "この単価でよい",
    wait: "先に単価を確認してください",
    names: { GBP: "英ポンド", EUR: "ユーロ", USD: "米ドル" },
  },
} satisfies WordPack;

export default ja;
