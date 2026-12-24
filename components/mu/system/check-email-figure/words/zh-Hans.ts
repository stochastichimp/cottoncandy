// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the check email figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "check-email-figure": {
    label: "打开的信封，验证码纸条露出一半",
    say: {
      envelope: "验证码，正露出来",
    },
  },
} satisfies WordPack;

export default zhHans;
