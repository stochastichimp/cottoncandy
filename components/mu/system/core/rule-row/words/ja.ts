// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core rule row's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-rule-row": {
    rule: "ルール",
    field: "項目",
    op: "条件",
    value: "値",
    ops: {
      has: "を含む",
      hasNot: "を含まない",
      is: "に等しい",
      isNot: "に等しくない",
      starts: "で始まる",
      ends: "で終わる",
      empty: "空",
      filled: "空でない",
      under: "より小さい",
      over: "より大きい",
      atMost: "以下",
      atLeast: "以上",
      inRange: "の間",
      on: "と同じ日",
      before: "より前",
      after: "より後",
      inLast: "過去",
      inNext: "今後",
      anyOf: "いずれか",
      allOf: "すべてを含む",
      noneOf: "以外",
    },
    yes: "はい",
    no: "いいえ",
    pick: "1つ以上選択",
    example: {
      text: "テキスト",
      number: "12",
      numbers: "3..8",
      date: "2026-12-31",
      range: "2026-12-01..2026-12-31",
      span: "7d、2w、1m",
    },
    wrong: "{example}の形式で入力してください",
  },
} satisfies WordPack;

export default ja;
