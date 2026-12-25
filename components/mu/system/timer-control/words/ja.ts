// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the control's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const ja = {
  "timer-control": {
    since: "{time}から",
    kept: "{time}から（このページを閉じていた間も含みます）",
    paused: "{time}に一時停止",
    pausedPlain: "一時停止中",
    unsaved: "{time}に停止、まだ保存されていません",
    unsavedPlain: "停止済み、まだ保存されていません",
    pause: "一時停止",
    stop: "停止",
    drop: "破棄",
    resume: "再開",
    retry: "もう一度保存",
    project: "プロジェクト",
    pick: "プロジェクトを選択",
    note: "作業内容",
    start: "開始",
    change: "変更",
    began: "開始時刻",
    save: "保存",
    cancel: "キャンセル",
    failed: "うまくいきませんでした。タイマーはそのままです。",
  },
  "timer-chip": {
    timer: "タイマー",
    open: "タイマー、{project}",
    stop: "タイマーを停止",
    retry: "まだ保存されていません。もう一度保存",
  },
} satisfies WordPack;

export default ja;
