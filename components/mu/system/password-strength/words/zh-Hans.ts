// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the password strength's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "password-strength": {
    strength: "强度",
    none: "—",
    tooShort: "太短",
    weak: "弱",
    fair: "一般",
    good: "良好",
    strong: "强",
    length: "至少 {count} 个字符",
    mine: "不包含你的邮箱或姓名",
    leaked: "不是泄露过的密码",
  },
} satisfies WordPack;

export default zhHans;
