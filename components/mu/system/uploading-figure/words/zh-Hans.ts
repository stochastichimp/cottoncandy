// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the uploading figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "uploading-figure": {
    label: "上行按钮亮起的电梯面板",
    say: {
      panel: "上行按钮，已按下",
    },
  },
} satisfies WordPack;

export default zhHans;
