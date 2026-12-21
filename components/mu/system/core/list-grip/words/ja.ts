// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core list grip's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-list-grip": {
    grip: "{row}を移動",
    up: "上へ移動",
    down: "下へ移動",
    top: "先頭へ移動",
    bottom: "末尾へ移動",
    moved: "{name}、{count}件中{at}件目",
  },
} satisfies WordPack;

export default ja;
