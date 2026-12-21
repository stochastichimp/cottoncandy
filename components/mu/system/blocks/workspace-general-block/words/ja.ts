// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Japanese for the block's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept; a plural gives both forms. */
const ja = {
  "workspace-general-block": {
    title: "一般",
    workspace: "ワークスペース",
    name: "名前",
    untitled: "無題のワークスペース",
    address: "アドレス",
    addressHint: "英数字とハイフンが使えます。",
    moveTitle: "古いリンクは30日間転送されます",
    moveLine: "保存後30日間、{host}{now}へのリンクと招待は{host}{next}に転送され、その後は使えなくなります。",
    takenReason: "空いているアドレスを選んでください。",
    people: "新しいメンバー向け",
    peopleHint: "各メンバーが個別に変更できます。",
    language: "言語",
    zone: "ルーティンのタイムゾーン",
    week: "週の始まり",
    monday: "月曜日",
    sunday: "日曜日",
    lives: "保存場所",
    dataRegion: "データの保存地域",
    dataRegionHint: "ワークスペース作成時に設定されます。",
    id: "ワークスペースID",
    idHint: "サポートやAPIで使います。",
    changes: { one: "未保存の変更{count}件", other: "未保存の変更{count}件" },
    discard: "破棄",
    save: "保存",
    saving: "保存中…",
    saved: "保存しました",
    saveFailed: "保存できませんでした。変更内容は残っています。",
    unsaved: "未保存の変更",
    loading: "ワークスペースの設定を読み込み中",
    loadFailed: "ワークスペースの設定を読み込めませんでした",
    loadFailedHint: "ワークスペースは変更されていません。",
    retry: "再試行",
  },
} satisfies WordPack;

export default ja;
