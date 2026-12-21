// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the shortcut sheet's words, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key of its English, each {blank} kept. The shortcuts themselves are the host's data. */
const ja = {
  "shortcut-sheet": {
    title: "キーボードショートカット",
    search: "ショートカットを検索",
    clear: "検索をクリア",
    close: "閉じる",
    noMatch: "「{query}」のショートカットはありません",
    noMatchHint: "動詞で検索してください（送信、停止、添付）。",
    touch: "ショートカットにはキーボードが必要です",
    touchHint: "このデバイスにキーボードを接続すると、ここに表示されます。",
    signsNote: "Mac用の表示です。WindowsとLinuxでは⌘はCtrlです。",
    wordsNote: "WindowsとLinux用の表示です。",
  },
} satisfies WordPack;

export default ja;
