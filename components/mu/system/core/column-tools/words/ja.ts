// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core column tools's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-column-tools": {
    more: "{column}のオプション",
    ascending: "昇順で並べ替え",
    descending: "降順で並べ替え",
    unsort: "並べ替えをクリア",
    pin: "先頭に固定",
    unpin: "固定を解除",
    hide: "列を非表示",
    columns: "列",
    lastShown: "最低1列は表示が必要です",
    pinned: "固定済み",
    showAll: "すべての列を表示",
  },
} satisfies WordPack;

export default ja;
