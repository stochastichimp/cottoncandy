// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core toast's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-toast": {
    region: "通知",
    dismiss: "閉じる",
    failed: "操作を完了できませんでした",
  },
} satisfies WordPack;

export default ja;
