// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Japanese for the piece's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const ja = {
  "sidebar-block": {
    list: "チャット",
    search: "検索",
    newChat: "新しいチャット",
    filters: "表示を絞り込む",
    pinned: "ピン留め",
    folders: "フォルダー",
    newFolder: "新しいフォルダー",
    empty: "チャットはまだありません",
    emptyHint: "エージェントを選んで、頼みたいことを伝えてください。",
    noMatch: "一致するチャットはありません",
    noMatchHint: "別の言葉で検索するか、フィルターをオフにしてください。",
    showAll: "すべてのチャットを表示",
    running: "作業中",
    asking: "対応が必要",
    stopped: "失敗",
    unread: "未読{n}件",
    loading: "チャットを読み込み中",
    loaded: "チャットを読み込みました",
    failed: "チャットを読み込めませんでした",
    retry: "再試行",
    refused: "うまくいきませんでした。何も変更されていません。",
  },
} satisfies WordPack;

export default ja;
