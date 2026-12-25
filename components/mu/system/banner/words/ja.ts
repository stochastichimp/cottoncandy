// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the banner's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  banner: {
    dismiss: "閉じる",
    failed: "うまくいきませんでした。このお知らせは表示したままにします。",
    details: "詳細",
    connecting: "接続中",
    connectingLine: "接続すると、送った内容が届きます。",
    reconnecting: "再接続中",
    reconnectingLine: "メッセージは送信待ちです。接続が戻ると送信します。",
    offline: "オフラインです",
    offlineLine: "メッセージは送信待ちです。オンラインに戻ると送信します。",
    blocked: "ネットワークが接続をブロックしています",
    blockedLine: "別のネットワークを試すか、このネットワークの管理者にお問い合わせください。",
  },
} satisfies WordPack;

export default ja;
