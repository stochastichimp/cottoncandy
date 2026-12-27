// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core cells's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-cells": {
    edit: "编辑单元格",
    cells: {
      other: "{n}个单元格",
    },
    picked: "已选择{cells}",
    copied: "已复制{cells}",
    cut: "已剪切{cells}",
    pasted: "已粘贴{cells}",
    filled: "已填充{cells}",
    cleared: "已清除{cells}",
    undone: "已撤销{cells}",
    redone: "已重做{cells}",
    readOnly: "只读",
    failed: "未保存，单元格已恢复。",
  },
} satisfies WordPack;

export default zhHans;
