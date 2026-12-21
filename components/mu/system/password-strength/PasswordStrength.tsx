"use client";
// @mu-release 1.0.0

/* ══ Password strength ═════════════════════════════════════════════
   How strong a new password is as you type it, and each rule it meets, live under the field.

   One line, then a meter, then the rules. The line names the strength in a word ("Strength Fair"), the one thing
   read aloud, and only when the word changes, never on each key. The meter is four steps 4 tall, 4 apart, each a
   whole pixel wide (the last takes what is left), lit from the start in the strength's colour: cherry for weak, amber
   for fair, mint for good and strong; unlit steps are the wash edge. Under it the rules, 13/18 in ink-2, each led by
   the core's 14 mark: queued (not yet met), running (being checked, a leak check on the host's server), done in mint,
   failed in cherry with its words in the fail ink.

   The rules are the host's: what makes a password good is its policy, and a leak check is its server's. `rulesOf`
   (exported) writes the two a page can tell by itself, length and not holding your email or name, so a host adds only
   what it checks remotely. No "a capital and a symbol" rules: length and novelty are what matter.

   Built on the core: Mark from core-marks. Calm, one look; no light of its own. */

import "../core/tokens.css";
import "./password-strength.css";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { fill, useWords } from "../core/language";
import { Mark, type MarkName } from "../core/marks/Marks";

/** How strong it is: 0 too short, 1 weak, 2 fair, 3 good, 4 strong; `null` nothing typed yet. */
export type PasswordStrengthScore = 0 | 1 | 2 | 3 | 4 | null;

/** Where one rule is: not yet met (`queued`), being checked (`running`), met (`done`) or broken (`failed`). */
export type PasswordRuleState = "queued" | "running" | "done" | "failed";

/** One rule under the meter, in the reader's words. */
export type PasswordRule = { id: string; label: ReactNode; state: PasswordRuleState };

/** Its words. A pack gives them as "password-strength" (core-language). */
export type PasswordStrengthLabels = {
  strength?: string;
  none?: string;
  tooShort?: string;
  weak?: string;
  fair?: string;
  good?: string;
  strong?: string;
  length?: string;
  mine?: string;
  leaked?: string;
};

export const PASSWORD_STRENGTH_LABELS: Required<PasswordStrengthLabels> = {
  strength: "Strength",
  none: "—",
  tooShort: "Too short",
  weak: "Weak",
  fair: "Fair",
  good: "Good",
  strong: "Strong",
  length: "{count} or more characters",
  mine: "Doesn't contain your email or name",
  leaked: "Not a password seen in a leak",
};

const MARK: Record<PasswordRuleState, MarkName> = {
  queued: "queued",
  running: "running",
  done: "done",
  failed: "failed",
};

/** The rules a page can tell by itself, for `value`: at least `min` characters, and none of `avoid` (the email's
 *  name part, the person's name) inside it. Give the leak check's own rule beside them, from the host's server. */
export function rulesOf(
  value: string,
  { min = 12, avoid = [] }: { min?: number; avoid?: readonly string[] } = {},
): { length: PasswordRuleState; mine: PasswordRuleState } {
  const typed = value.length > 0;
  const low = value.toLowerCase();
  // an email gives its name part only (its domain, "example" or "com", is in many good passwords); any other word given
  // (a name, a product) is split on its spaces and marks
  const words = avoid
    .flatMap((a) => (a.includes("@") ? a.slice(0, a.lastIndexOf("@")) : a).toLowerCase().split(/[\s._+-]+/))
    .filter((w) => w.length >= 3);
  return {
    length: [...value].length >= min ? "done" : "queued",
    mine: !typed ? "queued" : words.some((w) => low.includes(w)) ? "failed" : "done",
  };
}

export type PasswordStrengthProps = Omit<ComponentProps<"div">, "children"> & {
  /** How strong it is now (the host's score, from its own checker); `null` before anything is typed. */
  score: PasswordStrengthScore;
  /** The rules under the meter, in order; left out, none. */
  rules?: readonly PasswordRule[];
  /** Its words. */
  labels?: PasswordStrengthLabels;
};

export function PasswordStrength({ score, rules = [], labels, className, ref, ...rest }: PasswordStrengthProps) {
  const words = useWords("password-strength", PASSWORD_STRENGTH_LABELS, labels);
  const said = [words.tooShort, words.weak, words.fair, words.good, words.strong];
  return (
    <div
      data-slot="password-strength"
      {...rest}
      ref={ref}
      data-mu-system
      data-score={score ?? "none"}
      className={cn("mu-password-strength", className)}
    >
      <p className="mu-password-strength-word">
        <span className="mu-password-strength-k">{words.strength}</span>{" "}
        <span className="mu-password-strength-v" aria-live="polite">
          {score === null ? words.none : said[score]}
        </span>
      </p>
      <div className="mu-password-strength-meter" aria-hidden="true">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className="mu-password-strength-step"
            data-on={score !== null && score >= i ? score : undefined}
          />
        ))}
      </div>
      {rules.length > 0 && (
        <ul className="mu-password-strength-rules">
          {rules.map((r) => (
            <li key={r.id} className="mu-password-strength-rule" data-state={r.state}>
              <Mark mark={MARK[r.state]} size={14} className="mu-password-strength-mark" />
              <span>{r.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** The two rules `rulesOf` writes, in the reader's words, with the leak check's state from the host (left out, not
 *  shown). For a page that keeps the default words. */
export function usePasswordRules(
  value: string,
  {
    min = 12,
    avoid = [],
    leaked,
    labels,
  }: { min?: number; avoid?: readonly string[]; leaked?: PasswordRuleState; labels?: PasswordStrengthLabels } = {},
): PasswordRule[] {
  const words = useWords("password-strength", PASSWORD_STRENGTH_LABELS, labels);
  const at = rulesOf(value, { min, avoid });
  return [
    { id: "length", label: fill(words.length, { count: min }), state: at.length },
    ...(leaked ? [{ id: "leaked", label: words.leaked, state: leaked }] : []),
    { id: "mine", label: words.mine, state: at.mine },
  ];
}
