// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core date range field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-date-range-field": {
    open: "打开日历",
    takes: "按Enter键设为{day}。",
    noDay: "{month}没有{day}日。请按{example}的格式输入。",
    unread: "无法识别为日期。请按{example}的格式输入。",
    tooEarly: "请选择{day}或之后的日期。",
    tooLate: "请选择{day}或之前的日期。",
    offers: "快捷选项",
    next: "下",
    off: "无法选择该日期。",
    placeholder: {
      mdy: "mm/dd/yyyy",
      dmy: "dd/mm/yyyy",
      ymd: "yyyy/mm/dd",
    },
    start: "开始日期",
    end: "结束日期",
    endFirst: "结束日期早于开始日期。请选择{start}之后的日期。",
    next7: "未来7天",
    next14: "未来14天",
    thisMonth: "本月",
    nextMonth: "下个月",
    clear: "清除日期",
    range: "{from}至{to}",
  },
} satisfies WordPack;

export default zhHans;
