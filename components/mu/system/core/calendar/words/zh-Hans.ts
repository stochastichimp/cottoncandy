// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core calendar's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-calendar": {
    previousMonth: "上个月",
    nextMonth: "下个月",
    previousYear: "上一年",
    nextYear: "下一年",
    previousYears: "前12年",
    nextYears: "后12年",
    today: "今天",
    hasItems: "有日程",
    thisMonth: "本月",
    thisYear: "今年",
    off: "无法选择该日期。",
    noEarlier: "无法选择更早的日期。",
    noLater: "无法选择更晚的日期。",
    first: "选择开始日期",
    last: "再选择结束日期",
    days: {
      other: "{count}天",
    },
    keeps: "按{esc}保留原日期",
    esc: "Esc",
    range: "{from}至{to}",
    marked: "{day}，{mark}",
  },
} satisfies WordPack;

export default zhHans;
