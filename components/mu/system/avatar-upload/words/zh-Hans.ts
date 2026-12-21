// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Simplified Chinese for the avatar upload's words. Every key of its English, each {blank} kept. */
const zh = {
  "avatar-upload": {
    photo: "照片",
    mark: "工作区标志",
    photoHint: "PNG、JPEG或WebP，不超过{max}，裁剪为圆形。",
    markHint: "方形PNG或SVG，显示在侧边栏和邀请中。",
    over: "松开即可使用此图片",
    upload: "上传",
    change: "更换",
    remove: "移除",
    cancel: "取消",
    close: "关闭",
    busy: "正在上传…",
    uploading: "正在上传…{percent}",
    ring: "正在上传（{percent}）",
    tooBig: "该文件为{size}。图片不能超过{max}。",
    notKind: "无法使用此类型的图片：{names}。",
    oneOnly: "一次只能使用一张图片，未添加：{names}。",
    failed: "无法上传图片，之前的图片保持不变。",
    cropPhoto: "裁剪照片",
    cropMark: "裁剪工作区标志",
    use: "使用此照片",
    zoom: "缩放",
    movePhoto: "拖动可移动，圆形内的部分会被显示。",
    moveMark: "拖动可调整位置。方框内的部分就是别人看到的头像。",
  },
} satisfies WordPack;

export default zh;
