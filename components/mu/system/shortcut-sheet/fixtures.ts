// @mu-release 1.0.0
import type { ShortcutGroup } from "./ShortcutSheet";

/* Example data: an agent app's shortcuts, grouped by job, in English, Japanese and Simplified Chinese (the groups are
   the host's own words, so each language is its own list). The keys are written once, with a Mac's signs; the sheet
   prints them as words off a Mac. A host lists only the keys it really binds. */

type Lang = "en" | "ja" | "zh-Hans";
type Row = [id: string, keys: string, en: string, ja: string, zh: string];
type Group = [id: string, en: string, ja: string, zh: string, rows: Row[]];

const BOARD: Group[] = [
  [
    "anywhere",
    "Anywhere",
    "どこでも",
    "任意位置",
    [
      ["find", "⌘K", "Find or do anything", "何でも検索・実行", "搜索或执行任意操作"],
      ["new-chat", "⌘N", "New chat", "新しいチャット", "新建聊天"],
      ["shortcuts", "⌘/", "Show these shortcuts", "ショートカットを表示", "显示快捷键"],
      ["settings", "⌘,", "Open settings", "設定を開く", "打开设置"],
    ],
  ],
  [
    "chats",
    "Chats",
    "チャット",
    "聊天",
    [
      ["next-waiting", "⌥↓", "Next chat waiting on you", "次の対応待ちチャット", "下一个待你处理的聊天"],
      ["stop", "⌘.", "Stop the agent", "エージェントを停止", "停止智能体"],
      ["side-panel", "⌘\\", "Show the side panel", "サイドパネルを表示", "显示侧边面板"],
    ],
  ],
  [
    "composer",
    "Composer",
    "入力欄",
    "输入框",
    [
      ["send", "↵", "Send", "送信", "发送"],
      ["new-line", "⇧↵", "New line", "改行", "换行"],
      ["attach", "⌘U", "Attach files", "ファイルを添付", "附加文件"],
    ],
  ],
  [
    "asks",
    "Asks",
    "確認",
    "请求",
    [
      ["approve", "⌘↵", "Approve", "承認", "批准"],
      ["decline", "⌘⌫", "Decline", "却下", "拒绝"],
    ],
  ],
];

/** A locale's language: "ja-JP" is Japanese, any "zh" Simplified Chinese, the rest English. */
const langOf = (locale: string): Lang => (locale.startsWith("ja") ? "ja" : locale.startsWith("zh") ? "zh-Hans" : "en");
const pick = (lang: Lang, en: string, ja: string, zh: string) => (lang === "ja" ? ja : lang === "zh-Hans" ? zh : en);
const groupsIn = (lang: Lang, list: Group[]): ShortcutGroup[] =>
  list.map(([id, en, ja, zh, rows]) => ({
    id,
    title: pick(lang, en, ja, zh),
    items: rows.map(([rid, keys, ren, rja, rzh]) => ({ id: rid, keys, label: pick(lang, ren, rja, rzh) })),
  }));

/** The board's shortcuts, by language. */
export const SHORTCUTS: Record<Lang, ShortcutGroup[]> = {
  en: groupsIn("en", BOARD),
  ja: groupsIn("ja", BOARD),
  "zh-Hans": groupsIn("zh-Hans", BOARD),
};

/** The shortcuts in a locale's language ("ja-JP" is Japanese, any "zh" Simplified Chinese, the rest English). */
export const shortcutsFor = (locale = "en"): ShortcutGroup[] => SHORTCUTS[langOf(locale)];

/** What a person types to find "Stop the agent", in each language. */
export const STOP: Record<Lang, string> = { en: "stop", ja: "停止", "zh-Hans": "停止" };
export const stopFor = (locale = "en") => STOP[langOf(locale)];

/** The worst it is ever given: the longest labels, a job's title as long as a section head holds (the core section
 *  head cuts a longer name: a job's title is a word or two), and four keys at once (Ctrl, Alt, Shift and a key
 *  off a Mac), beside the board's own list. */
const WORST_GROUP: Group = [
  "worst",
  "Agents and their runs",
  "エージェントと実行履歴",
  "智能体与运行记录",
  [
    [
      "next-ask-anywhere",
      "⌘⌥⇧↓",
      "Go to the next ask that is waiting on you in any workspace",
      "どのワークスペースでも、次の対応待ちの確認へ移動",
      "前往任意工作区中下一个等待你处理的请求",
    ],
    [
      "stop-all",
      "⌘⌥⇧.",
      "Stop every agent that is working in this workspace now",
      "このワークスペースで作業中のすべてのエージェントを今すぐ停止",
      "立即停止此工作区中所有正在工作的智能体",
    ],
  ],
];
export const WORST: Record<Lang, ShortcutGroup[]> = {
  en: groupsIn("en", [WORST_GROUP, ...BOARD]),
  ja: groupsIn("ja", [WORST_GROUP, ...BOARD]),
  "zh-Hans": groupsIn("zh-Hans", [WORST_GROUP, ...BOARD]),
};
export const worstFor = (locale = "en"): ShortcutGroup[] => WORST[langOf(locale)];
