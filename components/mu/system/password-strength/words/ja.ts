// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the password strength's words, loaded only when a page shows it (core-language loadPacks), never
   bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "password-strength": {
    strength: "強度",
    none: "—",
    tooShort: "短すぎます",
    weak: "弱い",
    fair: "普通",
    good: "良い",
    strong: "強い",
    length: "{count}文字以上",
    mine: "メールアドレスや名前を含まない",
    leaked: "流出したことのあるパスワードではない",
  },
} satisfies WordPack;

export default ja;
