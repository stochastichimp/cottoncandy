// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the workspace switcher's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "workspace-switcher": {
    trigger: "工作区：{name}，{plan}",
    list: "工作区",
    search: "搜索工作区",
    none: "没有与“{query}”匹配的工作区",
    empty: "还没有工作区",
    create: "新建工作区",
    signOut: "退出登录",
    signOutFailed: "未能退出登录，请重试。",
    waiting: "{count}项待你处理",
    switching: "正在切换…",
    failed: "无法切换工作区。你仍在{name}中。",
  },
} satisfies WordPack;

export default zhHans;
