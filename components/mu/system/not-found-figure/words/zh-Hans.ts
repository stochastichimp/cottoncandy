// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the not found figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "not-found-figure": {
    label: "断开的两节链环",
    say: {
      link: "松开的链环，差一点就能够着",
    },
  },
} satisfies WordPack;

export default zhHans;
