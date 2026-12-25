// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the workspace switcher's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "workspace-switcher": {
    trigger: "ワークスペース：{name}、{plan}",
    list: "ワークスペース",
    search: "ワークスペースを検索",
    none: "「{query}」に一致するワークスペースはありません",
    empty: "ワークスペースはまだありません",
    create: "新しいワークスペース",
    signOut: "サインアウト",
    signOutFailed: "サインアウトできませんでした。もう一度お試しください。",
    waiting: "{count}件が対応待ち",
    switching: "切り替え中…",
    failed: "ワークスペースを切り替えられませんでした。現在も{name}を開いています。",
  },
} satisfies WordPack;

export default ja;
