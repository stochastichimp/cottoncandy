// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core file pick's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-file-pick": {
    pick: "选择文件",
    drop: "将文件拖放到此处",
    pickOne: "选择文件",
    dropOne: "将文件拖放到此处",
    over: "松开即可添加",
    type: "不支持的文件类型：{names}。",
    size: "文件过大：{names}。",
    count: "一次只能添加一个文件，未添加：{names}。",
  },
} satisfies WordPack;

export default zhHans;
