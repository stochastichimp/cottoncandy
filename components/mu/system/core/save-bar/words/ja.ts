// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core save bar's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-save-bar": {
    changes: {
      other: "未保存の変更が{count}件",
    },
    discard: "破棄",
    save: "保存",
    saving: "保存中…",
    saved: "保存しました",
    failed: "保存できませんでした。変更内容は保持されています。",
    name: "未保存の変更",
  },
} satisfies WordPack;

export default ja;
