// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the prompt composer's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "mu-prompt-composer": {
    placeholder: "メッセージを入力（{/}でコマンド）",
    working: "作業中も追記できます。{esc}で停止",
    attach: "ファイルを添付",
    voice: "音声モード",
    send: "送信",
    stop: "停止",
    tooLarge: "{max}を超過",
    connecting: "接続すると送信します。",
    reconnecting: "再接続中です。接続が戻ると送信します。",
    offline: "オフラインです。接続が戻ると送信します。",
    blocked: "ネットワークが接続をブロックしています。",
    held: "送信待ちです。接続が戻ると送信します。",
    failed: "送信できませんでした。入力内容は戻してあります。もう一度送信してください。",
    context: "コンテキスト：{value}使用",
    dictate: "音声入力",
    dictating: "音声入力を停止",
  },
} satisfies WordPack;

export default ja;
