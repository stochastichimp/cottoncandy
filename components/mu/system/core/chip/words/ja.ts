// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core chip's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-chip": {
    remove: "外す",
    removeThis: "「{name}」を外す",
  },
} satisfies WordPack;

export default ja;
