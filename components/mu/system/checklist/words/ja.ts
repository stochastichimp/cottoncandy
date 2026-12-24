// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the piece's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const ja = {
  checklist: {
    title: "チェックリスト",
    of: "{n}/{total}件",
    done: {
      other: "完了{count}件",
    },
    add: "項目を追加",
    name: "項目",
    actions: "{name}の操作",
    rename: "名前を変更",
    top: "一番上に移動",
    bottom: "一番下に移動",
    remove: "取り除く",
    undo: "元に戻す",
    removed: "「{name}」を取り除きました。",
    restored: "「{name}」を元に戻しました。",
    added: "「{name}」を追加しました。",
    notTicked: "「{name}」を変更できませんでした。何も変更されていません。",
    notRenamed: "「{name}」の名前を変更できませんでした。何も変更されていません。",
    notAdded: "「{name}」を追加できませんでした。",
    notRemoved: "「{name}」を取り除けませんでした。何も変更されていません。",
    notMoved: "「{name}」を移動できませんでした。何も変更されていません。",
    clearedTitle: "「{name}」を取り除きますか？",
    clearedBody: "内容が空になりました。",
    keep: "残す",
    emptyTitle: "リストにはまだ何もありません",
    emptyHint: "最初の項目を追加してください。Enterを押すと、続けて次の項目を入力できます。",
    loading: "チェックリストを読み込み中",
    loaded: "チェックリストを読み込みました",
    failedTitle: "チェックリストを読み込めませんでした。",
    retry: "再試行",
    readOnly: "読み取り専用",
    grip: "{row}を移動",
    up: "上に移動",
    down: "下に移動",
    moved: "{name}、{count}件中{at}番目",
  },
} satisfies WordPack;

export default ja;
