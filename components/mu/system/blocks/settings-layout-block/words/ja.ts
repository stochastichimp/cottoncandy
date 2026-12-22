// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Japanese for the block's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const ja = {
  "settings-layout-block": {
    title: "設定",
    scope: "設定の対象",
    yours: "個人",
    workspace: "ワークスペース",
    find: "設定を検索",
    noMatch: "「{query}」に一致する設定はありません",
    clear: "検索をクリア",
    where: "{group} › {page}",
    close: "設定を閉じる（Esc）",
    loadFailed: "このページを読み込めませんでした",
    retry: "再試行",
    rolledBack: "変更を保存できませんでした。元の設定に戻しました。",
    sections: "セクション",
    back: "戻る",
  },
} satisfies WordPack;

export default ja;
