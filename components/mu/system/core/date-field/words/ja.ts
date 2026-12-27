// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core date field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-date-field": {
    open: "カレンダーを開く",
    clear: "クリア",
    takes: "Enterで{day}に設定します。",
    noDay: "{month}{day}日はありません。{example}のように入力してください。",
    unread: "日付として読み取れません。{example}のように入力してください。",
    tooEarly: "{day}以降を選択してください。",
    tooLate: "{day}以前を選択してください。",
    offers: "クイック選択",
    today: "今日",
    tomorrow: "明日",
    nextMonday: "来週の月曜日",
    inAWeek: "1週間後",
    inAMonth: "1か月後",
    next: "来週",
    off: "この日は選択できません。",
    placeholder: {
      mdy: "mm/dd/yyyy",
      dmy: "dd/mm/yyyy",
      ymd: "yyyy/mm/dd",
    },
  },
} satisfies WordPack;

export default ja;
