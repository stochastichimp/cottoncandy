// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the empty cart figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "empty-cart-figure": {
    label: "口の開いた空の紙袋",
    say: {
      bag: "空の紙袋",
    },
  },
} satisfies WordPack;

export default ja;
