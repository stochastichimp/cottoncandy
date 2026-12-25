// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core otp field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-otp-field": {
    verified: "已验证",
    checking: "正在验证",
    resend: "重新发送验证码",
    resendIn: "重新发送验证码（{time}）",
    resendFailed: "未能重新发送验证码。请重试。",
    expiresIn: "{time}后到期",
    expired: "此验证码已过期。",
  },
} satisfies WordPack;

export default zhHans;
