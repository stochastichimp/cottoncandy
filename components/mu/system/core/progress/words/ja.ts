// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core progress's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-progress": {
    left: "残り{n}",
    full: "上限に到達",
    over: "{n}超過",
    unlimited: "無制限",
  },
} satisfies WordPack;

export default ja;
