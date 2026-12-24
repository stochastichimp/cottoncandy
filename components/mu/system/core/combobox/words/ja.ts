// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core combobox's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-combobox": {
    more: "さらに{n}件表示",
    none: "「{q}」に一致するものはありません",
    clear: "クリア",
    cancel: "キャンセル",
    searching: "検索中",
    empty: "選べる項目はまだありません",
    retry: "再試行",
    remove: "「{label}」を外す",
  },
} satisfies WordPack;

export default ja;
