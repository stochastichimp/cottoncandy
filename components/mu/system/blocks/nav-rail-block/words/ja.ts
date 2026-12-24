// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Japanese for the piece's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const ja = {
  "nav-rail-block": {
    places: "メインナビゲーション",
    needs: "対応が必要",
    new: "新規",
    refused: "うまくいきませんでした。何も変更されていません。",
    loading: "使用状況を読み込み中",
    loaded: "使用状況を読み込みました",
    open: "サイドバーを開く",
    fold: "サイドバーを閉じる",
  },
} satisfies WordPack;

export default ja;
