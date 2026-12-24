// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Simplified Chinese for the piece's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const zhHans = {
  "sidebar-block": {
    list: "聊天",
    search: "搜索",
    newChat: "新建聊天",
    filters: "只显示",
    pinned: "置顶",
    folders: "文件夹",
    newFolder: "新建文件夹",
    empty: "暂无聊天",
    emptyHint: "选择一个智能体，说出你的需求。",
    noMatch: "没有匹配的聊天",
    noMatchHint: "换个词试试，或关闭一个筛选条件。",
    showAll: "显示全部聊天",
    running: "工作中",
    asking: "待处理",
    stopped: "失败",
    unread: "{n}条未读",
    loading: "正在加载聊天",
    loaded: "已加载聊天",
    failed: "无法加载聊天",
    retry: "重试",
    refused: "操作未成功，未做任何更改。",
  },
} satisfies WordPack;

export default zhHans;
