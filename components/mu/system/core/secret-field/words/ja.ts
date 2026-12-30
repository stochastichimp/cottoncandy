// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core secret field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-secret-field": {
    paste: "貼り付け",
    show: "キーを表示",
    hide: "キーを非表示",
    copy: "キーをコピー",
    saved: "保存しました。置き換えるには新しいキーを貼り付けてください。",
    savedShown: "保存しました。非表示にするまで表示されます。",
    fetching: "キーを取得中",
    failed: "キーを取得できませんでした。もう一度お試しください。",
    unreadable: "保存済みのキーは再表示できません。",
  },
} satisfies WordPack;

export default ja;
