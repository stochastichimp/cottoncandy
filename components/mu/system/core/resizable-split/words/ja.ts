// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core resizable split's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-resizable-split": {
    grip: "パネルのサイズを変更",
    width: "{n}px",
  },
} satisfies WordPack;

export default ja;
