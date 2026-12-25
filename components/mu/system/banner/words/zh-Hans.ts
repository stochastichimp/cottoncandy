// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the banner's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  banner: {
    dismiss: "关闭",
    failed: "操作未成功，这条通知会继续显示。",
    details: "详情",
    connecting: "正在连接",
    connectingLine: "连接后，你发送的内容就会发出。",
    reconnecting: "正在重新连接",
    reconnectingLine: "消息已保留，网络恢复后会发送。",
    offline: "你已离线",
    offlineLine: "消息已保留，等你恢复联网后发送。",
    blocked: "你的网络阻止了连接",
    blockedLine: "请换一个网络，或联系此网络的管理员。",
  },
} satisfies WordPack;

export default zhHans;
