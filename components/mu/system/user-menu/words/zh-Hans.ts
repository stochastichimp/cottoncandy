// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the user menu's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "user-menu": {
    trigger: "账号：{name}",
    account: "账号",
    settings: "设置",
    theme: "主题",
    light: "浅色",
    dark: "深色",
    system: "跟随系统",
    themeRow: "主题：{choice}",
    movement: "动效",
    full: "完整",
    calm: "柔和",
    off: "关",
    shortcuts: "键盘快捷键",
    help: "帮助",
    signOut: "退出登录",
    signingOut: "正在退出",
    signOutFailed: "无法退出登录，请重试",
  },
} satisfies WordPack;

export default zhHans;
