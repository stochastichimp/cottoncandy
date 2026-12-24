// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the tick bar's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "tick-bar": {
    reached: "已达成目标：{readout}",
    over: "已超出上限：{readout}",
    near: "接近上限：{readout}",
    full: "已达上限：{readout}",
  },
} satisfies WordPack;

export default zhHans;
