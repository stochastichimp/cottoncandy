// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the check email figure's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "check-email-figure": {
    label: "コードを書いた紙が半分出た、開いた封筒",
    say: {
      envelope: "出てくるコード",
    },
  },
} satisfies WordPack;

export default ja;
