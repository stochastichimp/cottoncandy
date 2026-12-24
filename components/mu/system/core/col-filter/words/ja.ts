// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core col filter's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-col-filter": {
    filter: "{column}を絞り込む",
    filtered: "{column}を絞り込む、適用中",
    remove: "外す",
    done: "完了",
  },
} satisfies WordPack;

export default ja;
