// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core skeleton's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-skeleton": {
    loading: "正在加载{label}",
    loaded: "已加载{label}",
    failed: "无法加载{label}",
    retry: "重试",
  },
} satisfies WordPack;

export default zhHans;
