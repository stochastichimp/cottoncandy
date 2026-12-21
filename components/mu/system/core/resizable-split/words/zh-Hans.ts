// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core resizable split's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-resizable-split": {
    grip: "调整面板大小",
    width: "{n}px",
  },
} satisfies WordPack;

export default zhHans;
