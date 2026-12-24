// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the piece's words, loaded only when a page shows it (core-language loadPacks), never bundled with
   English. Every key of its English, each {blank} kept. */
const zhHans = {
  checklist: {
    title: "清单",
    of: "{n}/{total}",
    done: {
      other: "已完成{count}项",
    },
    add: "添加一项",
    name: "项目",
    actions: "{name}的操作",
    rename: "重命名",
    top: "移到顶部",
    bottom: "移到底部",
    remove: "移除",
    undo: "撤销",
    removed: "已移除“{name}”。",
    restored: "已恢复“{name}”。",
    added: "已添加“{name}”。",
    notTicked: "无法更改“{name}”，未做任何更改。",
    notRenamed: "无法重命名“{name}”，未做任何更改。",
    notAdded: "无法添加“{name}”。",
    notRemoved: "无法移除“{name}”，未做任何更改。",
    notMoved: "无法移动“{name}”，未做任何更改。",
    clearedTitle: "移除“{name}”？",
    clearedBody: "其中的文字已清空。",
    keep: "保留",
    emptyTitle: "清单中暂无内容",
    emptyHint: "添加第一项；按Enter可接着输入下一项。",
    loading: "正在加载清单",
    loaded: "已加载清单",
    failedTitle: "无法加载清单。",
    retry: "重试",
    readOnly: "只读",
    grip: "移动{row}",
    up: "上移",
    down: "下移",
    moved: "{name}，第{at}项，共{count}项",
  },
} satisfies WordPack;

export default zhHans;
