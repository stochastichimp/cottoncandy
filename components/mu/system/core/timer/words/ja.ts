// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core timer's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-timer": {
    running: "{time}",
    paused: "一時停止中、{time}",
    idle: "停止中",
  },
} satisfies WordPack;

export default ja;
