// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Japanese for the block's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const ja = {
  "tasks-block": {
    broke: "完了できませんでした",
    running: "実行中",
    onHold: "保留中",
    finished: "完了",
    done: "{count}件完了",
    failed: "{count}件失敗",
    yours: "自分のタスク",
    filters: "絞り込み",
    empty: "実行中や保留中のタスクはありません",
    emptyHint: "始めたタスクは、エージェントが作業している間ここに表示されます。",
    noneYours: "自分のタスクで開いているものはありません",
    loading: "タスクを読み込み中",
    loadFailed: "タスクを読み込めませんでした",
    loadFailedHint: "エージェントは作業を続けています。何も止まっていません。",
    retry: "再試行",
    openInChat: "チャットで開く",
    archive: "アーカイブ",
    archived: "アーカイブしました",
    undo: "元に戻す",
    find: "タスクを検索",
    noMatch: "一致するタスクはありません",
    steps: "ステップ",
    cancel: "タスクをキャンセル",
  },
} satisfies WordPack;

export default ja;
