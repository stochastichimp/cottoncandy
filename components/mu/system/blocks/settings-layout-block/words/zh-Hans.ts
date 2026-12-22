// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Simplified Chinese for the block's words, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "settings-layout-block": {
    title: "设置",
    scope: "设置范围",
    yours: "个人",
    workspace: "工作区",
    find: "搜索设置",
    noMatch: "没有与“{query}”匹配的设置",
    clear: "清除搜索",
    where: "{group} › {page}",
    close: "关闭设置（Esc）",
    loadFailed: "无法加载此页面",
    retry: "重试",
    rolledBack: "无法保存更改，已恢复原设置。",
    sections: "分区",
    back: "返回",
  },
} satisfies WordPack;

export default zhHans;
