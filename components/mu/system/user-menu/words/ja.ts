// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the user menu's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "user-menu": {
    trigger: "アカウント：{name}",
    account: "アカウント",
    settings: "設定",
    theme: "テーマ",
    light: "ライト",
    dark: "ダーク",
    system: "システムに合わせる",
    themeRow: "テーマ：{choice}",
    movement: "動き",
    full: "標準",
    calm: "控えめ",
    off: "オフ",
    shortcuts: "キーボードショートカット",
    help: "ヘルプ",
    signOut: "サインアウト",
    signingOut: "サインアウト中",
    signOutFailed: "サインアウトできませんでした。もう一度お試しください",
  },
} satisfies WordPack;

export default ja;
