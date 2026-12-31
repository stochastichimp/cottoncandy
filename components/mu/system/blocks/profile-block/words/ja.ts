// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Japanese for the block's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept; a plural gives both forms. */
const ja = {
  "profile-block": {
    title: "プロフィール",
    about: "基本情報",
    name: "名前",
    namePlaceholder: "名前",
    nameHint: "チームのメンバーに誰か分かるよう、名前を入力してください。",
    email: "メール",
    badEmail: "name@example.comのように入力してください",
    time: "時刻と言語",
    zone: "タイムゾーン",
    zoneHint: "日付、時刻、リマインダーで使われます。",
    language: "言語",
    languageHint: "メニューとメッセージで使われます。",
    checkTitle: "新しいアドレスを確認してください",
    checkLine: "保存すると{next}にリンクを送ります。開くまでは{now}のままです。",
    sentLine: "{next}にリンクを送りました。開くまでは{now}のままです。",
    sendAgain: "再送信",
    changes: { one: "未保存の変更{count}件", other: "未保存の変更{count}件" },
    discard: "破棄",
    save: "保存",
    saving: "保存中…",
    saved: "保存しました",
    saveFailed: "保存できませんでした。変更内容は残っています。",
    unsaved: "未保存の変更",
    loading: "プロフィールを読み込み中",
    loadFailed: "プロフィールを読み込めませんでした",
    loadFailedHint: "プロフィールは変更されていません。",
    retry: "再試行",
  },
} satisfies WordPack;

export default ja;
