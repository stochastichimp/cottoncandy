// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the theme switch's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "theme-switch": {
    theme: "主题",
    light: "浅色",
    dark: "深色",
    system: "跟随系统",
    toLight: "切换到浅色",
    toDark: "切换到深色",
    toSystem: "跟随系统",
  },
} satisfies WordPack;

export default zhHans;
