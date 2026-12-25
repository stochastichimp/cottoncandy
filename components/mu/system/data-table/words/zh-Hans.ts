// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the data table's words, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "data-table": {
    selectAll: "全选",
    selected: "已选{n}项",
    rows: { one: "{count}行", other: "{count}行" },
    none: "未选择",
    empty: "暂无内容",
    clear: "清除",
    selectedOf: "已选{n} / {total}项",
    selectEvery: "选择全部{total}项",
    noMatch: "没有匹配的行",
    failed: "无法加载这些行",
    retry: "重试",
    selectRow: "选择{row}",
    actions: "{row}的操作",
    actionsHeader: "操作",
    sortKey: "按{column}排序，{direction}",
    sortBy: "排序依据",
    order: "顺序",
    ascending: "升序",
    descending: "降序",
    moveRow: "移动{row}",
    moved: "{name}，第{at}项，共{count}项",
    unsort: "恢复自己的顺序",
    loaded: "{label}已加载",
    opens: "打开详情",
  },
} satisfies WordPack;

export default zhHans;
