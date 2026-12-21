// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core file pick's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-file-pick": {
    pick: "ファイルを選択",
    drop: "ここにファイルをドロップ",
    pickOne: "ファイルを選択",
    dropOne: "ここにファイルをドロップ",
    over: "離すと追加します",
    type: "対応していない形式です：{names}。",
    size: "サイズが大きすぎます：{names}。",
    count: "一度に追加できるのは1ファイルです。追加されなかったファイル：{names}。",
  },
} satisfies WordPack;

export default ja;
