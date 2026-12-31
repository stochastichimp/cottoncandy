// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core dialog's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-dialog": {
    cancel: "キャンセル",
    close: "閉じる",
    typeToConfirm: "「{name}」と入力して確認",
    typeFirst: "先に「{name}」と入力してください",
  },
} satisfies WordPack;

export default ja;
