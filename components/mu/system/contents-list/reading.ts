// @mu-release 1.0.0
/* How long words take to read, in seconds. Words between spaces go at 230 a minute, the pace of a grown reader at ease;
   Chinese at 255 characters a minute and Japanese (told by its kana) at 357, since neither puts spaces between words.
   A page in two scripts adds the two up. Pure: no page, no locale. */

/** Words a minute, for scripts with spaces between them. */
export const WORDS_A_MINUTE = 230;
/** Characters a minute, for the two without. */
export const CHARACTERS_A_MINUTE = { ja: 357, zh: 255 } as const;

const KANA = /[\p{Script=Hiragana}\p{Script=Katakana}]/u;
const SOLID = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}ー]/gu;

/** The seconds a person takes to read a text. */
export function secondsToRead(text: string) {
  const solid = text.match(SOLID)?.length ?? 0;
  // a word has a letter or a figure in it: a dash or a dot between spaces takes no time
  const words = text.replace(SOLID, " ").match(/\S*[\p{L}\p{N}]\S*/gu)?.length ?? 0;
  return (words / WORDS_A_MINUTE + solid / CHARACTERS_A_MINUTE[KANA.test(text) ? "ja" : "zh"]) * 60;
}
