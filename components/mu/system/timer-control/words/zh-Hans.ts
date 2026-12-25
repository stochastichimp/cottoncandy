// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the control's words, loaded only when a page shows it (core-language loadPacks), never
   bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "timer-control": {
    since: "{time}开始",
    kept: "{time}开始，包括关闭此页面的时间",
    paused: "{time}暂停",
    pausedPlain: "已暂停",
    unsaved: "{time}停止，尚未保存",
    unsavedPlain: "已停止，尚未保存",
    pause: "暂停",
    stop: "停止",
    drop: "放弃",
    resume: "继续",
    retry: "重新保存",
    project: "项目",
    pick: "选择项目",
    note: "正在做什么",
    start: "开始",
    change: "更改",
    began: "开始时间",
    save: "保存",
    cancel: "取消",
    failed: "操作未成功，计时器保持原样。",
  },
  "timer-chip": {
    timer: "计时器",
    open: "计时器，{project}",
    stop: "停止计时",
    retry: "尚未保存，请重新保存",
  },
} satisfies WordPack;

export default zhHans;
