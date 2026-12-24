// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the thinking figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "thinking-figure": {
    label: "小さな丸い台のソケットに立つ電球",
    say: {
      bulb: "明るくなっていく電球",
    },
  },
} satisfies WordPack;

export default ja;
