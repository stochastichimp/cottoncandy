// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Simplified Chinese for the block's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const zhHans = {
  "tasks-block": {
    broke: "未能完成",
    running: "运行中",
    onHold: "已暂缓",
    finished: "已完成",
    done: "{count}个已完成",
    failed: "{count}个失败",
    yours: "我的",
    filters: "只显示",
    empty: "没有运行中或已暂缓的任务",
    emptyHint: "你开始的任务会在智能体处理期间显示在这里。",
    noneYours: "你没有未结束的任务",
    loading: "正在加载任务",
    loadFailed: "无法加载任务",
    loadFailedHint: "智能体仍在工作，没有任务被中断。",
    retry: "重试",
    openInChat: "在聊天中打开",
    archive: "归档",
    archived: "已归档",
    undo: "撤销",
    find: "搜索任务",
    noMatch: "没有匹配的任务",
    steps: "步骤",
    cancel: "取消任务",
  },
} satisfies WordPack;

export default zhHans;
