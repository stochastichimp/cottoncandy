// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core number field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-number-field": {
    fewer: "减少",
    more: "增加",
    least: "最小值为{min}。",
    most: "最大值为{max}。",
    wentLeast: "最小值为{min}，因此{typed}已改为{min}。",
    wentMost: "最大值为{max}，因此{typed}已改为{max}。",
    notNumber: "无法将“{typed}”识别为数字。",
  },
} satisfies WordPack;

export default zhHans;
