// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the thinking figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "thinking-figure": {
    label: "装在小圆灯座上的灯泡",
    say: {
      bulb: "灯泡，越来越亮",
    },
  },
} satisfies WordPack;

export default zhHans;
