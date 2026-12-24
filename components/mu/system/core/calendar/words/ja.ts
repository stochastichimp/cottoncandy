// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core calendar's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-calendar": {
    previousMonth: "前の月",
    nextMonth: "次の月",
    previousYear: "前の年",
    nextYear: "次の年",
    previousYears: "前の12年",
    nextYears: "次の12年",
    today: "今日",
    hasItems: "予定あり",
    thisMonth: "今月",
    thisYear: "今年",
    off: "この日は選択できません。",
    noEarlier: "これより前は選択できません。",
    noLater: "これより後は選択できません。",
    first: "開始日を選択",
    last: "次に終了日を選択",
    days: {
      other: "{count}日間",
    },
    keeps: "{esc}で元の日付に戻します",
    esc: "Esc",
    range: "{from}〜{to}",
    marked: "{day}、{mark}",
  },
} satisfies WordPack;

export default ja;
