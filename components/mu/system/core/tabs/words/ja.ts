// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core tabs's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-tabs": {
    dot: "対応が必要",
    moved: "{name}、{count}件中{at}件目",
  },
} satisfies WordPack;

export default ja;
