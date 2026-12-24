// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the drop files figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "drop-files-figure": {
    label: "下向きの矢印と2枚の紙が上にある、ファイルを置く台",
    say: {
      pad: "ファイルを受け取る台",
    },
  },
} satisfies WordPack;

export default ja;
