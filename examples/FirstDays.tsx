"use client";

/* Signing in and first days: the code from the email, a password that says how strong it is, and a short list for day one.
   Three steps made only from the pieces in this repository; each stands on its own. */
import { useState } from "react";
import { Checklist } from "@/components/mu/system/checklist/Checklist";
import { AvatarUpload } from "@/components/mu/system/avatar-upload/AvatarUpload";
import { CheckEmailFigure } from "@/components/mu/system/check-email-figure/CheckEmailFigure";
import { Card } from "@/components/mu/system/core/card/Card";
import { Key } from "@/components/mu/system/core/key/Key";
import { OtpField } from "@/components/mu/system/core/otp-field/OtpField";
import { SecretField } from "@/components/mu/system/core/secret-field/SecretField";
import { PasswordStrength, type PasswordStrengthScore, usePasswordRules } from "@/components/mu/system/password-strength/PasswordStrength";
import "./screens.css";

/* your own rule: a longer word and more kinds of letter score higher */
const scoreOf = (word: string): PasswordStrengthScore => {
  if (!word) return null;
  if (word.length < 8) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /\d/, /[^\w]/].filter((k) => k.test(word)).length;
  return Math.min(4, (word.length >= 16 ? 2 : word.length >= 12 ? 1 : 0) + kinds) as PasswordStrengthScore;
};

export type FirstDaysProps = { form?: "desk" | "phone"; face?: string };

export function FirstDays({ form = "desk", face }: FirstDaysProps) {
  const [code, setCode] = useState("4820");
  const [word, setWord] = useState("lantern-river-42");
  const rules = usePasswordRules(word, { avoid: ["Lucía Navarro"], leaked: word.length < 12 ? "queued" : "done" });
  const signIn = (
    <Card className="first-days-card">
      <CheckEmailFigure className="first-days-figure" />
      <h2>Check your email</h2>
      <p>We sent a code to lucia@cottoncandy.example</p>
      <OtpField label="Code" length={6} value={code} onValueChange={setCode} resendIn={42} onResend={() => {}} />
    </Card>
  );
  const dayOne = (
    <Checklist
      label="Your first day"
      defaultLines={[
        { id: "mail", text: "Check your email", checked: true },
        { id: "word", text: "Choose a password", checked: true },
        { id: "shop", text: "Add your first shop", hint: "Its name and address are enough", checked: false },
        { id: "price", text: "Set the prices", hint: "Atlas can suggest a start", checked: false },
        { id: "team", text: "Invite someone", hint: "They get a link that works for a week", checked: false },
        { id: "order", text: "Send a test order", hint: "Nobody is charged", checked: false },
        { id: "phone", text: "Put it on your phone", checked: false },
        { id: "open", text: "Open the doors", checked: false },
      ]}
    />
  );
  return (
    <div className="first-days" data-form={form} data-mu-system="core" data-mu-surface="ours" data-mu-light="calm">
      {signIn}
      {form === "desk" && (
        <Card className="first-days-card">
          <h2>About you</h2>
          <AvatarUpload className="first-days-photo" name="Lucía Navarro" src={face} />
          <SecretField size={40} copy={false} label="Choose a password" value={word} onValueChange={setWord} defaultShown autoComplete="new-password" />
          <PasswordStrength score={scoreOf(word)} rules={rules} />
          <Key size={40} intent="solid" className="first-days-go">Save and go on</Key>
        </Card>
      )}
      {dayOne}
    </div>
  );
}
