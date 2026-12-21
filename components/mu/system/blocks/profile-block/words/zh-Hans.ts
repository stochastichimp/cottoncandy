// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Simplified Chinese for the block's words, loaded only when a page shows it (core-language loadPacks), never
   bundled with English. Every key of its English, each {blank} kept; a plural gives both forms. */
const zh = {
  "profile-block": {
    title: "个人资料",
    about: "基本信息",
    name: "姓名",
    namePlaceholder: "你的姓名",
    nameHint: "填写姓名，方便同事知道是谁发起的。",
    email: "邮箱",
    time: "时间与语言",
    zone: "时区",
    zoneHint: "例行任务和提醒会用到。",
    language: "语言",
    languageHint: "菜单和CottonCandy的消息。智能体会用你写的语言回复。",
    checkTitle: "请确认新邮箱",
    checkLine: "保存后，我们会向{next}发送链接。打开链接前，仍使用{now}。",
    sentLine: "我们已向{next}发送链接。打开链接前，仍使用{now}。",
    sendAgain: "重新发送",
    changes: { one: "{count}项未保存的更改", other: "{count}项未保存的更改" },
    discard: "放弃",
    save: "保存",
    saving: "正在保存…",
    saved: "已保存",
    saveFailed: "无法保存。你的更改已保留。",
    unsaved: "未保存的更改",
    loading: "正在加载个人资料",
    loadFailed: "无法加载个人资料",
    loadFailedHint: "你的资料没有任何更改。",
    retry: "重试",
  },
} satisfies WordPack;

export default zh;
