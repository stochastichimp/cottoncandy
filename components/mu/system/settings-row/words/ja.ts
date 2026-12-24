// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the settings row's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "settings-row": {
    retry: "再試行",
  },
} satisfies WordPack;

export default ja;
