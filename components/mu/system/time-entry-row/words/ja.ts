// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the row's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const ja = {
  "time-entry-row": {
    open: "{note}、{project}、{length}。変更する",
    range: "{from}〜{to}",
    since: "{time}から",
    overlap: "{length}重なっています",
    locked: "{invoice}に記載済み、変更不可",
    drafted: "下書き{invoice}に入っています。先にそこから外してください。",
    noNote: "内容の記入なし",
    note: "作業内容",
    from: "開始",
    to: "終了",
    length: "長さ",
    lengthError: "1:30のように入力してください",
    delete: "削除",
    more: "詳細",
    moreName: "プロジェクト、日付、請求対象を変更",
    cancel: "キャンセル",
    save: "保存",
    failed: "保存できませんでした。変更した内容はここに残っています。",
  },
} satisfies WordPack;

export default ja;
