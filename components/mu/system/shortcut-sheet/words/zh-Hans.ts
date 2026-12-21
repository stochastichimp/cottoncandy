// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the shortcut sheet's words, loaded only when a page shows it (core-language loadPacks), never
   bundled with English. Every key of its English, each {blank} kept. The shortcuts themselves are the host's data. */
const zhHans = {
  "shortcut-sheet": {
    title: "键盘快捷键",
    search: "搜索快捷键",
    clear: "清除搜索",
    close: "关闭",
    noMatch: "没有“{query}”的快捷键",
    noMatchHint: "试试动词：发送、停止、附加。",
    touch: "快捷键需要键盘",
    touchHint: "为此设备连接键盘后，快捷键会显示在这里。",
    signsNote: "以上为Mac按键。在Windows和Linux上，⌘为Ctrl。",
    wordsNote: "以上为Windows和Linux按键。",
  },
} satisfies WordPack;

export default zhHans;
