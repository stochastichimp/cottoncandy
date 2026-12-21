// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core list grip's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-list-grip": {
    grip: "移动{row}",
    up: "上移",
    down: "下移",
    top: "移到顶部",
    bottom: "移到底部",
    moved: "{name}，第{at}项，共{count}项",
  },
} satisfies WordPack;

export default zhHans;
