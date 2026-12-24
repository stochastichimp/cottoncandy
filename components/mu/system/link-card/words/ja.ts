// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the link card, loaded only when a page shows it (core-language loadPacks), never bundled with English.
   Every key, each {blank} kept. */
const ja = {
  "link-card": {
    menu: "{title}の表示方法を変更",
    address: "アドレス",
    line: "文中にタイトル",
    row: "行",
    card: "画像付きカード",
    looking: "リンク先の内容を確認しています",
    locked: "共有されている人だけが見られます",
    failed: "リンク先の内容を確認できませんでした。",
    retry: "再試行",
    kept: "保存できなかったため、元の表示に戻しました。",
  },
} satisfies WordPack;

export default ja;
