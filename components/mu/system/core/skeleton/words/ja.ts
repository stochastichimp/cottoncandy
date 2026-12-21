// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core skeleton's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-skeleton": {
    loading: "{label}を読み込み中",
    loaded: "{label}を読み込みました",
    failed: "{label}を読み込めませんでした",
    retry: "再試行",
  },
} satisfies WordPack;

export default ja;
