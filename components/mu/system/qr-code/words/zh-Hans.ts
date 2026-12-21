// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the code's words, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "qr-code": {
    loading: "二维码",
    tooLong: "内容过长，无法生成二维码。请改用密钥。",
  },
} satisfies WordPack;

export default zhHans;
