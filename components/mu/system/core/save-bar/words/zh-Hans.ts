// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core save bar's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-save-bar": {
    changes: {
      other: "{count}项未保存的更改",
    },
    discard: "放弃",
    save: "保存",
    saving: "正在保存…",
    saved: "已保存",
    failed: "无法保存，更改已保留。",
    name: "未保存的更改",
  },
} satisfies WordPack;

export default zhHans;
