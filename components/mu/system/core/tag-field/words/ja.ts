// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core tag field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-tag-field": {
    repeat: "ラベル「{tag}」はすでにあります。",
    full: "上限は{max}件です。追加するには1件外してください。",
    needed: "ラベルを入力してEnterを押してください。",
    marked: "もう一度Backspaceを押すと「{tag}」を外します。",
    remove: "「{tag}」を外す",
    removed: "「{tag}」を外しました。",
    tags: "ラベル",
  },
} satisfies WordPack;

export default ja;
