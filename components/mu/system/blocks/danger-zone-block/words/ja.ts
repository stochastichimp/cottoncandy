// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Japanese for the danger zone block's words, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key of its English, each {blank} kept; a plural keeps its `other`. */
const ja = {
  "danger-zone-block": {
    title: "所有権と削除",
    transfer: "所有権を移す",
    transferVerb: "移す",
    transferTitle: "所有権を移す",
    transferLine:
      "新しいオーナーが請求の支払いを行い、ワークスペースを削除できるようになります。自分は管理者として残ります。",
    newOwner: "新しいオーナー",
    ownerPlaceholder: "メンバーを選択",
    transferTo: "{name}に移す",
    pickOwner: "先に新しいオーナーを選んでください",
    deleteTitle: "ワークスペースを削除",
    deleteKey: "削除…",
    deleteQ: "{workspace}を削除しますか？全員が使えなくなります",
    typeLabel: "ワークスペースを削除するには{slug}と入力してください",
    typeFirst: "先に{slug}と入力してください",
    exportRunning: "書き出しを作成中です。完了を待つか停止してから削除してください。",
    deleteVerb: "ワークスペースを削除",
    deleting: "削除中",
    transferring: "移行中",
    onlyOwner: "オーナーの{owner}のみが実行できます",
    deleteRefused: "削除できませんでした。少ししてから、もう一度お試しください。",
    transferRefused: "所有権を移せませんでした。何も変わっておらず、オーナーはそのままです。",
  },
} satisfies WordPack;

export default ja;
