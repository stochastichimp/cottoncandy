// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the title field, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key, each {blank} kept. */
const ja = {
  "title-field": {
    name: "タイトル",
    placeholder: "無題",
    kept: "名前を「{name}」に変更しました",
    failed: "保存できませんでした。",
    retry: "再試行",
    undo: "元に戻す",
    empty: "空にはできないため、元のタイトルに戻しました。",
  },
} satisfies WordPack;

export default ja;
