// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core otp field's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-otp-field": {
    verified: "検証済み",
    checking: "検証中",
    resend: "新しいコードを送信",
    resendIn: "新しいコードを送信（あと{time}）",
    resendFailed: "新しいコードを送信できませんでした。もう一度お試しください。",
    expiresIn: "有効期限まであと{time}",
    expired: "このコードは期限切れです。",
  },
} satisfies WordPack;

export default ja;
