// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Simplified Chinese for the piece's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const zhHans = {
  "approvals-block": {
    title: "待处理",
    approve: "批准",
    answer: "回答",
    review: "查看",
    fold: "收起{title}",
    approving: "正在批准",
    approveN: "批准{n}项",
    picked: "已选择{n}项",
    pickAll: "全选",
    pickAllName: "选择所有可以一起批准的请求",
    pickOne: "选择：{title}",
    clear: "清除",
    pick: "选择",
    cancel: "取消",
    more: "展开{title}",
    approved: "已批准“{title}”",
    answered: "已回答“{title}”",
    declined: "已拒绝“{title}”",
    undo: "撤销",
    empty: "没有待处理的内容",
    emptyHint: "智能体在执行某一步前提出请求时，会先显示在这里。",
    loading: "正在加载待处理内容",
    loaded: "已加载待处理内容",
    loadFailed: "无法加载待处理内容",
    loadFailedHint: "智能体仍在等待，尚未回答任何请求。",
    retry: "重试",
    now: "现在",
    noAnswer: {
      declined: "先看：{title}。{time}内不回答，就会被拒绝。",
      goes: "先看：{title}。{time}内不回答，就会直接执行。",
      waits: "先看：{title}。还有{time}到期，之后仍会等你。",
      due: "先看：{title}。还有{time}到期。",
      past: "先看：{title}。已到期，仍在等你。",
    },
    calm: "离第一项到期还有{time}。",
    left: "剩{time}",
    over: { declined: "未回答，已拒绝", goes: "已直接执行", waits: "到期了" },
  },
} satisfies WordPack;

export default zhHans;
