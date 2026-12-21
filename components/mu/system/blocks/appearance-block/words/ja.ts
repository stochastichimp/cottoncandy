// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Japanese for the block's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const ja = {
  "appearance-block": {
    title: "外観",
    untouched: "まだ変更はありません。明るさと動きはこのデバイスの設定に従います。",
    look: "見た目",
    light: "明るさ",
    lightHint: "「デバイスに合わせる」で昼と夜が自動で切り替わります。",
    device: "デバイスに合わせる",
    day: "昼",
    night: "夜",
    lightFailed: "「{next}」に切り替えられなかったため、「{now}」に戻しました。",
    theme: "テーマ",
    themeHint: "モダンでは作業領域を暗いフレームに載せ、ボタンを丸くし、アクセントカラーをローズにします。",
    classic: "クラシック",
    modern: "モダン",
    movement: "動きと音",
    motion: "動き",
    motionHint: "「少なめ」ではスライドや、呼吸のように明滅する光を止めます。",
    less: "少なめ",
    playful: "楽しい演出",
    playfulHint: "初めてのエージェントや目標の達成など、節目に小さな演出を表示します。普段の作業は落ち着いたままです。",
    heldByDevice: "このデバイスは動きを減らす設定のため、演出は最後の画面のみ表示します。",
    heldByMotion: "動きが「少なめ」のため、演出は最後の画面だけが表示されます。",
    sounds: "効果音",
    soundsHint: "エージェントから確認があると小さな音が鳴ります。初期設定はオフです。",
    rolledBack: "変更を保存できませんでした。元の設定に戻しました。",
    loading: "外観の設定を読み込み中",
    loadFailed: "外観の設定を読み込めませんでした",
    loadFailedHint: "このデバイスの見た目はそのままです。",
    retry: "再試行",
  },
} satisfies WordPack;

export default ja;
