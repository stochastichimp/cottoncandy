// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the empty cart figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "empty-cart-figure": {
    label: "敞开的空纸质购物袋",
    say: {
      bag: "购物袋，空的",
    },
  },
} satisfies WordPack;

export default zhHans;
