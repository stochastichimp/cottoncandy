// @mu-release 1.0.0
import type { WordPack } from "../../core/language";

/* Japanese for the plan list's words, loaded only when a page shows it (core-language loadPacks),
   never bundled with English. Every key of its English, each {blank} kept. */
const ja = {
  "mu-plan-list": {
    title: "計画",
    count: "{k}/{n}",
    progress: "{n}件中{k}件完了",
    fraction: "{k}/{n}",
    waiting: "要対応",
    failed: "失敗",
    skipped: "スキップ",
    doneSteps: { other: "{n}件完了" },
    empty: "計画はまだありません",
    status: {
      done: "完了",
      current: "作業中",
      waiting: "対応が必要",
      failed: "失敗",
      skipped: "スキップ",
      pending: "未着手",
    },
  },
} satisfies WordPack;

export default ja;
