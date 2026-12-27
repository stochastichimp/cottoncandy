// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Simplified Chinese for the danger zone block's words, loaded only when a page shows it (core-language loadPacks), never bundled
   with English. Every key of its English, each {blank} kept; a plural keeps its `other`. */
const zhHans = {
  "danger-zone-block": {
    title: "所有权与删除",
    transfer: "转让所有权",
    transferVerb: "转让",
    transferTitle: "转让所有权",
    transferLine: "新所有者将支付账单并可删除工作区，你将保留管理员身份。",
    newOwner: "新所有者",
    ownerPlaceholder: "选择成员",
    transferTo: "转让给{name}",
    pickOwner: "请先选择新所有者",
    deleteTitle: "删除工作区",
    deleteKey: "删除…",
    deleteQ: "要为所有人删除{workspace}吗？",
    typeLabel: "输入{slug}以删除工作区",
    typeFirst: "请先输入{slug}",
    exportRunning: "导出仍在进行中。请等待完成或停止后再删除。",
    deleteVerb: "删除工作区",
    deleting: "正在删除",
    transferring: "正在转让",
    onlyOwner: "只有所有者{owner}可以操作",
    deleteRefused: "无法删除。请稍后重试。",
    transferRefused: "无法转让所有权。未做任何更改，你仍是工作区的所有者。",
  },
} satisfies WordPack;

export default zhHans;
