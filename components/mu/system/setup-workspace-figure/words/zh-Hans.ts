// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the setup workspace figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "setup-workspace-figure": {
    label: "三个按键组成的步骤，第一个已完成，接下来是第二个",
    say: {
      next: "第2步，接下来",
    },
    second: "轨道",
  },
} satisfies WordPack;

export default zhHans;
