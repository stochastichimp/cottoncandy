// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core reorder's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-reorder": {
    moved: "{name}，第{at}项，共{count}项",
    back: "已放回{name}，第{at}项，共{count}项",
    hint: "要移动，请按住Alt并按{keys}。",
    across: "左右方向键",
    down: "上下方向键",
  },
} satisfies WordPack;

export default zhHans;
