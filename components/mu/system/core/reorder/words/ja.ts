// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core reorder's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-reorder": {
    moved: "{name}、{count}件中{at}番目",
    back: "{name}を戻しました。{count}件中{at}番目",
    hint: "移動するには、Altを押しながら{keys}を押します。",
    across: "左右の矢印キー",
    down: "上下の矢印キー",
  },
} satisfies WordPack;

export default ja;
