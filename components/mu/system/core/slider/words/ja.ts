// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core slider's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-slider": {
    from: "下限",
    to: "上限",
    between: "〜",
  },
} satisfies WordPack;

export default ja;
