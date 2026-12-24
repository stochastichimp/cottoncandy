// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core tree's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-tree": {
    loading: "正在加载",
    retry: "重试",
    empty: "暂无内容",
  },
} satisfies WordPack;

export default zhHans;
