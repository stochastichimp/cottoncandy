// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the not found figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "not-found-figure": {
    label: "2つの輪が切れて離れた鎖",
    say: {
      link: "外れて届かない輪",
    },
  },
} satisfies WordPack;

export default ja;
