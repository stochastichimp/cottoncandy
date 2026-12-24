// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the breadcrumb's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  breadcrumb: {
    trail: "面包屑导航",
    back: "返回{label}",
    more: "路径中的其他页面",
    inside: "{label}中的页面",
  },
} satisfies WordPack;

export default zhHans;
