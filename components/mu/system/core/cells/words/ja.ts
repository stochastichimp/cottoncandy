// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Japanese for the core cells's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "core-cells": {
    edit: "セルを編集",
    cells: {
      other: "{n}個のセル",
    },
    picked: "{cells}を選択しました",
    copied: "{cells}をコピーしました",
    cut: "{cells}を切り取りました",
    pasted: "{cells}を貼り付けました",
    filled: "{cells}に同じ値を入力しました",
    cleared: "{cells}をクリアしました",
    undone: "{cells}を元に戻しました",
    redone: "{cells}をやり直しました",
    readOnly: "読み取り専用",
    failed: "保存されませんでした。セルは元に戻りました。",
  },
} satisfies WordPack;

export default ja;
