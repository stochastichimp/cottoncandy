// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the drop files figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "drop-files-figure": {
    label: "放文件的托盘，上方有向下的箭头和两张纸",
    say: {
      pad: "托盘，正在接收文件",
    },
  },
} satisfies WordPack;

export default zhHans;
