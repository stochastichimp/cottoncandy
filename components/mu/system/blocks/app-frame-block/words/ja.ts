// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Japanese for the piece's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const ja = {
  "app-frame-block": {
    places: "メインナビゲーション",
    list: "一覧",
    showList: "一覧を表示",
    panel: "サイドパネル",
    resizeList: "一覧の幅を変更",
    resizePanel: "サイドパネルの幅を変更",
    empty: "まだ何もありません",
    failed: "読み込めませんでした",
    retry: "再試行",
    skip: "メインコンテンツへスキップ",
    needs: "対応が必要",
    close: "閉じる",
    back: "戻る",
    loading: "{label}を読み込み中",
    loaded: "{label}を読み込みました",
    refused: "うまくいきませんでした。何も変更されていません。",
  },
} satisfies WordPack;

export default ja;
