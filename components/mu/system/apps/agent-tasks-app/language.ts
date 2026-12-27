"use client";
// @mu-release 1.0.0
import { useEffect, useState } from "react";
import type { WordPack } from "../../core/language";

/** The languages it speaks: English inline, the others a pack each, loaded only when chosen. */
export type AgentTasksAppLanguage = "en" | "ja" | "zh-Hans";
const PACKS: Record<Exclude<AgentTasksAppLanguage, "en">, () => Promise<WordPack>> = {
  ja: () => import("./words/with-ja").then((m) => m.load()),
  "zh-Hans": () => import("./words/with-zh-Hans").then((m) => m.load()),
};

/** The chosen language's pack, once it is here; a load that fails leaves English. */
export function usePack(language: AgentTasksAppLanguage) {
  const [pack, setPack] = useState<{ language: AgentTasksAppLanguage; words: WordPack }>();
  useEffect(() => {
    if (language === "en") return;
    let live = true;
    PACKS[language]()
      .then((words) => live && setPack({ language, words }))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [language]);
  return pack?.language === language ? pack.words : undefined;
}
