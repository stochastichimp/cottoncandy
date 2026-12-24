// @mu-release 1.0.0
import type { WordPack } from "../../language";

/* Simplified Chinese for the core rule row's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "core-rule-row": {
    rule: "规则",
    field: "字段",
    op: "条件",
    value: "值",
    ops: {
      has: "包含",
      hasNot: "不包含",
      is: "等于",
      isNot: "不等于",
      starts: "开头是",
      ends: "结尾是",
      empty: "为空",
      filled: "不为空",
      under: "小于",
      over: "大于",
      atMost: "不超过",
      atLeast: "不少于",
      inRange: "介于",
      on: "在当天",
      before: "早于",
      after: "晚于",
      inLast: "最近",
      inNext: "未来",
      anyOf: "是",
      allOf: "同时包含",
      noneOf: "不是",
    },
    yes: "是",
    no: "否",
    pick: "选择一项或多项",
    example: {
      text: "文本",
      number: "12",
      numbers: "3..8",
      date: "2026-12-31",
      range: "2026-12-01..2026-12-31",
      span: "7d、2w或1m",
    },
    wrong: "请按{example}的格式输入",
  },
} satisfies WordPack;

export default zhHans;
