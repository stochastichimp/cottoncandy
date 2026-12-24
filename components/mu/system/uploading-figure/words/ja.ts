// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the uploading figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "uploading-figure": {
    label: "上ボタンが点灯したエレベーターの操作盤",
    say: {
      panel: "押された上ボタン",
    },
  },
} satisfies WordPack;

export default ja;
