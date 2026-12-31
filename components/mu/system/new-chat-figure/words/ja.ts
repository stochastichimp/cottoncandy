// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the new chat figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "new-chat-figure": {
    label: "まだ何も書かれていない吹き出しカードの束と、送信ボタン",
    say: {
      cards: "入力中の吹き出しカード",
      send: "押された送信ボタン",
    },
  },
} satisfies WordPack;

export default ja;
