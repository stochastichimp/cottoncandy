// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core date range field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-date-range-field": {
    open: "カレンダーを開く",
    takes: "Enterで{day}に設定します。",
    noDay: "{month}{day}日はありません。{example}のように入力してください。",
    unread: "日付として読み取れません。{example}のように入力してください。",
    tooEarly: "{day}以降を選択してください。",
    tooLate: "{day}以前を選択してください。",
    offers: "クイック選択",
    next: "来週",
    off: "この日は選択できません。",
    placeholder: {
      mdy: "mm/dd/yyyy",
      dmy: "dd/mm/yyyy",
      ymd: "yyyy/mm/dd",
    },
    start: "開始日",
    end: "終了日",
    endFirst: "終了日が開始日より前です。{start}より後の日付を選択してください。",
    next7: "今後7日間",
    next14: "今後14日間",
    thisMonth: "今月",
    nextMonth: "来月",
    clear: "日付をクリア",
    range: "{from}〜{to}",
  },
} satisfies WordPack;

export default ja;
