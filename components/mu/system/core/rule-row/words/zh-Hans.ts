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
