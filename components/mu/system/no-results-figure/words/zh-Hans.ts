// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the no results figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "no-results-figure": {
    label: "各行为空的结果卡片，前面有一个放大镜",
    say: {
      glass: "放大镜，正在查找",
    },
  },
} satisfies WordPack;

export default zhHans;
