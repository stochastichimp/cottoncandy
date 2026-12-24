// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the tick bar's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "tick-bar": {
    reached: "目標に到達：{readout}",
    over: "上限超過：{readout}",
    near: "上限間近：{readout}",
    full: "上限に到達：{readout}",
  },
} satisfies WordPack;

export default ja;
