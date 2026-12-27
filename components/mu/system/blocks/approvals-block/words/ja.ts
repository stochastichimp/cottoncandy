// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Japanese for the piece's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const ja = {
  "approvals-block": {
    title: "対応が必要",
    approve: "承認",
    answer: "回答",
    review: "内容を確認",
    fold: "{title}を閉じる",
    approving: "承認中",
    approveN: "{n}件を承認",
    picked: "{n}件を選択中",
    pickAll: "すべて選択",
    pickAllName: "まとめて承認できる確認をすべて選択",
    pickOne: "選択：{title}",
    clear: "クリア",
    pick: "選択",
    cancel: "キャンセル",
    more: "{title}を開く",
    approved: "「{title}」を承認しました",
    answered: "「{title}」に回答しました",
    declined: "「{title}」を却下しました",
    undo: "元に戻す",
    empty: "対応が必要なものはありません",
    emptyHint: "エージェントが実行前に確認を求めると、まずここに表示されます。",
    loading: "対応が必要なものを読み込み中",
    loaded: "対応が必要なものを読み込みました",
    loadFailed: "対応が必要なものを読み込めませんでした",
    loadFailedHint: "エージェントは待機しています。まだ何も回答されていません。",
    retry: "再試行",
    now: "今",
    noAnswer: {
      declined: "最初：{title}。{time}以内に回答がなければ、却下されます。",
      goes: "最初：{title}。{time}以内に回答がなければ、そのまま実行されます。",
      waits: "最初：{title}。期限まで{time}です。過ぎても回答を待ちます。",
      due: "最初：{title}。期限まで{time}です。",
      past: "最初：{title}。期限を過ぎましたが、回答を待っています。",
    },
    calm: "最初の期限まで{time}あります。",
    left: "残り{time}",
    over: { declined: "回答がなく却下", goes: "そのまま実行", waits: "期限です" },
  },
} satisfies WordPack;

export default ja;
