// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core time field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-time-field": {
    pick: "時刻を選択",
    clear: "クリア",
    times: "時刻",
    takes: "Enterで{time}に設定します。",
    wrong: "{min}〜{max}の時刻を入力してください。",
  },
} satisfies WordPack;

export default ja;
