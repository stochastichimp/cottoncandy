// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the setup workspace figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "setup-workspace-figure": {
    label: "3つのボタンが並ぶ手順、1つ目は完了、2つ目が次",
    say: {
      next: "ステップ2、次はここ",
    },
    second: "レール",
  },
} satisfies WordPack;

export default ja;
