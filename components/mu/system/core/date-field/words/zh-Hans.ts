// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core date field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-date-field": {
    open: "打开日历",
    clear: "清除",
    takes: "按Enter键设为{day}。",
    noDay: "{month}没有{day}日。请按{example}的格式输入。",
    unread: "无法识别为日期。请按{example}的格式输入。",
    tooEarly: "请选择{day}或之后的日期。",
    tooLate: "请选择{day}或之前的日期。",
    offers: "快捷选项",
    today: "今天",
    tomorrow: "明天",
    nextMonday: "下周一",
    inAWeek: "一周后",
    inAMonth: "一个月后",
    next: "下",
    off: "无法选择该日期。",
    placeholder: {
      mdy: "mm/dd/yyyy",
      dmy: "dd/mm/yyyy",
      ymd: "yyyy/mm/dd",
    },
  },
} satisfies WordPack;

export default zhHans;
