// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the plan list's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "mu-plan-list": {
    title: "计划",
    count: "{k}/{n}",
    progress: "已完成{k}/{n}",
    fraction: "{k}/{n}",
    waiting: "待你处理",
    failed: "失败",
    skipped: "已跳过",
    doneSteps: { other: "已完成 {n} 步" },
    empty: "还没有计划",
    status: {
      done: "已完成",
      current: "工作中",
      waiting: "待你处理",
      failed: "失败",
      skipped: "已跳过",
      pending: "待办",
    },
  },
} satisfies WordPack;

export default zhHans;
