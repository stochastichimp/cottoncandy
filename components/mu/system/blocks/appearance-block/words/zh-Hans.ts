// @mu-release 1.0.0
import type { WordPack } from "../../../core/language";

/* Simplified Chinese for the block's words, loaded only when a page shows it (core-language loadPacks), never
   bundled with English. Every key of its English, each {blank} kept. */
const zh = {
  "appearance-block": {
    title: "外观",
    untouched: "尚未更改：明暗与动效跟随此设备。",
    look: "样式",
    light: "明暗",
    lightHint: "选择“跟随设备”会自动切换白天和夜间。",
    device: "跟随设备",
    day: "白天",
    night: "夜间",
    lightFailed: "无法切换到{next}，已恢复为{now}。",
    theme: "主题",
    themeHint: "现代主题将工作区放在深色外框上，按钮更圆，强调色为玫瑰色。",
    classic: "经典",
    modern: "现代",
    movement: "动效与声音",
    motion: "动效",
    motionHint: "减少动效后，不再有滑动和呼吸灯效果。",
    less: "减少动效",
    playful: "趣味瞬间",
    playfulHint: "在添加首个智能体、完成目标等时刻给出小小的庆祝，日常工作保持平静。",
    heldByDevice: "此设备要求减少动效，趣味时刻只显示最后一帧。",
    heldByMotion: "已开启减少动效，趣味瞬间只显示最后一帧。",
    sounds: "提示音",
    soundsHint: "智能体需要你时发出轻柔提示音，默认关闭。",
    rolledBack: "无法保存更改，已恢复原设置。",
    loading: "正在加载外观设置",
    loadFailed: "无法加载外观设置",
    loadFailedHint: "此设备的外观保持不变。",
    retry: "重试",
  },
} satisfies WordPack;

export default zh;
