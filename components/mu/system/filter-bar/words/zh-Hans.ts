// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the filter bar's words, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "filter-bar": {
    bar: "筛选",
    add: "添加规则",
    clear: "清除",
    remove: "移除",
    done: "完成",
    any: "满足任一",
    group: "规则组",
    added: "已添加规则",
    removed: "已移除规则",
    cleared: "已清除规则",
    count: { other: "{count}条规则" },
    words: {
      has: "包含“{value}”",
      hasNot: "不包含“{value}”",
      is: "{value}",
      isNot: "不是{value}",
      starts: "以“{value}”开头",
      ends: "以“{value}”结尾",
      empty: "为空",
      filled: "不为空",
      under: "小于{value}",
      over: "大于{value}",
      atMost: "不超过{value}",
      atLeast: "不少于{value}",
      inRange: "在{value}之间",
      on: "{value}",
      before: "早于{value}",
      after: "晚于{value}",
      inLast: "最近{value}",
      inNext: "未来{value}",
      anyOf: "{value}",
      allOf: "同时包含{value}",
      noneOf: "不是{value}",
      onOrAfter: "{value}及之后",
      onOrBefore: "{value}及之前",
      and: "和",
      or: "或",
      yes: "是",
      no: "否",
      to: "到",
      day: { other: "{count}天" },
      week: { other: "{count}周" },
      month: { other: "{count}个月" },
      gap: "",
      andRule: "，且",
      orRule: "，或",
    },
  },
} satisfies WordPack;

export default zhHans;
