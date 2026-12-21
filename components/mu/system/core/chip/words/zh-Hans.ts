// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core chip's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-chip": {
    remove: "移除",
    removeThis: "移除“{name}”",
  },
} satisfies WordPack;

export default zhHans;
