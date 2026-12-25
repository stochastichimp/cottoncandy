// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the data table's words, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key of its English, each {blank} kept. */
const ja = {
  "data-table": {
    selectAll: "すべて選択",
    selected: "{n}件を選択中",
    rows: { one: "{count}行", other: "{count}行" },
    none: "選択なし",
    empty: "まだ何もありません",
    clear: "クリア",
    selectedOf: "{total}件中{n}件を選択中",
    selectEvery: "{total}件すべてを選択",
    noMatch: "一致する行がありません",
    failed: "行を読み込めませんでした",
    retry: "再試行",
    selectRow: "{row}を選択",
    actions: "{row}の操作",
    actionsHeader: "操作",
    sortKey: "{column}で並べ替え、{direction}",
    sortBy: "並べ替えの基準",
    order: "順序",
    ascending: "昇順",
    descending: "降順",
    moveRow: "{row}を移動",
    moved: "{name}、{count}件中{at}番目",
    unsort: "自分の並び順に戻す",
    loaded: "{label}を読み込みました",
    opens: "詳細を開きます",
  },
} satisfies WordPack;

export default ja;
