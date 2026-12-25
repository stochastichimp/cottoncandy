// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the row's words, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "time-entry-row": {
    open: "{note}，{project}，{length}。更改",
    range: "{from}至{to}",
    since: "{time}开始",
    overlap: "重叠{length}",
    locked: "已在{invoice}上，不可更改",
    drafted: "已在草稿{invoice}上，请先从草稿中移除。",
    noNote: "没有说明",
    note: "工作内容",
    from: "开始",
    to: "结束",
    length: "时长",
    lengthError: "请按1:30的格式输入",
    delete: "删除",
    more: "更多",
    moreName: "更改项目、日期或是否可开票",
    cancel: "取消",
    save: "保存",
    failed: "未能保存。你的更改还在这里。",
  },
} satisfies WordPack;

export default zhHans;
