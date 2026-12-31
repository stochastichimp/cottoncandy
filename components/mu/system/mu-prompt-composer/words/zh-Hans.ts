// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the prompt composer's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const zhHans = {
  "mu-prompt-composer": {
    placeholder: "给智能体发消息，或输入{/}选择命令",
    working: "智能体工作时可继续补充，按{esc}停止",
    attach: "附加文件",
    voice: "语音模式",
    send: "发送",
    stop: "停止",
    tooLarge: "超过{max}",
    connecting: "连接后发送。",
    reconnecting: "正在重新连接。网络恢复后会发送。",
    offline: "你已离线。网络恢复后会发送。",
    blocked: "你的网络阻止了连接。",
    held: "消息已保留，网络恢复后会发送。",
    failed: "未能发送。你写的内容已放回，请重新发送。",
    context: "上下文：已用{value}",
    dictate: "语音输入",
    dictating: "停止语音输入",
  },
} satisfies WordPack;

export default zhHans;
