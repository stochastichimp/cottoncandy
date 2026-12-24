// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core orb's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-orb": {
    done: "已完成",
    asking: "待你处理",
    running: "工作中",
    failed: "失败",
    listening: "正在聆听",
    thinking: "正在思考",
    speaking: "正在回答",
  },
} satisfies WordPack;

export default zhHans;
