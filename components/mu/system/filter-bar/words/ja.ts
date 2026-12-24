// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the filter bar's words, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key of its English, each {blank} kept. */
const ja = {
  "filter-bar": {
    bar: "フィルター",
    add: "ルールを追加",
    clear: "クリア",
    remove: "外す",
    done: "完了",
    any: "いずれか",
    group: "グループ",
    added: "ルールを追加しました",
    removed: "ルールを外しました",
    cleared: "ルールをクリアしました",
    count: { other: "ルール{count}件" },
    words: {
      has: "「{value}」を含む",
      hasNot: "「{value}」を含まない",
      is: "{value}",
      isNot: "{value}以外",
      starts: "「{value}」で始まる",
      ends: "「{value}」で終わる",
      empty: "空",
      filled: "空でない",
      under: "{value}より小さい",
      over: "{value}より大きい",
      atMost: "{value}以下",
      atLeast: "{value}以上",
      inRange: "{value}の間",
      on: "{value}",
      before: "{value}より前",
      after: "{value}より後",
      inLast: "過去{value}",
      inNext: "今後{value}",
      anyOf: "{value}",
      allOf: "{value}をすべて含む",
      noneOf: "{value}以外",
      onOrAfter: "{value}以降",
      onOrBefore: "{value}以前",
      and: "と",
      or: "または",
      yes: "はい",
      no: "いいえ",
      to: "から",
      day: { other: "{count}日間" },
      week: { other: "{count}週間" },
      month: { other: "{count}か月間" },
      gap: "",
      andRule: "、かつ",
      orRule: "、または",
    },
  },
} satisfies WordPack;

export default ja;
