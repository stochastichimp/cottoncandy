// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Simplified Chinese for the block's words, loaded only when a page shows it (core-language loadPacks), never
   bundled with English. Every key of its English, each {blank} kept; a plural gives both forms. */
const zh = {
  "workspace-general-block": {
    title: "常规",
    workspace: "工作区",
    name: "名称",
    untitled: "未命名工作区",
    address: "地址",
    addressHint: "可使用字母、数字和连字符。",
    moveTitle: "旧链接将在30天内自动跳转",
    moveLine: "保存后30天内，指向{host}{now}的链接和邀请会跳转到{host}{next}，之后将失效。",
    takenReason: "请选择一个可用的地址。",
    people: "新成员默认设置",
    peopleHint: "每位成员都可以自行修改。",
    language: "语言",
    zone: "例行任务时区",
    week: "每周开始于",
    monday: "周一",
    sunday: "周日",
    lives: "存储位置",
    dataRegion: "数据区域",
    dataRegionHint: "创建工作区时设定。",
    id: "工作区ID",
    idHint: "联系支持或调用API时使用。",
    changes: { one: "{count}项未保存的更改", other: "{count}项未保存的更改" },
    discard: "放弃",
    save: "保存",
    saving: "正在保存…",
    saved: "已保存",
    saveFailed: "无法保存。你的更改已保留。",
    unsaved: "未保存的更改",
    loading: "正在加载工作区设置",
    loadFailed: "无法加载工作区设置",
    loadFailedHint: "工作区没有任何更改。",
    retry: "重试",
  },
} satisfies WordPack;

export default zh;
