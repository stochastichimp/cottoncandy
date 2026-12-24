// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Japanese for the piece's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const ja = {
  "top-bar-block": {
    back: "一覧に戻る",
    next: "次の応答から",
    refused: "うまくいきませんでした。何も変更されていません。",
    loading: "トップバーを読み込み中",
    loaded: "トップバーを読み込みました",
  },
} satisfies WordPack;

export default ja;
