// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the new chat figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "new-chat-figure": {
    label: "一叠还没写字的对话卡片，和一个发送键",
    say: {
      cards: "对话卡片，正在输入文字",
      send: "发送键，已按下",
    },
  },
} satisfies WordPack;

export default zhHans;
