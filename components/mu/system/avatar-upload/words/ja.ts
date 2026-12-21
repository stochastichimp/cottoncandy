// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the avatar upload's words. Every key of its English, each {blank} kept. */
const ja = {
  "avatar-upload": {
    photo: "写真",
    mark: "ワークスペースのマーク",
    photoHint: "PNG、JPEG、WebP（{max}まで）。円形に切り抜きます。",
    markHint: "正方形のPNGまたはSVG。サイドバーと招待に表示されます。",
    over: "ドロップしてこの画像を使用",
    upload: "アップロード",
    change: "変更",
    remove: "取り除く",
    cancel: "キャンセル",
    close: "閉じる",
    busy: "アップロード中…",
    uploading: "アップロード中…{percent}",
    ring: "アップロード中（{percent}）",
    tooBig: "このファイルは{size}です。画像は{max}までです。",
    notKind: "この形式の画像は使えません：{names}。",
    oneOnly: "画像は1枚ずつ追加できます。追加されなかったファイル：{names}。",
    failed: "画像をアップロードできませんでした。以前の画像はそのままです。",
    cropPhoto: "写真を切り抜く",
    cropMark: "ワークスペースのマークを切り抜く",
    use: "この写真を使う",
    zoom: "ズーム",
    movePhoto: "ドラッグで移動。円の内側が表示されます。",
    moveMark: "ドラッグで移動。四角の内側が表示されます。",
  },
} satisfies WordPack;

export default ja;
