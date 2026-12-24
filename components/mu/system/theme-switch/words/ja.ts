// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the theme switch's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "theme-switch": {
    theme: "テーマ",
    light: "ライト",
    dark: "ダーク",
    system: "システムに合わせる",
    toLight: "ライトに切り替え",
    toDark: "ダークに切り替え",
    toSystem: "システムに合わせる",
  },
} satisfies WordPack;

export default ja;
